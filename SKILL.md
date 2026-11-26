---
name: html-textbook-notes
description: 用纯静态 HTML 编写与维护“课本风”学习笔记——共享 CSS 主题、章节模板、目录页、按章自动编号的 LaTeX 公式、段落级网页批注（在页面里点段落写意见，批注经本机收件箱进入智能体，跨 agent 可用），配合 git 与修订标记审阅工作流（新增绿 / 删除红、编号点选、逐处接受或拒绝）。当用户要新建/续写这类纯 HTML 笔记、调整排版主题、增删章节、给公式自动编号、在网页里批注并让智能体修改，或审阅 AI 的改动时使用。适合数学、物理、有限元等任何学科。
---

# 纯 HTML 课本风学习笔记

一套**零依赖、可直接用浏览器打开**的学习笔记写法：干净清爽的“中学课本”排版 + 共享样式表 + 模板化章节 + git 版本管理 + 网页内可审阅的修订标记。本文档自包含，附录含全部配套资源，可在任何新笔记项目里落地。

## 何时用

- 用户要新建一套这样的学习笔记，或往已有笔记里加/改章节；
- 用户要调整排版主题（配色、字体、组件样式）；
- 用户需要**审阅**（接受/拒绝）AI 对笔记所做的改动。

## 核心原则（硬规则）

- **纯静态**：只有 HTML + 一份共享 CSS（外加可选的小脚本：审阅 `review.js`、编号 `numbering.js`、批注 `comments.js`，以及可选的本地收件箱 `tools/commentd.py`）。可选组件缺席时，文档只是少了交互，内容照常可读。**不要引入** `package.json`、打包器、框架、构建/测试/lint 工具。笔记必须能双击直接在浏览器打开。
- **样式集中**：所有样式只存在于共享 CSS（`assets/css/textbook.css`）。**禁止**在任何页面里写内联 `<style>`。缺样式就加进 CSS，而不是页面。
- **模板驱动**：新章节从 `template.html` 复制，只改内容。
- **公式用 LaTeX**：由 MathJax 渲染；行内 `$...$`，独立成行 `\[ ... \]` 或 `$$...$$`。保持 `<head>` 里的 MathJax 脚本块原样。
- **路径深度**：`chapters/` 内文件引用 `../assets/...`；根目录文件引用 `assets/...`。
- **目录手工维护**：`index.html` 的目录是唯一导航，不会自动生成。加章节时必须同步目录，并接好相邻章的上一章/下一章链接。
- **语言中文**（`lang="zh-CN"`）：正文衬线、标题无衬线，均由 CSS 设定。
- **图形优先内联 `<svg>`**；确需位图放 `assets/img/`。
- **git 维护变更**：每次成体系的改动都应 `git commit`（提交信息用中文、说清做了什么）。

## 项目结构

```
笔记项目/
├── index.html                     # 封面 + 目录
├── template.html                  # 章节模板（含全部组件示例与注释）
├── assets/
│   ├── css/textbook.css           # 唯一样式源，设计变量在 :root
│   └── js/
│       ├── review.js              # 审阅条（有修订标记时才生效）
│       ├── numbering.js           # 公式按章自动编号（可选）
│       └── comments.js            # 段落批注 UI（可选，跨智能体）
├── chapters/NN-*.html             # 各章
├── .review/                       # comments.jsonl / processed.jsonl（可选，跨智能体批注）
└── tools/
    ├── review.py                  # 修订标记的 list/status/accept/reject
    ├── pids.py                    # 段落编号 check / assign（批注用）
    └── commentd.py                # 本机批注收件箱（可选）
```

`AGENTS.md`（若存在）应记录本项目的同类约定，便于后续会话遵循。

## 主题与排版系统

配色改 `textbook.css` 顶部的 `:root` 变量即可整体换色。默认是一套**赭橙**主色：

- 主色 `--ochre` / `--ochre-dark` / `--ochre-soft` / `--ochre-bg` / `--ochre-line`；
- 正文 `--ink` / `--ink-soft` / 纸面 `--paper`；
- 语义色 `--green`（定义）、`--blue`（思考）、`--amber`（提示）、`--red`（注意）；
- 字体 `--sans`（标题/界面）、`--serif`（正文）、`--mono`（代码）；
- 版心 `--content-width`（默认 860px）、圆角 `--radius`。

换主题只动这几个变量，不要在每个页面里覆盖。

可直接复用的组件类：

| 用途 | 标记 | 说明 |
|---|---|---|
| 节标题 | `h2.section`（内 `<span class="sec-num">`）、`h3.subsection` | 自动带主色编号/竖条 |
| 定义/概念 | `div.box.definition` + `.box-title` | 绿 |
| 定理/公式 | `div.box.theorem` + `.box-title` | 赭橙、左侧粗条 |
| 思考/讨论 | `div.box.think` + `.box-title` | 蓝 |
| 提示/技巧 | `div.box.tip` + `.box-title` | 琥珀 |
| 注意/易错 | `div.box.warn` + `.box-title` | 红 |
| 例题 | `div.example`（`.ex-head` / `.ex-body` / `.solution` + `.sol-label`） | 带表头与解答区 |
| 独立公式 | `div.formula` | 居中；编号由 `numbering.js` 自动生成（见「公式编号」），`data-eq` 供交叉引用 |
| 图 | `figure` + `figcaption`（`.fig-num`） | 内联 SVG 或 `<img>` |
| 表格 | 原生 `table` | 已配色 |
| 列表 | `ul.plain` | 主色方块符号 |
| 章末小结 | `div.summary` + `.summary-title` | 知识梳理 |
| 术语表 | `dl.glossary`（`dt`/`dd`） | |
| 目录/封面 | `.toc`、`.toc-part`、`.toc li`、`.cover` | 见 `index.html` |

**不要新造标记**，先复用上表。需要新样式就加进 CSS 并在此表登记。

## 写 / 改一章的流程

