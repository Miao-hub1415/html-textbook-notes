# html-textbook-notes · 安装与自检

零依赖：纯 HTML + 一份共享 CSS；脚本只用浏览器原生 API，Python 只用标准库。

## 装到哪里

| 宿主 | 目录 |
|---|---|
| DSH | `~/.dsh/skills/html-textbook-notes/` |
| Claude Code | `~/.claude/skills/html-textbook-notes/`，或项目内 `.claude/skills/html-textbook-notes/` |
| 其他支持 SKILL.md 的宿主 | 各自的 skills 目录 |
| 不支持 skill 的宿主 | 把 `SKILL.md` 作为项目 `AGENTS.md` 的补充文档，让 agent 动笔前先读 |

目录名与 frontmatter 的 `name: html-textbook-notes` 保持一致；`description` 决定 agent 何时自动启用它。

## 包内文件

```
html-textbook-notes/
├── SKILL.md                技能正文（附录 A–D 为完整源码：CSS / review.js / review.py / numbering.js）
├── INSTALL.md              本文件
├── assets/js/review.js     修订标记审阅条
├── assets/js/numbering.js  公式按章自动编号
├── assets/js/comments.js   段落批注 UI（气泡 + 卡片输入 + 待发队列 + 离线重发）
├── templates/chapter.html  通用章节骨架（改标题即可用）
└── tools/
    ├── review.py           修订标记 list/status/accept/reject
    ├── pids.py             段落编号 check / assign
    └── commentd.py         本机 127.0.0.1 批注收件箱
```

## 装完自检（约 5 分钟）

1. 新建一个空目录当笔记项目，放最小件：`index.html`、`assets/css/textbook.css`（SKILL.md 附录 A）、`assets/js/review.js`、`tools/review.py`，章节用 `templates/chapter.html` 起头。
2. 双击 `index.html`：目录、样式、章间导航正常。
3. 公式编号：把 `assets/js/numbering.js` 放进项目，在章节 `</body>` 前加
   `<script src="../assets/js/numbering.js"></script>`，打开有 `div.formula` 的页面，公式右侧应出现 `(章.序)`。
4. 批注：把 `assets/js/comments.js` 与 `tools/commentd.py` 放进项目，加
   `<script src="../assets/js/comments.js"></script>`，运行
   `python3 tools/commentd.py --port 8767 --idle 5`，刷新页面，右下角出现 dock；点任意段落应弹出卡片。
5. 工具自检：`python3 tools/pids.py check chapters/*.html` 应输出每文件编号统计（首次会提示"无 data-pid，需要先 assign"）。

## 与智能体接线的三种方式

- **DSH**：`bash` 以 `run_in_background` 起 `commentd.py`，进程退出即作业完成，空闲会话被唤醒。
- **任意 CLI**：收到批注后执行 `claude -p` / `codex exec` / `opencode run`，把批注文件内容作为提示词。
- **无工具**：页面「复制批注」生成 Markdown，人工粘贴。

核心心法：把「收到批注」定义成「进程退出」——退出是宿主本来就会报告的事件，不需要任何专用 API。
