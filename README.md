# weekly-report

把零散的开发记录写成一份可以直接在组会上讲的个人周报。适合应用研究和工程研发：同事能看出你做了哪部分、验证到哪一步，以及下周准备先做什么。

默认生成 Markdown 短稿；需要展示或继续改稿时，可以生成一份**离线可编辑的 HTML**。v0.6.0 的正式版式用一张浅灰蓝圆角外卡包住整份周报，右上角用单行小字标报告周期。里面只有 **01 本周进展**、**02 下周计划** 两张栏目卡；独立事项之间用细横线分隔，不逐项套卡。

[查看 Skill 规则](weekly-report/SKILL.md) · [查看写作示例](weekly-report/references/writing.md) · [下载 HTML 样稿](https://github.com/Ziheng299/weekly-report-html/raw/refs/heads/main/weekly-report/assets/weekly-preview.html)

## 不用安装，先看效果

下载上面的 HTML 样稿，用浏览器打开。点页脚 **编辑周报**，试着改一句话、选中几个字加粗，再点 **下载副本**。重新打开副本，内容、格式和编辑功能都会保留。要从头写，选 **新建空白副本**，不会动当前这一份。

## 安装到 WorkBuddy

两种方式任选其一，不需要重复安装。

- **有技能包 `weekly-report.zip`**：打开「专家·技能·连接器 → 技能 → 添加技能 → 上传技能」，选择这个 ZIP，然后在「已安装」中确认 `weekly-report` 已启用。[官方安装说明](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market)
- **从 GitHub 源码安装（macOS / Linux）**：下载或克隆本仓库，在仓库根目录运行下面的命令。只复制 `weekly-report/` 子目录，不要直接导入 GitHub 的整个源码 ZIP。这是用户级安装，跨项目可用；遇到已有安装则停止，不覆盖自己的改动。

```bash
mkdir -p "$HOME/.workbuddy/skills"
if [ ! -e "$HOME/.workbuddy/skills/weekly-report" ] && [ ! -L "$HOME/.workbuddy/skills/weekly-report" ]; then
  cp -R weekly-report "$HOME/.workbuddy/skills/weekly-report"
else
  echo "已有同名技能，未覆盖。"
fi
```

安装后入口是 `~/.workbuddy/skills/weekly-report/SKILL.md`。新开一个 WorkBuddy 对话，直接点名技能并贴随手记即可。日常写周报不用写 JSON，也不用运行构建命令。

## 平时怎么用

- **写组会短稿**：`用 weekly-report 把下面的随手记整理成个人研发周报。` 接着贴记录，最好说清谁做了什么、在哪个环境验证过、下周准备做什么。
- **生成网页版**：在同一句后加 `请生成可在浏览器里编辑的 HTML。` 需要报告周期就写明起止日期。
- **只润色旧稿**：`用 weekly-report 润色下面这份周报，不新增事项，不改变分工和完成程度。`

例如：

> 用 weekly-report 整理我的组会周报。架构师定了流程，我接了查询接口和结果卡片，只用模拟数据跑过内部预演。下周拿到样例后核对真实字段。请不要把预演写成已上线。

对应的短稿可以是：

**本周进展**　按架构师定的流程，我接好了查询接口和结果卡片，已用模拟数据跑通内部预演。

**下周计划**　拿到接口样例后，核对真实返回字段与卡片展示是否一致。

材料没有提到的负责人、指标、交付状态和客户态度，不会靠模板补齐。需要别人拍板时，问题写在对应计划末尾，不增加固定的“请确认”模块。

## 从 JSON 生成 HTML

需要 **Node.js 20 或以上**，不用安装 npm 依赖。以下命令在仓库根目录运行：

```bash
# 周报保存在独立目录；该目录默认不进入 Git
mkdir -p reports
node weekly-report/scripts/build.mjs weekly-report/examples/report.json reports/demo.html

# 或生成空白母版，在浏览器中填入本周内容
node weekly-report/scripts/build.mjs weekly-report/assets/blank-report.json reports/blank.html
```

生成自己的周报时，复制 [`examples/report.json`](weekly-report/examples/report.json) 到 `reports/`，改好后把它作为第一个参数传入。`start` 和 `end` 同时填写 ISO 日期，或同时留空；`progress` 是本周项目数组，`plans` 是下周计划数组。使用真实素材时，移除示例中的 `sample: true` 标记。**输出文件已存在时，生成器会停止**，避免覆盖浏览器里改过的稿件。

## 保存与隐私

- **结束编辑不是保存。** 跨浏览器最稳妥的方式是下载副本。支持本地文件写入的桌面浏览器还可以选择同一份周报、授权后写回；预览面板不一定支持。
- 页面没有云同步、自动保存或第三方字体请求。HTML 是可读明文，分享前自行检查客户信息、指标和项目名称；内置样稿为虚构数据。

## 仓库目录

```text
weekly-report/
├── SKILL.md                    # 触发条件、写法与事实边界
├── references/writing.md       # 如何把工作记录压成两段周报
├── examples/report.json        # 虚构的结构化输入
├── assets/                     # 空白数据、页面模板、编辑器、离线样稿
└── scripts/build.mjs           # 无依赖生成器
```

离线编辑和模板分层参考 [YFan-L/weekly-report-html-skill](https://github.com/YFan-L/weekly-report-html-skill)，写作参考[王思睿的 4P 方法](https://zhuanlan.zhihu.com/p/473587204)和 [Zoho Projects 的项目周报写法](https://www.zoho.com.cn/projects/articles/publication.html)：结果写给安排工作的人看，技术细节留给需要核对的人；未完成项如实交代，不把测试通过率写成项目完成率。参考来源与本项目的取舍记录在 [SKILL.md](weekly-report/SKILL.md) 和 [writing.md](weekly-report/references/writing.md) 中。