1. 复制 `template.html` → `chapters/NN-<英文短名>.html`，改 `<title>`、页眉、章号与章名。
2. 只写内容，套用上表组件；公式用 LaTeX；结构复杂处用内联 SVG 画图。
3. 保持 `<head>` 的 MathJax 脚本块、以及审阅脚本引用（`../assets/js/review.js`）不变。
4. 在 `index.html` 目录里加一条 `<li>`（`.toc-num` + `.toc-title` 链接 + `.toc-desc`）。
5. 接好相邻章 `.book-footer` 里的「上一章 / 下一章」链接（新章若在中间，前后都要改）。
6. `git add -A && git commit -m "…"`。

## 审阅工作流（AI 改动默认走这里）

改**已有**笔记时，**不要直接覆盖**：用修订标记包住改动，用户在浏览器里能直接看到，并决定接受/拒绝。

标记写法：

- 行内新增：`<ins class="tc-ins">新内容</ins>`
- 行内删除：`<del class="tc-del">旧内容</del>`
- 整段（块级）新增：`<!--TC-INS-->` … `<!--/TC-INS-->` 包住块，并给块元素加 `tc-ins` 类，例如
  `<!--TC-INS--><div class="box tip tc-ins">…</div><!--/TC-INS-->`
- 整段（块级）删除：用 `TC-DEL` 哨兵 + `tc-del` 类。

网页效果：新增绿底、删除红底删除线；右下角出现「审阅条」，给每处按出现顺序编号（角标 1、2、3…），可点角标/色区**选中**某处，点「复制引用」得到形如 `chapters/02-xxx.html #2` 的引用，用户把该引用发来即可精确指名。

处理命令（`tools/review.py`）：

```bash
python3 tools/review.py list                      # 列出每处编号 + 摘要（顺序 = 网页角标编号）
python3 tools/review.py status                    # 各文件还剩几处改动
python3 tools/review.py accept [--only 2 | --only 2,5] [文件...]   # 接受（全部或指定处）
python3 tools/review.py reject [--only 2 | --only 2,5] [文件...]   # 拒绝（全部或指定处）
```

约定：

- 编号**每文件各自从 1 开始**，顺序 = 页面角标顺序 = `list` 顺序，三者一致；`--only` 只作用于指定处（多文件时一次给一个文件）。
- 默认处理 `index.html`、`template.html`、`chapters/*.html`。
- **提交前确保没有残留** `tc-ins` / `tc-del` / `TC-INS` / `TC-DEL`（可用 `status` 检查）。
- **全新内容**，或用户明确说“直接改”，才不带标记直接写。

## 公式编号（按章自动）

每个 `div.formula` 自动得到 `(章.序)`，章号取自 `.chapter-num`。一章一页，天然每章从 .1 重新数。

- 文件：`assets/js/numbering.js`（附录 D 完整源码），页面在 `</body>` 前引用：

  ```html
  <script src="../assets/js/numbering.js"></script>
  ```

- 写法：

  ```html
  <div class="formula" data-eq="energy">\[ ... \]</div>   → 右侧 (3.1)
  <span class="eqref" data-eq="energy"></span>            → 自动填 (3.1)，可点击跳转
  <div class="formula" data-noeq> ... </div>              → 不编号
  ```

- CSS 三条（`.formula{position:relative}`、`.formula .eq-num`、`.eqref`）已并入附录 A 末尾。
- **不要**用 MathJax 的 `tags:'ams'`：它只能按页从 (1) 数，没有章前缀，跨页失效，且与手工 `.formula-number` 冲突。
- 编号是**运行时注入**的 `span.eq-num`，源码里没有：浏览器查看/打印/导 PDF 正常；不执行 JS 的转换工具看不到。所以正文引用一律写 `<span class="eqref" data-eq="...">`，**不要写死**「式 (3.4)」。
- 旧的 `.formula-number[data-num]` 手工编号视为废弃，遇到就删掉改用脚本。

## 段落级批注（跨智能体）

目的：在网页里点段落写批注，**不回到聊天窗口、不复制粘贴**，批注自动进入智能体的收件箱。

### 1. 段落编号（前提）

- 每个叶子块（`p` / `li` / `tr` / `figure` / `div.formula` / `h2` / `h3` / `.box` 的标题行）带 `data-pid="pN"`，**文件内唯一**。
- 规则：新块取当前最大号 + 1；**不复用、不重排**；改内容、改样式、外包一层容器都保留 `data-pid`；删除段落后编号留空，不回收。
- **一段一行**：一行 = 一个 pid = 一处 git diff。
- 自检：`grep -o 'data-pid="[^"]*"' f.html | sort | uniq -d` 应无输出。

### 2. 数据契约（唯一与智能体无关的部分）

`.review/comments.jsonl`，一行一条：

```json
{"file":"chapters/03-x.html","pid":"p17","excerpt":"段落开头最多 80 字","text":"这条公式应写成矩阵求逆","ts":"2026-11-26T14:32:15.422Z"}
```

- `ts` 是**批注身份**（同一段可以有多条）；`(file, pid)` 是目标；`excerpt` 只用于人工核对与兜底，**不做定位**。
- 处理完追加 `.review/processed.jsonl`：`{"file":…,"pid":…,"ts":…,"at":…}`；页面读它把角标置灰。

### 3. 网页侧（可选组件）

- `assets/js/comments.js`：点段落 → 右侧卡片（原文引文 + 历史批注 + 输入框）；Ctrl+Enter 加入待发；右下角窄 dock 批量发送；localStorage 暂存、离线自动重发。
- `tools/commentd.py`：本机 `127.0.0.1` 收件箱。`POST /comments` 落盘，静默 N 秒后把整批打到 stdout 并退出；`GET /status` 返回 `processed` 与文档 mtime；`POST /stop` 结束监听。
- 进程没起时页面自动降级成「复制批注」。
- 两个文件都在本技能目录下（`assets/js/comments.js`、`tools/commentd.py`），直接复制进项目。

