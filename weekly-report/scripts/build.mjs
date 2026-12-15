import {readFile,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {extname} from 'node:path';
const [src,out,...extra]=process.argv.slice(2);
if(!src||!out||extra.length||extname(out).toLowerCase()!=='.html') throw Error('用法：node scripts/build.mjs 输入.json 新文件.html');
const read=name=>readFile(new URL(name,import.meta.url),'utf8');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const s=(v,required=false)=>{if(v!=null && typeof v!=='string')throw Error('文字字段必须为字符串');if(required&&!v?.trim())throw Error('缺少标题');return esc(v??'')};
const r=JSON.parse(await readFile(src,'utf8'));
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const start=r.start??'',end=r.end??'';
if((start||end)&&(!date(start)||!date(end)||start>end))throw Error('日期应成对提供，且起始日不晚于结束日');
const periodText=(a,b)=>!a?'周期未填写':a.replaceAll('-','.')+(a===b?'':' – '+(a.slice(0,4)===b.slice(0,4)?b.slice(5):b).replaceAll('-','.'));
const period=`<span class="range">${periodText(start,end)}</span>`;
function artifactLink(link){
  if(typeof link?.label!=='string'||!link.label.trim()||typeof link.url!=='string')throw Error('产出链接需要显示文字和地址');
  const url=link.url.trim();let parsed;try{parsed=new URL(url)}catch{}
  if(!/^https?:\/\//i.test(url)||/[\s\\\u0000-\u001f\u007f]/u.test(url)||!parsed?.hostname||parsed.username||parsed.password)throw Error('请使用不含账号密码的完整 HTTP(S) 地址');
  return `<a class="artifact-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(link.label.trim())}</a>`;
}
function renderPoints(points){if(!Array.isArray(points))throw Error('points 必须是数组');return points.length?`<ul class="points" role="list">${points.map(x=>{const t=typeof x==='string'?s(x,true):`<strong>${s(x?.label,true)}</strong>：${s(x?.text,true)}`;return `<li><span data-field>${t}</span></li>`}).join('')}</ul>`:''}
function renderDetails(v){const lines=(v.details??[]).filter(x=>{s(x);return x?.trim()});if(!lines.length)return '';const title=s(v.detailsTitle).trim()||'查看工作细节';return `<details class="details"><summary><span data-field>${title}</span></summary><ul>${lines.map(x=>`<li><span data-field>${s(x)}</span></li>`).join('')}</ul></details>`}
function direction(g){if(!g||!Array.isArray(g.points)||!Array.isArray(g.links??[])||!Array.isArray(g.details??[]))throw Error('方向需有标题及 points 数组');return `<div class="direction"><h4 data-field>${s(g.title,true)}</h4>${renderPoints(g.points)}${g.links?.length?`<div class="artifacts">${g.links.map(artifactLink).join('')}</div>`:''}${renderDetails(g)}</div>`}
function item(v,plan){
  if(!v||typeof v!=='object'||Array.isArray(v))throw Error('事项必须为对象');
  let {points=[],body=''}=v;const {links=[],details=[]}=v;
  if(!Array.isArray(points)||!Array.isArray(links)||!Array.isArray(details))throw Error('points、links 和 details 必须是数组');
  s(body);const lines=(body||'').trim().split(/\r?\n/);const marker=/^\s*[-·•—]\s+/u;
  if(!points.length&&lines.length>1&&lines.every(x=>marker.test(x))){points=lines.map(x=>x.replace(marker,''));body=''}
  if(!Array.isArray(v.directions??[]))throw Error('directions 必须是数组');
  const list=renderPoints(points)+(v.directions??[]).map(direction).join('');
  const refs=links.length?`<div class="artifacts">${links.map(artifactLink).join('')}</div>`:'';
  return `<article class="item"><div class="title-row"><h3 data-field>${s(v.title,true)}</h3>${!plan&&v.status?`<span class="pill" data-field>${s(v.status)}</span>`:''}</div>${!plan&&v.result?`<p class="headline" data-field>${s(v.result)}</p>`:''}<p class="copy" data-field>${s(body)}</p>${list}${refs}${renderDetails(v)}</article>`;
}
if(!Array.isArray(r.progress)||!Array.isArray(r.plans))throw Error('需提供 progress 与 plans 数组');
const overview=s(r.overview).trim();
const values={OVERVIEW:overview,OVERVIEWHIDDEN:overview?'':' hidden',ID:randomUUID(),TITLE:s(r.title,true),HEAD:s(r.title,true),START:start,END:end,PERIOD:period,PROGRESS:r.progress.map(v=>item(v,false)).join(''),PLANS:r.plans.map(v=>item(v,true)).join(''),NOTICE:r.sample===true?'版式样稿，项目与安排均为虚构。':'',EDITOR:await read('../assets/editor.js')};
const html=(await read('../assets/template.html')).replace(/@@([A-Z]+)@@/g,(m,k)=>{if(!(k in values))throw Error(m);return values[k]});
await writeFile(out,html,{flag:'wx'}).catch(e=>{if(e.code==='EEXIST')throw Error('输出文件已存在；请使用新文件名，避免覆盖浏览器修改。');throw e});console.log('已生成：'+out);
