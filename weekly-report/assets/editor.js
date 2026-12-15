(()=>{
'use strict';
const $=id=>document.getElementById(id),all=(q,root=document)=>Array.from(root.querySelectorAll(q));
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const period=document.querySelector('.period');
let editing=false,dirty=false,range=null,handle=null;
const say=t=>{$('status').textContent=t};const touch=()=>{dirty=true;say('有未保存的修改')};
const selected=()=>{const s=window.getSelection();if(!s.rangeCount||s.isCollapsed)return null;const r=s.getRangeAt(0),field=n=>(n.nodeType===1?n:n.parentElement)?.closest('[data-field]');return field(r.startContainer)&&field(r.startContainer)===field(r.endContainer)?r.cloneRange():null};
document.addEventListener('selectionchange',()=>{if(editing){const r=selected();if(r)range=r;else if(!document.activeElement?.closest('.toolbar'))range=null}});
for(const e of all('button,select',$('tools')))e.addEventListener('pointerdown',()=>{const r=selected();if(r)range=r});
function paint(key,value){const r=selected()||range;if(!editing||!r||r.collapsed||!r.commonAncestorContainer.isConnected){say('先在同一段内选中文字，再调整格式。');return}const anchor=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement, span=el('span');if(key==='fontWeight'){const weight=getComputedStyle(anchor).fontWeight;value=weight==='bold'||Number(weight)>=600?'400':'700'}span.style[key]=value;span.append(r.extractContents());r.insertNode(span);const next=document.createRange();next.selectNodeContents(span);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(next);range=next.cloneRange();touch()}
$('bold').onclick=()=>paint('fontWeight','700');$('size').onchange=e=>paint('fontSize',e.target.value?e.target.value+'px':'inherit');$('color').onchange=e=>paint('color',e.target.value||'inherit');
// Keep marks on text runs, not on a common ancestor: this lets a user unmark just part of a phrase.
const textMarks=['wr-highlight','wr-underline'];
function toggleTextMark(mark){
  const sel=window.getSelection(),r=selected()||(sel.isCollapsed?range:null);
  if(!editing||!r||r.collapsed||!r.commonAncestorContainer.isConnected||!r.toString()){say('先在同一段内选中文字，再调整格式。');return}
  const n=r.startContainer,field=(n.nodeType===1?n:n.parentElement).closest('[data-field]');
  if(!field||!field.contains(r.endContainer))return;
  const prefix=document.createRange();prefix.selectNodeContents(field);prefix.setEnd(n,r.startOffset);
  const start=prefix.toString().length,end=start+r.toString().length,walker=document.createTreeWalker(field,NodeFilter.SHOW_TEXT),runs=[];
  let offset=0,t;while((t=walker.nextNode())){const length=t.length;if(length)runs.push({t,offset,length,marks:textMarks.filter(k=>t.parentElement.closest('.'+k)&&field.contains(t.parentElement.closest('.'+k)))});offset+=length}
  const hit=runs.filter(x=>x.offset<end&&x.offset+x.length>start);if(!hit.length)return;
  const remove=hit.every(x=>x.marks.includes(mark));
  // Strip only our own wrappers. Keep existing bold, color, line breaks and other markup in place.
  for(const e of all('.wr-highlight,.wr-underline',field).reverse()){e.classList.remove(...textMarks);if(!e.className)e.removeAttribute('class');if(e.tagName==='SPAN'&&!e.attributes.length)e.replaceWith(...e.childNodes)}
  const wrap=(node,marks)=>{if(!marks.length)return;const span=el('span');span.classList.add(...marks);node.replaceWith(span);span.append(node)};
  let first,last;for(const x of runs){const a=Math.max(0,start-x.offset),b=Math.min(x.length,end-x.offset);if(b<=a){wrap(x.t,x.marks);continue}
    let middle=x.t;if(b<x.length)wrap(middle.splitText(b),x.marks);if(a>0){middle=x.t.splitText(a);wrap(x.t,x.marks)}
    const flags=x.marks.filter(k=>k!==mark);if(!remove)flags.push(mark);wrap(middle,flags);first??=middle;last=middle;
  }
  const next=document.createRange();next.setStart(first,0);next.setEnd(last,last.length);sel.removeAllRanges();sel.addRange(next);range=next.cloneRange();touch();
}
for(const [id,mark] of [['highlight','wr-highlight'],['underline','wr-underline']]){const b=$(id);b.onmousedown=e=>e.preventDefault();b.onclick=()=>toggleTextMark(mark)}
function editable(field,on){if(on){field.setAttribute('contenteditable','true');field.setAttribute('spellcheck','false')}else{field.removeAttribute('contenteditable');field.removeAttribute('spellcheck')}}
function sectionBefore(article,cls,tag,before){let n=[...article.children].find(e=>e.classList.contains(cls));if(!n){n=el(tag,undefined,cls);article.insertBefore(n,[...article.children].find(e=>e.matches(before))||null)}return n}
function removePointControl(li){if(li.querySelector('.point-remove'))return;const b=el('button','移除要点','point-remove edit-only');b.onclick=()=>{const ul=li.parentElement;li.remove();if(!ul.children.length)ul.remove();range=null;touch()};li.append(b)}
function addPoint(article){const ul=sectionBefore(article,'points','ul','.direction,.artifacts,.details,.row-ops');ul.setAttribute('role','list');const li=el('li'),span=el('span');span.setAttribute('data-field','');editable(span,true);li.append(span);ul.append(li);removePointControl(li);span.focus();touch()}
const detailDefault='查看工作细节';
const ownDetail=owner=>owner.querySelector(':scope > details.details');
function detailEntry(owner){const b=owner.querySelector(':scope > .row-ops > .detail-entry');if(b)b.textContent=ownDetail(owner)?'编辑工作细节':'添加工作细节'}
function detailField(parent){let f=parent.querySelector(':scope > [data-field]');if(!f){f=el('span');f.setAttribute('data-field','');parent.removeAttribute('data-field');editable(parent,false);while(parent.firstChild)f.append(parent.firstChild);parent.append(f)}editable(f,true);return f}
function detailButton(label,action){const b=el('button',label);b.type='button';b.onclick=action;return b}
function manageDetails(owner,d,focus=false){
  const summary=d.querySelector(':scope > summary'),title=detailField(summary),ul=d.querySelector(':scope > ul');
  title.onclick=e=>{if(editing)e.preventDefault()};
  function wire(li){const f=detailField(li);if(li.querySelector(':scope > .detail-controls'))return f;const controls=el('span',undefined,'detail-controls edit-only');
    const move=step=>{const other=step<0?li.previousElementSibling:li.nextElementSibling;if(!other)return;if(step<0)ul.insertBefore(li,other);else ul.insertBefore(other,li);f.focus();update();touch()};
    controls.append(detailButton('上移',()=>move(-1)),detailButton('下移',()=>move(1)),detailButton('删除此条',()=>{li.remove();range=null;update();touch()}));li.append(controls);return f}
  function update(){for(const li of ul.children){const bs=li.querySelectorAll(':scope > .detail-controls button');if(bs.length){bs[0].disabled=!li.previousElementSibling;bs[1].disabled=!li.nextElementSibling}}}
  function add(){const li=el('li');ul.append(li);const f=wire(li);d.open=true;update();f.focus();touch()}
  for(const li of ul.children)wire(li);update();
  if(!d.querySelector(':scope > .detail-actions')){const actions=el('div',undefined,'detail-actions edit-only');actions.append(detailButton('添加一条细节',add),detailButton('移除整组细节',()=>{if(!confirm('移除这组工作细节及其全部条目？'))return;d.remove();range=null;detailEntry(owner);touch()}));d.append(actions)}
  if(focus){d.open=true;if(!ul.children.length)add();else title.focus()}
}
function openDetails(owner){let d=ownDetail(owner);if(!d){d=el('details',undefined,'details');d.append(el('summary',detailDefault),el('ul'));owner.insertBefore(d,owner.querySelector(':scope > .row-ops'));detailEntry(owner)}manageDetails(owner,d,true)}
function tidyDetails(root){for(const d of all('details.details',root)){for(const li of all(':scope > ul > li',d)){const f=li.querySelector(':scope > [data-field]')||li;if(!f.textContent.trim())li.remove()}if(!d.querySelector(':scope > ul > li')){const owner=d.parentElement;d.remove();detailEntry(owner);continue}const s=d.querySelector('summary [data-field]')||d.querySelector('summary');if(s&&!s.textContent.trim())s.textContent=detailDefault;d.open=false}}
function linkEditor(article,link=null){
  if(!editing||document.querySelector('.link-editor'))return;
  const d=el('dialog',undefined,'link-editor'),f=el('form'),title=el('h2',link?'编辑产出链接':'添加产出链接');title.id='link-heading';d.setAttribute('aria-labelledby',title.id);f.noValidate=true;
  const input=(caption,value,type)=>{const l=el('label',caption),i=el('input');i.type=type;i.value=value;i.required=true;l.append(i);f.append(l);return i};f.append(title);
  const label=input('显示文字',link?.textContent||'','text'),url=input('链接地址',link?.getAttribute('href')||'','url');url.placeholder='https://';const error=el('p','','error');error.setAttribute('role','alert');
  const actions=el('div',undefined,'actions'),apply=el('button','应用'),cancel=el('button','取消'),del=el('button','删除链接');apply.type='submit';cancel.type=del.type='button';del.hidden=!link;actions.append(apply,cancel,del);f.append(error,actions);d.append(f);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});cancel.onclick=()=>d.close();
  del.onclick=()=>{if(!link)return;const list=link.parentElement;link.remove();if(!list.children.length)list.remove();touch();d.close()};
  f.onsubmit=e=>{e.preventDefault();const text=label.value.trim(),href=url.value.trim();let p;try{p=new URL(href)}catch{}if(!text){error.textContent='请填写显示文字。';label.focus();return}if(!/^https?:\/\//i.test(href)||/[\s\\\u0000-\u001f\u007f]/u.test(href)||!p?.hostname||p.username||p.password){error.textContent='请填写完整的 http:// 或 https:// 地址，不含空格或账号密码。';url.focus();return}
    const a=link||el('a',undefined,'artifact-link');a.textContent=text;a.setAttribute('href',href);a.target='_blank';a.rel='noopener noreferrer';if(!link)sectionBefore(article,'artifacts','div','.details,.row-ops').append(a);touch();d.close()};
  d.showModal();label.focus();
}
document.addEventListener('click',e=>{const a=e.target.closest('.artifact-link');if(editing&&a){e.preventDefault();linkEditor(a.closest('.direction,.item'),a)}});
function ops(article){const group=article.classList.contains('direction');if(!group)all(':scope > .direction',article).forEach(ops);if(article.querySelector(':scope > .row-ops')){if(editing&&ownDetail(article))manageDetails(article,ownDetail(article));return}const box=el('div',undefined,'row-ops edit-only'),button=el('button',group?'移除方向':'移除此项'),point=el('button','添加要点'),link=el('button','添加产出链接');button.onclick=()=>{if(confirm(group?'移除这个方向及其要点和链接？':'从当前草稿移除这一项？')){article.remove();range=null;touch()}};point.onclick=()=>addPoint(article);link.onclick=()=>linkEditor(article);all(':scope > .points>li',article).forEach(removePointControl);const details=detailButton(ownDetail(article)?'编辑工作细节':'添加工作细节',()=>openDetails(article));details.className='detail-entry';if(ownDetail(article)&&editing)manageDetails(article,ownDetail(article));box.append(point,link,details);if(!group){const add=el('button','添加方向');add.onclick=()=>{const sub=el('div',undefined,'direction'),h=el('h4');h.setAttribute('data-field','');editable(h,true);sub.append(h);article.insertBefore(sub,[...article.children].find(n=>n.matches('.artifacts,.details,.row-ops'))||null);ops(sub);h.focus();touch()};box.append(add)}box.append(button);article.append(box)}
function overviewMode(root,on){const text=root.querySelector('#overview-text');if(!text)return;const empty=!text.textContent.replace(/\u200b/g,'').trim();if(empty)text.replaceChildren();text.parentElement.hidden=!on&&empty}
// A cleared contenteditable may contain BR, nested spans, NBSP or zero-width space.
// Preserve the editable element and all non-blank content; only normalize for reading/export.
function tidyEmptyCopies(root){for(const p of all('.item > .copy[data-field]',root)){if(!p.textContent.replace(/[\s\u200b\ufeff]/gu,''))p.replaceChildren()}}
tidyEmptyCopies(document);
function mode(on){if(!on)tidyEmptyCopies(document);overviewMode(document,on);editing=on;range=null;document.body.classList.toggle('editing',on);$('edit').hidden=on;if(!on)tidyDetails(document);all('[data-field]').forEach(n=>editable(n,on));if(on)all('.item').forEach(ops);if(on){$('start').value=period.dataset.start;$('end').value=period.dataset.end;if(!dirty)say('编辑仅在当前页面，完成后请保存。')}else say(dirty?'修改仍未保存。点击“编辑周报”后可保存。':'')}
$('edit').onclick=()=>mode(true);$('done').onclick=()=>{if(updateDate())mode(false)};
function updateDate(){const a=$('start').value,b=$('end').value;if(Boolean(a)!==Boolean(b)||a>b){say('请填写一对有效日期，结束日不能早于起始日。');return false}if(period.dataset.start===a&&period.dataset.end===b)return true;period.dataset.start=a;period.dataset.end=b;const label=!a?'周期未填写':a.replaceAll('-','.')+(a===b?'':' – '+(a.slice(0,4)===b.slice(0,4)?b.slice(5):b).replaceAll('-','.'));period.replaceChildren(el('span',label,'range'));touch();return true}
for(const id of ['start','end'])$(id).oninput=()=>{touch();updateDate()};
for(const btn of all('[data-add]'))btn.onclick=()=>{const art=el('article',undefined,'item'),row=el('div',undefined,'title-row'),h=el('h3'),p=el('p',undefined,'copy');[h,p].forEach(x=>{x.setAttribute('data-field','');editable(x,true)});row.append(h);art.append(row,p);$(btn.dataset.add).append(art);ops(art);h.focus();touch()};
document.addEventListener('input',e=>{if(editing&&e.target.closest('[data-field]'))touch()});
document.addEventListener('paste',e=>{if(!e.target.closest('[data-field]')||!editing)return;e.preventDefault();const sel=window.getSelection();if(!sel.rangeCount)return;const r=sel.getRangeAt(0);r.deleteContents();const n=document.createTextNode(e.clipboardData.getData('text/plain'));r.insertNode(n);r.setStartAfter(n);r.collapse(true);sel.removeAllRanges();sel.addRange(r);touch()});document.addEventListener('drop',e=>{if(editing&&e.target.closest('[data-field]'))e.preventDefault()});
// Rebuild editable descendants from text and a small set of inline formatting only.
function cleanFields(root){const copy=(n,target)=>{if(n.nodeType===3){target.append(document.createTextNode(n.data));return}if(n.nodeType!==1)return;const tag=n.tagName;if(['SCRIPT','STYLE','IFRAME','OBJECT','IMG','SVG','MATH'].includes(tag))return;if(tag==='BR'){target.append(el('br'));return}const box=el('span');for(const mark of textMarks)if(n.classList.contains(mark))box.classList.add(mark);if(tag==='U')box.classList.add('wr-underline');if(tag==='B'||tag==='STRONG')box.style.fontWeight='700';for(const [k,re] of Object.entries({fontSize:/^(14|16|18|22)px$|^inherit$/,fontWeight:/^(400|700|bold|normal)$/,color:/^(#[0-9a-f]{6}|rgb\([\d,\s]+\)|inherit)$/i})){if(re.test(n.style?.[k]||''))box.style[k]=n.style[k]}if(['DIV','P','LI'].includes(tag)&&target.childNodes.length)target.append(el('br'));for(const c of n.childNodes)copy(c,box);target.append(box.hasAttribute('style')||box.className?box:unwrap(box))};const unwrap=n=>{const f=document.createDocumentFragment();while(n.firstChild)f.append(n.firstChild);return f};for(const f of all('[data-field]',root)){const next=document.createDocumentFragment();for(const n of [...f.childNodes])copy(n,next);f.replaceChildren(next);editable(f,false)}}
function snapshot(){const root=document.documentElement.cloneNode(true);root.querySelector('body').classList.remove('editing');all('.row-ops,.point-remove,.link-editor,.detail-controls,.detail-actions',root).forEach(n=>n.remove());cleanFields(root);tidyEmptyCopies(root);overviewMode(root,false);tidyDetails(root);all('.points>li',root).filter(n=>!n.textContent.trim()).forEach(n=>n.remove());all('.points:empty,.artifacts:empty',root).forEach(n=>n.remove());root.querySelector('#status').textContent='';root.querySelector('#edit').removeAttribute('hidden');root.querySelector('title').textContent=root.querySelector('h1').textContent.trim()||'应用研究周报';all('details[open]',root).forEach(n=>n.removeAttribute('open'));return root}
const serialize=root=>'<!doctype html>\n'+root.outerHTML;
function download(html,name){const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
$('download').onclick=()=>{if(!updateDate())return;try{download(serialize(snapshot()),'研发周报-'+(period.dataset.start||'草稿')+'.html');say('已请求下载可编辑副本，请在下载列表确认。')}catch{say('下载受限，请用桌面浏览器打开 HTML 后保存。')}};
$('fresh').onclick=()=>{try{const root=snapshot();root.querySelector('meta[name="weekly-report-id"]').content=crypto.randomUUID();for(const id of ['progress-items','plan-items'])root.querySelector('#'+id).replaceChildren();const p=root.querySelector('.period');p.dataset.start='';p.dataset.end='';p.replaceChildren(el('span','周期未填写','range'));root.querySelector('.sample').textContent='';root.querySelector('#overview-text')?.replaceChildren();overviewMode(root,false);download(serialize(root),'研发周报-空白.html');say('已请求下载空白母版，当前周报没有改变。')}catch{say('此环境不支持下载，可用生成器创建空白周报。')}};
$('disk').onclick=async()=>{if(!updateDate())return;if(typeof window.showOpenFilePicker!=='function'){say('当前环境不支持原文件写入，请下载副本。');return}try{if(!handle)[handle]=await window.showOpenFilePicker({multiple:false,types:[{description:'已保存的同一份 HTML 周报',accept:{'text/html':['.html']}}]});const source=await (await handle.getFile()).text();const id=new DOMParser().parseFromString(source,'text/html').querySelector('meta[name="weekly-report-id"]')?.content;if(id!==document.querySelector('meta[name="weekly-report-id"]').content){handle=null;say('所选文件不是本份周报，未写入。请选择同一份周报或下载副本。');return}if(!confirm('用当前编辑内容更新所选周报“'+handle.name+'”？'))return;const file=await handle.createWritable();await file.write(serialize(snapshot()));await file.close();dirty=false;say('已保存到 '+handle.name)}catch(e){handle=null;say(e.name==='AbortError'?'已取消，没有写入文件。':'当前未能写入文件，请下载副本。')}};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
})();