### 4. 让智能体动起来（按宿主选适配器）

| 宿主 | 触发方式 |
|---|---|
| DSH | `bash` 以 `run_in_background` 起 `commentd.py`；进程退出 = 作业完成，空闲会话被 follow-up 轮次唤醒，用 `job_output` 取批次 |
| Claude Code | `claude -p "$(cat .review/latest.md)"`（或由 dispatcher 执行） |
| Codex | `codex exec "$(cat .review/latest.md)"` |
| opencode | `opencode run "$(cat .review/latest.md)"` |
| 任意 / 无工具 | 页面「复制批注」→ 人工粘贴 |

心法：**把「收到批注」定义成「进程退出」**。退出是宿主本来就会报告的事件，不需要任何专用 API。批注内容打到 stdout，或从 `comments.jsonl` 读。

### 5. 处理约定（任何智能体都照此执行）

1. 读 `comments.jsonl`（或页面导出的批注块），按 `file` 分组；
2. 每条 `grep -n 'data-pid="pNN"' <file>` 定位；
3. 就地改，套 `tc-ins` / `tc-del`（见「审阅工作流」）；
4. `python3 tools/review.py list` 复核编号，回一句「已改 p3、p8」；
5. 追加 `processed.jsonl`；
6. 若在用监听，重新挂上 `commentd.py`。

找不到 pid 时：用 `excerpt` 模糊匹配，并**明确报告「未找到段落，可能已删除或编号丢失」**，不要猜。

### 6. 边界

- **批注是意见，不是命令**：没有可执行内容时只回执、不动文档。
- 一个收批窗口内的多条批注 = 一批 = 一次唤醒，别一条一批。
- 删除段落时把 pid 记进 `.review/retired.jsonl`，避免批注悬空时无从判断。

### 7. 接入一个新项目

```bash
cp <技能目录>/assets/js/comments.js  <项目>/assets/js/
cp <技能目录>/assets/js/numbering.js <项目>/assets/js/   # 若要公式编号
cp <技能目录>/tools/commentd.py      <项目>/tools/
python3 tools/pids.py check  chapters/*.html   # 先看现状：重复、空号
python3 tools/pids.py assign chapters/*.html   # 一次性补编号（只加属性，不动内容）
```

每个页面 `</body>` 前加一行：

```html
<script src="../assets/js/comments.js"></script>
```

启动收件箱 `python3 tools/commentd.py --port 8767 --idle 5`，浏览器打开页面，右下角出现 dock 即接通。
样式无需另加：`.cmt-*` 与 `[data-pid]` 两段已并入附录 A 的 `textbook.css`。

## 复用 / 初始化一个新笔记项目

1. 新建目录，按上面的「项目结构」放好必需件：`index.html`、`template.html`、`assets/css/textbook.css`、`assets/js/review.js`、`tools/review.py`（附录 A/B/C 是完整原文）。可选件：`assets/js/numbering.js`（附录 D）、`assets/js/comments.js` 与 `tools/commentd.py`（本技能目录下可直接复制）。
2. 若要换主题，改 `textbook.css` 的 `:root` 变量（建议只改主色一族与字体）。
3. 改封面标题、`template.html` 的章名占位、`index.html` 的目录条目（章节骨架可直接用本技能目录的 `templates/chapter.html`）。
4. `git init` 并首次提交。
5. 建议在项目根写一份 `AGENTS.md`，抄录本文件的「核心原则 / 结构 / 审阅工作流」，让后续会话直接遵循。

> 本文件是“技能说明”，**无需安装**：把它（或整个 `skills/html-textbook-notes/` 目录）复制到任意笔记项目即可用；想让某个智能体自动加载，放进它的 skills 目录（DSH 用 `~/.dsh/skills/`，其他智能体同理）。

---

## 附录 A：`assets/css/textbook.css`（完整）

```css
/* 学习笔记 · 统一排版样式
   风格：中学课本 —— 干净、清爽、单主色（默认赭橙）
   用法：所有笔记 HTML 在 <head> 里引入本文件。 */
:root {
  --ochre:        #b5651d;   /* 主色 */
  --ochre-dark:   #8a4a12;
  --ochre-soft:   #e8a86a;
  --ochre-bg:     #faf3ea;
  --ochre-line:   #e7d3bd;

  --ink:          #2c2a27;
  --ink-soft:     #6a655d;
  --paper:        #fdfbf7;

  --green:        #2f7d5b;   /* 定义 / 概念 */
  --green-bg:     #eef6f0;
  --blue:         #2b6cb0;   /* 思考 / 讨论 */
  --blue-bg:      #edf3fa;
  --amber:        #b5861d;   /* 提示 */
  --amber-bg:     #fbf6e8;
  --red:          #b23b3b;   /* 注意 / 警示 */
  --red-bg:       #fbecec;

  --sans: "PingFang SC", "Microsoft YaHei", "Source Han Sans SC",
          "Noto Sans SC", "Hiragino Sans GB", system-ui, sans-serif;
  --serif: "Songti SC", "SimSun", "Source Han Serif SC", "Noto Serif SC",
           Georgia, serif;
  --mono: "JetBrains Mono", "Cascadia Code", "SFMono-Regular", Consolas,
          "Liberation Mono", monospace;

  --content-width: 860px;
  --radius: 8px;
}

* { box-sizing: border-box; }
html { scroll-behavior: smooth; }

body {
  margin: 0;
  background: var(--ochre-bg);
  color: var(--ink);
  font-family: var(--serif);
  font-size: 17px;
  line-height: 1.95;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.page {
  max-width: var(--content-width);
  margin: 0 auto;
  padding: 56px 44px 96px;
  background: var(--paper);
  min-height: 100vh;
  box-shadow: 0 0 0 1px var(--ochre-line);
}

@media (max-width: 720px) {
  body { font-size: 16px; }
  .page { padding: 32px 18px 64px; box-shadow: none; }
}

p { margin: 0 0 1em; text-align: justify; }
a { color: var(--ochre-dark); text-decoration: none; }
a:hover { text-decoration: underline; }
strong { color: var(--ochre-dark); }
hr { border: none; border-top: 1px dashed var(--ochre-line); margin: 2.2em 0; }

/* 页眉 / 页脚 */
.book-header {
  display: flex; justify-content: space-between; align-items: baseline;
  font-family: var(--sans); font-size: 13px; color: var(--ink-soft);
  letter-spacing: .05em;
  border-bottom: 2px solid var(--ochre); padding-bottom: 8px; margin-bottom: 40px;
}
.book-header .book-name { font-weight: 700; color: var(--ochre); }
.book-footer {
  margin-top: 56px; padding-top: 16px; border-top: 1px solid var(--ochre-line);
  font-family: var(--sans); font-size: 13px; color: var(--ink-soft);
  display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap;
}
.book-footer .nav a { margin-right: 14px; }

/* 章 / 节标题 */
.chapter-head { display: flex; align-items: center; gap: 20px; margin: 8px 0; }
.chapter-num {
  font-family: var(--sans); font-weight: 800; font-size: 40px; line-height: 1;
  color: var(--ochre); letter-spacing: -1px;
}
.chapter-meta { flex: 1; }
.chapter-kicker {
  font-family: var(--sans); font-size: 13px; letter-spacing: .35em;
  color: var(--ochre-soft); text-transform: uppercase;
}
.chapter-title {
  font-family: var(--sans); font-weight: 800; font-size: 30px; line-height: 1.3;
  margin: 2px 0 0; color: var(--ink);
}
.chapter-lead { font-size: 15px; color: var(--ink-soft); margin-top: 6px; }
.chapter-rule {
  height: 4px; border-radius: 2px;
  background: linear-gradient(90deg, var(--ochre) 0 64px, var(--ochre-line) 64px);
  margin: 18px 0 34px;
}
h2.section {
  font-family: var(--sans); font-size: 22px; font-weight: 700; color: var(--ink);
  margin: 2.2em 0 .9em; padding-left: 14px;
  border-left: 6px solid var(--ochre); line-height: 1.4;
}
h2.section .sec-num { color: var(--ochre); margin-right: .5em; font-weight: 800; }
h3.subsection {
  font-family: var(--sans); font-size: 18px; font-weight: 700;
  color: var(--ochre-dark); margin: 1.7em 0 .7em;
}
h3.subsection::before { content: "▍"; color: var(--ochre); margin-right: 6px; }
h4 { font-family: var(--sans); font-size: 16px; margin: 1.4em 0 .5em; }

/* 强调色块 */
.box { margin: 1.5em 0; padding: 16px 20px; border-radius: var(--radius);
       border: 1px solid; position: relative; }
.box .box-title { display: inline-flex; align-items: center; gap: 8px;
  font-family: var(--sans); font-weight: 700; font-size: 15px; margin-bottom: 8px; }
.box p:last-child { margin-bottom: 0; }
.box.definition { background: var(--green-bg); border-color: #bfe0cc; }
.box.definition .box-title { color: var(--green); }
.box.theorem { background: var(--ochre-bg); border-color: var(--ochre-line);
  border-left: 5px solid var(--ochre); }
.box.theorem .box-title { color: var(--ochre-dark); }
.box.think { background: var(--blue-bg); border-color: #c3d8ef; }
.box.think .box-title { color: var(--blue); }
.box.tip { background: var(--amber-bg); border-color: #ecdca8; }
.box.tip .box-title { color: var(--amber); }
.box.warn { background: var(--red-bg); border-color: #eec4c4; }
.box.warn .box-title { color: var(--red); }

/* 例题 / 解答 */
.example { margin: 1.8em 0; border: 1px solid var(--ochre-line);
  border-radius: var(--radius); overflow: hidden; }
.example .ex-head { background: var(--ochre); color: #fff; font-family: var(--sans);
  font-weight: 700; font-size: 15px; padding: 8px 18px; letter-spacing: .05em; }
.example .ex-body { padding: 16px 20px 4px; background: #fffdfa; }
.example .solution { border-top: 1px dashed var(--ochre-line);
  padding: 14px 20px 4px; background: #fffdfa; }
.example .solution .sol-label { font-family: var(--sans); font-weight: 700;
  color: var(--ochre-dark); margin-right: 6px; }

/* 公式（配合 MathJax） */
.formula { margin: 1.4em 0; padding: 6px 0; text-align: center; overflow-x: auto; }
.formula-number::after { content: "(" attr(data-num) ")"; float: right;
  color: var(--ink-soft); font-family: var(--serif); }
mjx-container[display="true"] { margin: 1.2em 0 !important; }
var { font-family: var(--serif); font-style: italic; }

/* 图表 */
figure { margin: 1.8em 0; text-align: center; }
figure img, figure svg { max-width: 100%; height: auto; }
figcaption { font-family: var(--sans); font-size: 14px; color: var(--ink-soft);
  margin-top: 8px; }
figcaption .fig-num { color: var(--ochre-dark); font-weight: 700; }

/* 表格 */
table { width: 100%; border-collapse: collapse; margin: 1.5em 0; font-size: 15px; }
th, td { border: 1px solid var(--ochre-line); padding: 8px 12px; text-align: left; }
th { background: var(--ochre-bg); font-family: var(--sans); font-weight: 700;
  color: var(--ochre-dark); }
tbody tr:nth-child(even) { background: #fdf8f2; }

/* 列表 */
ul, ol { margin: 0 0 1em; padding-left: 1.6em; }
li { margin: .35em 0; }
ul.plain { list-style: none; padding-left: 0; }
ul.plain > li { padding-left: 1.4em; position: relative; }
ul.plain > li::before { content: "▪"; color: var(--ochre);
  position: absolute; left: 0; }

/* 代码 / 变量 */
code, kbd { font-family: var(--mono); font-size: .9em; background: #f3ede4;
  border: 1px solid var(--ochre-line); border-radius: 4px; padding: .1em .4em;
  color: var(--ochre-dark); }
pre { background: #fbf6ef; border: 1px solid var(--ochre-line);
  border-left: 4px solid var(--ochre); border-radius: var(--radius);
  padding: 14px 18px; overflow-x: auto; font-size: 14px; line-height: 1.7; }
pre code { background: none; border: none; padding: 0; color: var(--ink); }

/* 章末小结 / 术语表 */
.summary { margin: 2.6em 0 1em; padding: 20px 24px; border-radius: var(--radius);
  background: linear-gradient(180deg, #fbf3e8, #fdfbf7);
  border: 2px solid var(--ochre-soft); }
.summary .summary-title { font-family: var(--sans); font-weight: 800;
  font-size: 17px; color: var(--ochre-dark); margin-bottom: 10px;
  display: flex; align-items: center; gap: 8px; }
.summary ul { margin-bottom: 0; }
dl.glossary dt { font-family: var(--sans); font-weight: 700;
  color: var(--ochre-dark); margin-top: .8em; }
dl.glossary dd { margin: .2em 0 0 1.4em; color: var(--ink); }

/* 修订标记（审阅 AI 改动；定稿后由 tools/review.py 清理） */
.tc-ins { background: #e3f4e8; color: var(--ink); text-decoration: none;
  border-bottom: 2px solid var(--green); border-radius: 2px; padding: 0 1px; }
.tc-del { background: #fbe3e3; color: #9a3b3b; text-decoration: line-through;
  text-decoration-thickness: 2px; border-radius: 2px; padding: 0 1px; }
p.tc-ins, div.tc-ins, li.tc-ins, tr.tc-ins, h2.tc-ins, h3.tc-ins { box-shadow: -5px 0 0 var(--green); }
p.tc-del, div.tc-del, li.tc-del, tr.tc-del, h2.tc-del, h3.tc-del { box-shadow: -5px 0 0 var(--red); opacity: .72; }
del.tc-del, ins.tc-ins { box-shadow: none; }
.tc-flash { outline: 3px solid var(--ochre-soft); outline-offset: 3px; border-radius: 3px; }
.tc-badge { display: inline-block; font-family: var(--sans); font-size: 10px;
  line-height: 1; font-weight: 700; vertical-align: 2px; background: var(--ochre);
  color: #fff; border-radius: 7px; padding: 2px 5px; margin: 0 3px 0 0;
  text-decoration: none; }
.tc-del .tc-badge { background: var(--red); }
.tc-selected { outline: 3px solid var(--ochre); outline-offset: 2px; border-radius: 3px; }

/* 审阅条（上移，避免与 .cmt-dock 重叠） */
.review-bar { position: fixed; right: 18px; bottom: 64px; z-index: 999;
  display: flex; align-items: center; gap: 8px; font-family: var(--sans);
  font-size: 13px; color: var(--ink-soft); background: #fff;
  border: 1px solid var(--ochre-line); border-radius: 10px;
  box-shadow: 0 6px 22px rgba(0,0,0,.14); padding: 8px 10px; }
.review-bar .rb-dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
.review-bar .rb-ins { background: #a6d9b8; }
.review-bar .rb-del { background: #e8b0b0; }
.review-bar .rb-count { font-weight: 700; color: var(--ochre-dark); }
.review-bar .rb-sel { color: var(--ochre-dark); font-weight: 700; min-width: 3.5em; }
.review-bar button { font-family: inherit; font-size: 13px; color: var(--ochre-dark);
  background: var(--ochre-bg); border: 1px solid var(--ochre-line);
  border-radius: 6px; padding: 3px 9px; cursor: pointer; }
.review-bar button:hover { background: var(--ochre); color: #fff; border-color: var(--ochre); }
.review-bar .rb-close { opacity: .55; padding: 3px 7px; }

/* 目录页 / 封面 */
.toc { margin-top: 2em; }
.toc-part { font-family: var(--sans); font-weight: 800; color: var(--ochre-dark);
  font-size: 15px; letter-spacing: .1em; margin: 1.8em 0 .6em;
  padding-bottom: 6px; border-bottom: 2px solid var(--ochre-line); }
.toc ol { list-style: none; padding: 0; margin: 0; }
.toc li { display: flex; align-items: baseline; gap: 10px; padding: 7px 2px;
  border-bottom: 1px dotted var(--ochre-line); }
.toc li .toc-num { font-family: var(--sans); font-weight: 700; color: var(--ochre); min-width: 2.4em; }
.toc li .toc-title { flex: 1; }
.toc li .toc-desc { color: var(--ink-soft); font-size: 13px; font-family: var(--sans); }
.cover { text-align: center; padding: 60px 0 30px; }
.cover .cover-kicker { font-family: var(--sans); letter-spacing: .5em;
  color: var(--ochre-soft); font-size: 13px; }
.cover h1 { font-family: var(--sans); font-weight: 800; font-size: 44px;
  margin: 18px 0 8px; color: var(--ochre-dark); letter-spacing: 2px; }
.cover .cover-sub { color: var(--ink-soft); font-size: 16px; }
.cover .cover-mark { width: 64px; height: 4px; border-radius: 2px;
  background: var(--ochre); margin: 26px auto; }

/* 打印 */
@media print {
  body { background: #fff; font-size: 12pt; }
  .page { box-shadow: none; max-width: none; padding: 0; }
  .book-header, .book-footer { display: none; }
  h2.section { page-break-after: avoid; }
  .example, .box, figure, table { page-break-inside: avoid; }
}

/* 公式按章自动编号（assets/js/numbering.js 注入 .eq-num） */
.formula { position: relative; }
.formula .eq-num { position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
  font-family: var(--serif); font-size: 14px; color: var(--ink-soft); white-space: nowrap; }
.eqref { color: var(--ochre-dark); text-decoration: none; }
.eqref-linked { border-bottom: 1px dotted var(--ochre-line); }
.eqref-linked:hover { border-bottom-style: solid; }

/* 段落批注（assets/js/comments.js） */
[data-pid] { position: relative; }
[data-pid].cmt-target { outline: 2px solid var(--ochre); outline-offset: 3px; border-radius: 3px; background: #fdf3e4; }
.cmt-bubble { position: absolute; right: -42px; top: .25em; width: 27px; height: 27px;
  display: flex; align-items: center; justify-content: center; border-radius: 50%;
  border: 1px solid var(--ochre-line); background: #fff; color: var(--ochre-dark);
  font-family: var(--sans); font-size: 11px; font-weight: 700; line-height: 1; padding: 0;
  cursor: pointer; box-shadow: 0 1px 4px rgba(0,0,0,.10); transition: transform .12s; }
.cmt-bubble:hover { transform: scale(1.12); }
.cmt-bubble.pending { background: #fdf1da; border-color: #e6cfa4; color: #8a5a12; }
.cmt-bubble.sent { background: #e8f4ec; border-color: #bfe0cc; color: var(--green); }
.cmt-bubble.done { background: #eef1ef; border-color: #d7ddd9; color: #7a857e; }
@media (max-width: 900px) { .cmt-bubble { right: -4px; top: -.9em; } }

.cmt-card { position: fixed; z-index: 1002; width: 300px; background: #fff;
  border: 1px solid var(--ochre-line); border-radius: 10px; padding: 10px 12px;
  box-shadow: 0 12px 32px rgba(0,0,0,.18); font-family: var(--sans); font-size: 13px; color: var(--ink); }
.cmt-card .c-head { display: flex; justify-content: space-between; align-items: center;
  font-size: 12px; font-weight: 700; color: var(--ochre-dark); margin-bottom: 4px; }
.cmt-card .c-close { border: none; background: none; cursor: pointer; font-size: 16px; color: var(--ink-soft); padding: 0 2px; }
.cmt-card .c-quote { font-size: 11px; color: var(--ink-soft); border-left: 3px solid var(--ochre-line);
  padding-left: 7px; margin-bottom: 6px; line-height: 1.5; }
.cmt-card .c-list { max-height: 180px; overflow: auto; }
.cmt-card .c-item { border-top: 1px dashed var(--ochre-line); padding: 5px 0; }
.cmt-card .c-meta { font-size: 11px; margin-bottom: 2px; }
.cmt-card .c-st.done { color: #7a857e; }
.cmt-card .c-st.sent { color: var(--green); }
.cmt-card .c-st.pending { color: #8a5a12; }
.cmt-card .c-text { font-family: var(--serif); font-size: 13px; line-height: 1.65; }
.cmt-card .c-empty { color: var(--ink-soft); font-size: 12px; }
.cmt-card .c-compose { margin-top: 8px; border-top: 1px solid var(--ochre-line); padding-top: 8px; }
.cmt-card .c-compose textarea { width: 100%; height: 64px; resize: vertical; font-family: var(--serif);
  font-size: 13px; line-height: 1.6; border: 1px solid var(--ochre-line); border-radius: 6px;
  padding: 6px 8px; color: var(--ink); }
.cmt-card .c-actions { display: flex; gap: 6px; margin-top: 6px; }
.cmt-card .c-actions button { font-family: inherit; font-size: 12px; cursor: pointer; color: var(--ochre-dark);
  background: var(--ochre-bg); border: 1px solid var(--ochre-line); border-radius: 6px; padding: 3px 9px; }
.cmt-card .c-actions button.primary { background: var(--ochre); color: #fff; border-color: var(--ochre); }
.cmt-card .c-actions button:disabled { opacity: .45; cursor: default; }

.cmt-dock { position: fixed; right: 14px; bottom: 14px; z-index: 1000; display: flex;
  align-items: center; gap: 8px; padding: 6px 10px; font-family: var(--sans); font-size: 12px;
  color: var(--ink-soft); background: #fff; border: 1px solid var(--ochre-line);
  border-radius: 10px; box-shadow: 0 6px 20px rgba(0,0,0,.14); }
.cmt-dock .cmt-dot { width: 9px; height: 9px; border-radius: 50%; background: #bbb; }
.cmt-dock .cmt-dot.ok { background: var(--green); }
.cmt-dock .cmt-ver { font-size: 10px; color: #fff; background: var(--ochre-soft); border-radius: 4px; padding: 1px 4px; }
.cmt-dock .cmt-n { color: var(--ochre-dark); font-weight: 700; }
.cmt-dock button { font-family: inherit; font-size: 12px; color: var(--ochre-dark); background: var(--ochre-bg);
  border: 1px solid var(--ochre-line); border-radius: 6px; padding: 3px 8px; cursor: pointer; }
.cmt-dock button:hover { background: var(--ochre); color: #fff; border-color: var(--ochre); }
.cmt-dock .cmt-toast { color: var(--green); }
.cmt-dock .cmt-toast.err { color: var(--red); }

.cmt-banner { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 1000;
  font-family: var(--sans); font-size: 13px; color: #fff; background: var(--ochre);
  border-radius: 8px; padding: 7px 16px; box-shadow: 0 6px 18px rgba(0,0,0,.18); cursor: pointer; }
```

## 附录 B：`assets/js/review.js`（完整）

```javascript
/* 审阅条：给页面里的修订标记（.tc-ins / .tc-del）编号、点选、复制引用，
   并提供逐处导航。接受/拒绝由 tools/review.py 完成。
   没有修订标记时本脚本不做任何事。 */
(function () {
  var INS = 'tc-ins', DEL = 'tc-del';

  function changes() {
    return Array.prototype.slice.call(
      document.querySelectorAll('.' + INS + ', .' + DEL)
    );
  }

  function fileRef() {
    var parts = location.pathname.split('/');
    return parts.slice(-2).join('/'); // 形如 chapters/02-xxx.html
  }

  function init() {
    var items = changes();
    if (!items.length) return;

    // 编号 + 角标
    items.forEach(function (el, i) {
      el.setAttribute('data-tc-index', i + 1);
      var badge = document.createElement('sup');
      badge.className = 'tc-badge';
      badge.textContent = i + 1;
      el.insertBefore(badge, el.firstChild);
    });

    var selected = 0;

    var bar = document.createElement('div');
    bar.className = 'review-bar';
    bar.innerHTML =
      '<span><span class="rb-dot rb-ins"></span>新增　' +
      '<span class="rb-dot rb-del"></span>删除</span>' +
      '<span class="rb-count"></span>' +
      '<button data-act="prev" title="上一处">▲</button>' +
      '<button data-act="next" title="下一处">▼</button>' +
      '<button data-act="isolate" title="只显示有改动的段落">只看改动</button>' +
      '<span class="rb-sel"></span>' +
      '<button data-act="copy" title="复制该处的引用，直接发给 AI">复制引用</button>' +
      '<button data-act="close" class="rb-close" title="隐藏此浮层">×</button>';
    document.body.appendChild(bar);

    var countEl = bar.querySelector('.rb-count');
    var selEl = bar.querySelector('.rb-sel');

    function refresh() {
      items = changes();
      countEl.textContent = items.length + ' 处';
    }
    refresh();

    function select(n, scroll) {
      selected = n;
      items.forEach(function (el) {
        el.classList.toggle('tc-selected', Number(el.getAttribute('data-tc-index')) === n);
      });
      selEl.textContent = '已选 #' + n;
      if (scroll) {
        var el = items[n - 1];
        el.classList.add('tc-flash');
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () { el.classList.remove('tc-flash'); }, 1200);
      }
    }

    function step(d) {
      var n = selected + d;
      if (n < 1) n = items.length;
      if (n > items.length) n = 1;
      select(n, true);
    }

    // 点击正文里的任意一处改动即选中
    document.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== document.body) {
        if (t.classList && (t.classList.contains(INS) || t.classList.contains(DEL))) {
          select(Number(t.getAttribute('data-tc-index')), false);
          break;
        }
        t = t.parentNode;
      }
    });

    bar.querySelector('[data-act="prev"]').onclick = function () { step(-1); };
    bar.querySelector('[data-act="next"]').onclick = function () { step(1); };
    bar.querySelector('[data-act="close"]').onclick = function () { bar.remove(); };

    bar.querySelector('[data-act="copy"]').onclick = function () {
      if (!selected) { selEl.textContent = '先点选一处'; return; }
      var ref = fileRef() + ' #' + selected;
      var done = function () {
        selEl.textContent = '已复制：' + ref;
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ref).then(done, function () { window.prompt('复制引用：', ref); });
      } else {
        window.prompt('复制引用：', ref);
      }
    };

    var isolated = false;
    bar.querySelector('[data-act="isolate"]').onclick = function (e) {
      isolated = !isolated;
      e.target.textContent = isolated ? '显示全文' : '只看改动';
      var keep = ['book-header', 'chapter-head', 'chapter-rule', 'book-footer'];
      Array.prototype.forEach.call(document.querySelectorAll('.page > *'), function (node) {
        if (keep.some(function (c) { return node.classList.contains(c); })) return;
        var has = node.querySelector('.' + INS + ', .' + DEL) ||
                  node.classList.contains(INS) || node.classList.contains(DEL);
        node.style.display = (!isolated || has) ? '' : 'none';
      });
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
```

## 附录 C：`tools/review.py`（完整）

```python
#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""审阅笔记中的修订标记（AI 改动）。

标记约定：
  · 行内新增：<ins class="tc-ins">新内容</ins>
  · 行内删除：<del class="tc-del">旧内容</del>
  · 块级新增：<!--TC-INS--> <div class="box tc-ins">…</div> <!--/TC-INS-->
  · 块级删除：<!--TC-DEL--> <div class="box tc-del">…</div> <!--/TC-DEL-->

用法：
  python3 tools/review.py list   [文件...]
  python3 tools/review.py status [文件...]
  python3 tools/review.py accept [--only 2 | --only 2,5] [文件...]
  python3 tools/review.py reject [--only 2 | --only 2,5] [文件...]
不给文件时处理 index.html、template.html 及 chapters/*.html。
编号按文件各自从 1 开始；--only 只对给出的文件生效。改完请 git commit。
"""
import os
import re
import sys
import glob
import html as html_mod

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# 一处改动 = 一个匹配；块级捕获“内容”，行内捕获“整个元素”。
MARKER = re.compile(
    r'(?:[ \t]*<!--\s*TC-INS\s*-->[ \t]*\n?)(?P<bins>.*?)(?:[ \t]*<!--\s*/TC-INS\s*-->[ \t]*\n?)'
    r'|(?:[ \t]*<!--\s*TC-DEL\s*-->[ \t]*\n?)(?P<bdel>.*?)(?:[ \t]*<!--\s*/TC-DEL\s*-->[ \t]*\n?)'
    r'|(?P<ins><ins class="tc-ins"[^>]*>.*?</ins>)'
    r'|(?P<del><del class="tc-del"[^>]*>.*?</del>)',
    re.S)
TAG = re.compile(r'<[^>]+>')


def kind_of(m):
    for k in ('bins', 'bdel', 'ins', 'del'):
        if m.group(k) is not None:
            return k
    return None


def remove_class(html, cls):
    def repl(m):
        classes = [c for c in m.group(1).split() if c != cls]
        return 'class="%s"' % ' '.join(classes) if classes else ''
    html = re.sub(r'class="([^"]*)"', repl, html)
    return html.replace(' >', '>').replace(' >', '>')


def transform(text, action):
    n = [0]

    def repl(m):
        n[0] += 1
        k = kind_of(m)
        if action == 'accept':
            if k == 'bins':
                return remove_class(m.group('bins'), 'tc-ins')
            if k == 'bdel':
                return ''
            if k == 'ins':
                return re.sub(r'<ins class="tc-ins"[^>]*>(.*?)</ins>', r'\1', m.group(0), flags=re.S)
            return ''
        else:  # reject
            if k == 'bins':
                return ''
            if k == 'bdel':
                return remove_class(m.group('bdel'), 'tc-del')
            if k == 'del':
                return re.sub(r'<del class="tc-del"[^>]*>(.*?)</del>', r'\1', m.group(0), flags=re.S)
            return ''
    return MARKER.sub(repl, text), n[0]


def transform_only(text, action, only):
    n = [0]

    def repl(m):
        n[0] += 1
        if n[0] not in only:
            return m.group(0)
        one, _ = transform(m.group(0), action)
        return one
    return MARKER.sub(repl, text)


def preview(inner):
    text = TAG.sub('', inner)
    text = html_mod.unescape(text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text[:60] + ('…' if len(text) > 60 else '')


def targets(argv):
    if argv:
        return argv
    files = glob.glob(os.path.join(ROOT, 'index.html'))
    files += glob.glob(os.path.join(ROOT, 'template.html'))
    files += sorted(glob.glob(os.path.join(ROOT, 'chapters', '*.html')))
    return files


def do_list(files):
    grand = 0
    for path in files:
        if not os.path.isfile(path):
            continue
        with open(path, 'r', encoding='utf-8') as f:
            text = f.read()
        matches = list(MARKER.finditer(text))
        if not matches:
            continue
        rel = os.path.relpath(path, ROOT)
        print('\n%s' % rel)
        for i, m in enumerate(matches, 1):
            k = kind_of(m)
            label = {'bins': '新增整段', 'bdel': '删除整段',
                     'ins': '行内新增', 'del': '行内删除'}[k]
            print('  [%d] %s：%s' % (i, label, preview(m.group(k))))
            grand += 1
    print('\n共 %d 处改动。' % grand)
    return 0


def main():
    argv = sys.argv[1:]
    if not argv or argv[0] not in ('list', 'status', 'accept', 'reject'):
        print(__doc__)
        return 1
    action = argv[0]
    argv = argv[1:]

    only = None
    rest = []
    i = 0
    while i < len(argv):
        if argv[i] == '--only':
            i += 1
            if i >= len(argv):
                print('--only 需要一个参数，如 --only 2,5')
                return 1
            only = set(int(x) for x in argv[i].split(',') if x.strip())
        else:
            rest.append(argv[i])
        i += 1

    files = targets(rest)
    if action == 'list':
        return do_list(files)

    total = 0
    for path in files:
        if not os.path.isfile(path):
            print('跳过（不存在）：%s' % path)
            continue
        with open(path, 'r', encoding='utf-8') as f:
            text = f.read()
        nmarks = len(MARKER.findall(text))
        rel = os.path.relpath(path, ROOT)
        if action == 'status':
            print('%-50s %d 处改动' % (rel, nmarks))
            total += nmarks
            continue
        if nmarks == 0:
            continue
        if only is None:
            new, n = transform(text, action)
        else:
            new = transform_only(text, action, only)
            n = len(only)
        if new != text:
            with open(path, 'w', encoding='utf-8') as f:
                f.write(new)
        print('%-50s %s（处理 %d 处）' % (rel, action, n))
        total += n
    print('完成，共处理 %d 处。' % total)
    return 0


if __name__ == '__main__':
    sys.exit(main())
```

---

## 附录 D：`assets/js/numbering.js`（完整）

```javascript
/* 按章给独立公式自动编号：读取页面上的 .chapter-num 作为章号，
   给每个 div.formula 追加 (章.序)，并支持 .eqref 交叉引用。
   约定：
     <div class="formula" data-eq="energy"> \[ ... \] </div>   -> (3.1)
     <span class="eqref" data-eq="energy"></span>               -> (3.1)，可点击跳转
     <div class="formula" data-noeq> ... </div>                 -> 不编号
   MathJax 渲染完成后再执行，避免被它的 DOM 替换打断。 */
(function () {
  var EQ = {};

  function chapterNumber() {
    var el = document.querySelector('.chapter-num');
    var raw = el ? (el.textContent || '') : (document.body.getAttribute('data-chapter') || '');
    var m = raw.match(/\d+/);
    return m ? String(parseInt(m[0], 10)) : '0';
  }

  function run() {
    var ch = chapterNumber();
    var list = document.querySelectorAll('div.formula');
    var n = 0;

    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.hasAttribute('data-noeq') || el.classList.contains('no-number')) continue;
      if (el.querySelector(':scope > .eq-num')) continue; /* 已编号，避免重复 */

      n++;
      var label = ch + '.' + n;
      var tag = document.createElement('span');
      tag.className = 'eq-num';
      tag.textContent = '(' + label + ')';
      el.appendChild(tag);

      var id = 'eq-' + label.replace(/\./g, '-');
      el.id = el.id || id;
      var key = el.getAttribute('data-eq');
      if (key) { EQ[key] = label; el.id = 'eq-' + key; }
    }

    var refs = document.querySelectorAll('.eqref');
    for (var j = 0; j < refs.length; j++) {
      var r = refs[j];
      var k = r.getAttribute('data-eq');
      if (!k || !EQ[k]) continue;
      r.textContent = '(' + EQ[k] + ')';
      r.setAttribute('href', '#eq-' + k);
      r.classList.add('eqref-linked');
    }

    window.EQ_NUMBERS = EQ;
    document.documentElement.setAttribute('data-eq-ready', '1');
  }

  function boot() {
    if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      window.MathJax.startup.promise.then(run, run);
    } else {
      run();
    }
  }

  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
})();
```
