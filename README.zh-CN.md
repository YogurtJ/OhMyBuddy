<div align="center">

<img src="public/brand/logo-192.png" alt="OhMyBuddy logo" width="96" height="96">

# OhMyBuddy

**把 AI 伙伴和编程工作台装在自己的电脑上。**

伙伴记得你的约定，工作台让你看清每一步改动。<br>
在浏览器、手机或微信里接着聊。开源、自托管，基于 [Pi Coding Agent](https://pi.dev)。

[![Latest release](https://img.shields.io/github/v/release/YogurtJ/OhMyBuddy?style=flat-square&label=release)](https://github.com/YogurtJ/OhMyBuddy/releases/latest)
[![License: ISC](https://img.shields.io/badge/license-ISC-blue?style=flat-square)](LICENSE)
[![Node.js 22](https://img.shields.io/badge/node-22.x-339933?style=flat-square&logo=node.js&logoColor=white)](docs/INSTALL_RECOVERY.md)
[![Platforms](https://img.shields.io/badge/platform-Linux%20%7C%20macOS%20%7C%20Windows-555?style=flat-square)](#支持平台)
[![Powered by Pi](https://img.shields.io/badge/powered%20by-Pi%20coding%20agent-7c3aed?style=flat-square)](https://pi.dev)

[English](README.md) · **简体中文**

[下载](https://github.com/YogurtJ/OhMyBuddy/releases/latest) · [快速开始](#快速开始) · [用户指南](docs/USER_GUIDE.md) · [变更记录](CHANGELOG.md) · [反馈问题](https://github.com/YogurtJ/OhMyBuddy/issues/new/choose) · [讨论区](https://github.com/YogurtJ/OhMyBuddy/discussions)

<img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/hero-zh.webp" alt="工作台中，左侧按项目整理线程，中间展示预算提醒的边界测试，右侧对照修改前后的判断条件" width="100%">

<sub>工作台里的预算提醒示例。截图和动图录自 OhMyBuddy 实际界面，对话、项目、模型配置和执行结果均为演示数据。动图加快了播放节奏，并标出了鼠标点击。</sub>

</div>

## OhMyBuddy 是什么？

OhMyBuddy 是运行在你自己电脑上的个人 AI 助理。打开浏览器，你可以在两个入口之间切换。

- 用**伙伴**处理日常安排。上次说过“爸妈出门尽量走平路”，这次安排周末出游时，伙伴可以用这条偏好帮你挑地点。点开回复下的回执，就能查到它记下了什么、原话出自哪次聊天。
- 在**工作台**里直接打开项目文件夹。把“花到预算的 80% 却没提醒”交给 Agent，你可以看计划、查工具调用，在侧聊里追问边界条件，最后逐个文件核对改动。

聊天记录、记忆和凭据保存在运行 OhMyBuddy 的机器上。你可以选择模型和服务商。使用远程模型时，相关消息、文件内容和工具结果会随请求发给所选服务商。

> 原名 **Pivane**。旧安装的数据与设置继续兼容，详见[改名与升级说明](docs/development/NAMING.md)。

## 快速开始

从 [Releases](https://github.com/YogurtJ/OhMyBuddy/releases/latest) 下载与你的系统和处理器匹配的[完整安装包](docs/FULL_INSTALLERS.md)，按发布说明核对文件。完整包自带 Node.js、Pi 和依赖，无需先运行 npm。

| 系统 | 安装方式 |
|---|---|
| Windows x64 | 双击 `.exe`，用当前用户安装 |
| macOS（Apple Silicon） | 打开 `.dmg`，将 OhMyBuddy 拖入“应用程序”后启动 |
| Linux x64（glibc） | 解压完整包，在解压目录下以普通用户运行 `./Install.sh`，需支持用户级 systemd |

打开 <http://127.0.0.1:11408>，在 **设置 → 服务商与模型** 连接自己的模型。进入 **伙伴** 创建第一个伙伴，或在 **工作台** 打开项目文件夹。需要从手机访问时，先按[网络与访问](docs/ACCESS_CONTROL.md)配置访问令牌和网络。

<details>
<summary>从源码安装</summary>

准备 **Node.js 22.x（至少 22.19.0）**、npm、Bash 和 [ripgrep](https://github.com/BurntSushi/ripgrep)。按[安装指南](docs/INSTALL_RECOVERY.md)（另有 [macOS](docs/MACOS.md) 和 [Windows](docs/WINDOWS.md) 步骤）校验并解压发行版源码包，在解压后的应用目录中运行以下命令。

```bash
node scripts/install.cjs
npm start
```

以上命令在前台启动服务。长期使用时，请先将数据放在应用目录之外，再按[后台服务指南](docs/BACKGROUND_SERVICE.md)安装登录时自动启动的服务。

</details>

<details>
<summary>让编程 Agent 帮你安装</summary>

可以把下面这段话发给目标电脑上的编程 Agent。

```text
请在这台电脑上安装 OhMyBuddy：https://github.com/YogurtJ/OhMyBuddy
按仓库里的 docs/AGENT_GUIDE.md 和本平台的安装指南操作：使用最新 Release，
校验压缩包哈希，安装为后台服务，最后告诉我访问地址、版本和数据路径。
不要打印或复制我的任何 API Key。
```

</details>

> **已经在用 Pi CLI？** OhMyBuddy 默认使用同一个 Pi 身份，你的模型、登录、设置和会话都能直接使用。请不要同时从 CLI 和网页写入同一个会话。详见[已有 Pi 接入](docs/PI_CLI.md)。

## 功能

[伙伴](#伙伴记住了什么) · [工作台](#在工作台排查遗漏的预算提醒) · [多 Agent 与自动化](#多-agent-与自动化) · [微信](#微信) · [媒体模型](#多媒体实验室与语音) · [手机界面](#日常使用)

### 伙伴记住了什么？

点回复下方的“查看这件事”，就能核对给相机充电的待办和原话。再点“查看全部事项”，切到“约定与资料”，就能找到以前在“城市漫步”里提到的出行偏好。

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/buddy-zh.gif" alt="输入相机充电和三脚架的备忘，等小芽回复后点开回执，核对原话和另一个话题里的出行偏好" width="100%"></p>

- 给伙伴起名字、定性格和工作目录。头像可以选预设、组合轮廓配色和表情，也可以上传图片。可选的两三分钟“互相认识”会问清怎么称呼你、主要帮你做什么、该怎么做事，也可以跳过。
- 每个伙伴有一个一直聊下去的主聊天和最多 100 个话题。话题可以分组、搜索和批量移动，删除后先进入可恢复的回收站。主聊天和所有话题共用这个伙伴的记事本“我记着的事”、记忆和技能，各自保留聊天记录。
- 聊天变长后，伙伴会省略较早的工具输出，在空闲时整理摘要。你可以回看早期对话，也可以让伙伴查找原话。
- 每轮对话显示一条回复和一行可展开的过程摘要。记忆、记事本、技能、设置和定时任务有变化时，可以点开回执查看。
- 各个伙伴的记忆相互独立。创建新伙伴时，可以从其他伙伴的“关于你”里勾选要复制的内容。
- 可以选择“放手”“稳妥”或“每次都问”，决定伙伴何时向你确认。主动联系和后台学习也有各自的开关和额度。详见[伙伴模式](docs/BOT_MODE.md)。

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/buddy-organize-zh.webp" alt="小芽的伙伴设置，预览头像状态，选择预设、自己搭配或上传图片" width="100%"></p>

### 在工作台排查遗漏的预算提醒

预算是 1,500 元，花到 1,200 元怎么没有提醒？这段演示里，Agent 把“大于 80%”改为“大于或等于 80%”。点开“本轮文件”，就能核对这行判断和新增的测试。

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/workspace-zh.gif" alt="输入预算提醒问题，展开任务计划和执行概览，查看三个子 Agent 依次完成任务，在侧聊追问并查看源码和测试差异" width="100%"></p>

- 线程按项目组织，直接在服务器上的文件夹里工作。
- 回复会流式显示思考过程、工具调用和本轮修改的文件。默认的简洁视图会把每个已完成的轮次收成一行“用时 · 工具调用”摘要。
- 可以粘贴或拖放图片和文件作为附件，用 `@` 引用项目文件，也可以把选中的文字引用到下一条消息里。上传 DOCX、XLSX、PPTX 和 PDF 会保留原件，Agent 按需读取选定范围。
- 任务运行时，可以发送引导或排队一条后续消息，也可以停止、重试或压缩上下文。
- 通过执行概览查看当前阶段、计划步骤、活动工具、子 Agent、队列、审批和任务结果。
- `!命令` 在服务器上执行 Shell 命令；`!!命令` 的输出不会进入模型上下文。
- 模型选择器支持搜索、跨设备同步的常用模型、按模型调整的思考等级，并显示上下文用量；进度卡会显示 Agent 正在执行的计划。
- 在任意项目里可以“以身份新建…”线程，选一个伙伴，把它的性格、记忆和技能带进项目工作。

### 会话与历史

- 会话使用 Pi 原生的 JSONL 文件，因此与 Pi CLI 保持兼容，不会另外复制到单独的聊天数据库。
- 可以全文搜索所有线程、给消息加书签、查看会话树、分叉对话，或编辑消息后重试。
- 可以导入 Pi 会话，也可以导出为 HTML 或 JSONL。
- 项目和线程可以归档，线程可以移动到其他项目。新线程会自动生成标题。

### 多 Agent 与自动化

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/agents-zh.webp" alt="子 Agent 面板列出复现、审查和测试进度，右侧侧聊解释刚好用完预算时的提醒规则" width="100%"></p>

- 内置 [pi-subagents](https://pi.dev/packages/pi-subagents) 子 Agent。实时面板显示每次运行的状态和所用模型，可以引导、停止或继续运行，并统计 token 用量和费用。
- Agent 可以新开任务线程，也可以给同一项目里的其他线程发消息。
- 可以在[侧聊](docs/SIDE_CHAT.md)里追问，不打断主任务。使用工具时可以读取文件，修改文件或执行命令需要你为当次回复授权。
- 定时任务支持 cron 和单次执行，可以设置时区，预览接下来的运行时间，设置预算并查看运行记录。
- 定时任务页面还提供日程、状态和结果筛选、最近运行定位以及每周计划。

### 记忆与学习

- 伙伴和助手身份都有自己的人设、关于你的偏好记录和长期记忆，由 [pi-hermes-memory](https://pi.dev/packages/pi-hermes-memory?name=memory) 提供支持。概览、设定、记忆、技能、学习分别展示待处理变化、内容和预算。
- 可以开启后台学习，在每日预算内从你的纠正和偏好中学习。

### 微信

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/wechat-flow-zh.webp" alt="真实微信界面截图，演示数据为合成" width="100%"></p>

- 按需安装可选的微信连接组件，扫码登录，只允许指定用户。连接的是微信 ClawBot（iLink）机器人身份，不会接管你个人微信号的聊天。
- 可以在微信里和伙伴聊天，也可以把私聊绑定到工作台线程。支持发送文字和图片，最终回复、交付文件和定时通知都会发回微信。
- 斜杠指令可以切换伙伴（`/bot`、`/伙伴` 或 `/切换`）和话题（`/topic`）、修改模型与思考等级、查看状态、停止或确认任务；浏览器中可以查看连接状态与投递回执。详见[消息渠道](docs/MESSAGE_CHANNELS.md)。

### 文件与渲染

- 可以浏览和搜索项目文件，查看每轮的修改差异，并与当前文件对照。
- 支持预览 Markdown、代码、图片、PDF、CSV/TSV、SVG、音频，以及在隔离环境中显示的 HTML。全屏阅读保留位置，图片支持拖动和缩放，PDF 保留页码与缩放。
- 可以在“我的上传”里搜索、预览、收藏和复用原件，也可以跨项目加入新的草稿。
- Agent 可以把完成的文件发布为不可更改的快照，你可以在聊天里直接打开和下载。
- Markdown 支持代码高亮、LaTeX 公式（KaTeX）和 Mermaid 图表。

### 扩展与 MCP

- 可以在全局或单个项目范围内管理 Pi 的 Packages、Skills、扩展、提示词模板和主题。
- MCP 使用 Pi 的原生支持，包括 Codemode 和工具搜索。MCP 服务器和 OAuth 登录都在浏览器里管理。
- 发现页可按类型和安装状态筛选，卡片内展开前提与示例。扩展助手先核对来源，你要求后才会安装；已安装的扩展包和技能显示版本，并可手动检查更新。
- 可以对照当前会话核验技能和 MCP 资源，再按受信项目明确分配能力范围。
- 可以编辑系统提示词，并查看任一线程实际收到的完整提示词。

### 多媒体实验室与语音

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/model-center-zh.webp" alt="设置中的“服务商与模型”页面，媒体模型分为图像、视频和语音三栏" width="100%"></p>

- 在“设置 → 服务商与模型”里统一管理聊天模型、媒体模型和按用途模型。
- 聊天模型可以按服务商要求使用 API Key 或 OAuth 登录，也可以接入自己的 OpenAI 兼容服务。
- 可以接入图像、视频、语音合成和语音转写服务，在模型所在位置测试连接、编辑参数，并查看每类媒体的执行规则。
- Agent 会在聊天或实验室里根据自然语言描述起草可编辑的参数。图像和语音可以按设置自动执行，视频默认需要确认。
- 生成历史可以预览、复用和下载以前的结果。
- 可以用语音在输入框里输入消息，校对转写，点耳机和当前 Agent 通话，也可以让回复或选中的文字朗读出来。

<details>
<summary>查看以前在 OhMyBuddy 里生成的面包店海报、产品照和图标</summary>

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/media-zh.webp" alt="早期图像生成案例，同一家面包店的海报、产品照、参考图编辑和图标" width="100%"></p>

</details>

### 日常使用

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/phones-zh.webp" alt="手机上的伙伴话题列表、聊天中的记事本回执和深色工作台执行概览" width="100%"></p>

- 布局会适应电脑、平板和手机屏幕，OhMyBuddy 也可以添加到手机主屏幕。
- 提供页面通知和提示音，并可选开启 Web Push 后台提醒。
- 用量统计按日期、服务商、模型、项目和会话汇总 token 和估算费用。
- 提供浅色和深色主题，可以调整字号，界面可选英文或简体中文。
- 在“设置 → 版本与更新”查看可用版本，按安装方式选择[更新流程](docs/UPDATES.md)。

## 支持平台

OhMyBuddy 可以**直接在 Linux、macOS 和 Windows 上运行**，不需要 WSL 或 Docker。它足够轻量，可以部署在树莓派上，并且可以用任何现代浏览器访问。

OhMyBuddy 默认只监听本机。如果要从手机或其他电脑访问，请先开启访问 Token，然后通过局域网、Tailscale 等 VPN，或 HTTPS 反向代理连接。详见[网络与访问](docs/ACCESS_CONTROL.md)。

## 工作原理

```mermaid
flowchart LR
    B["浏览器<br/>电脑 · 平板 · 手机"] <-->|HTTP + WebSocket| S["OhMyBuddy 服务<br/>Node.js"]
    C["微信<br/>可选"] <--> S
    S <-->|RPC| W["Pi Agent worker<br/>每个打开的线程一个"]
    W --> D[("Pi 会话与配置<br/>原生 JSONL")]
    W --> P["你的项目文件夹"]
    W --> L["模型服务商"]
    S --> M["你的媒体服务"]
```

- Node.js 服务（Express 和 WebSocket）提供纯 JavaScript 前端，不需要构建步骤。
- 每个持久线程（包括伙伴的每个聊天和话题）只由一个 Pi worker 进程提供服务，打开它的所有浏览器都连接到同一个 worker。
- Pi 的 SessionManager 和 JSONL 文件是每段对话唯一的记录。用量统计保存在单独的账本里，不保存消息内容。
- 每个 OhMyBuddy 版本都内置一个经过测试的 Pi 版本，Pi 随 OhMyBuddy 一起升级。

## 安全模型

- OhMyBuddy 面向**个人、单用户**的实例。拿到访问 Token 的人共用同一个实例，没有单独的用户账户。
- 项目根目录限制了可以浏览的文件夹，但它**不是沙箱**。伙伴、Agent、Shell、Packages 和扩展都以服务器用户的权限运行；伙伴的做事方式只决定什么时候先问你，也不是操作系统沙箱。请只安装你信任的扩展。
- 只有允许列表里的微信用户能进入绑定的聊天，他们可以使用该聊天已有的工具，请只添加你信任的人。
- 媒体按你设置的各类型对话自动执行偏好和确认策略运行。失败或结果不确定的提交不会自动重放。

## 常见问题

**伙伴和工作台有什么区别？** 伙伴是一段持续的私人对话，隐藏项目、模型和上下文这些控制；工作台是面向项目文件夹的完整 Agent 工作台。两者用同一个 Pi 运行时，也可以“以身份新建”一个工作台线程，把伙伴的记忆带进去。

**它只是 Pi 的网页界面吗？** 最早是，那时叫 Pivane。现在它仍然直接使用 Pi 的运行时和会话文件，但伙伴、看得见的记忆、微信、定时任务和媒体实验室，让它成了日常不用打开终端也能用的私人 Agent。

**换个话题，伙伴还记得之前的约定吗？** 同一个伙伴的所有话题共用一本记事本。打开“我记着的事”就能搜索约定，点“出处”可查看原话。删除话题会保留已经记下的事项和引文，若想移除，请到记事本里单独删除。

**它能替代 Pi CLI 吗？** 不能，它是 Pi CLI 的搭档。两者共用同一个 Pi 身份，你可以根据场景选择使用哪一个。

**需要 GPU 吗？** 不需要。模型运行在你的服务商那里，或运行在你自己配置的服务上。

**怎么升级？** **设置 → 版本与更新**会提示新版本；配置了签名分发源的完整平台包可在这里确认更新，由独立启动器备份并切换。源码和旧安装继续提供独立 Agent 提示词。安装方式与备份边界见[版本与更新](docs/UPDATES.md)和[安装与恢复](docs/INSTALL_RECOVERY.md)。

**支持哪些语言？** 界面支持英文和简体中文。对话可以使用你的模型支持的任何语言。

## 给 AI Agent

如果你是帮用户安装、配置、升级或排查 OhMyBuddy 的 AI Agent，请从[用户 Agent 操作指南](docs/AGENT_GUIDE.md)开始；只有被要求修改源码时才阅读 [AGENTS.md](AGENTS.md)。

- **是什么**：自托管的私人 AI Agent（带记忆的“伙伴”），加上编程 Agent 工作台（“工作台”），原名 Pivane，ISC 许可证。
- **代码中的名称**：接口、数据目录和微信指令把伙伴称为 `bot`（`/api/pi/bots`、`/bot`）；工作台标签是 `chat`。
- **安装环境**随完整包提供。源码安装需要 Node.js 22.x（至少 22.19.0）、npm、Bash 和 ripgrep。
- **默认地址**：`http://127.0.0.1:11408`。默认只监听本机；允许其他设备访问前先开启访问 Token。
- **引擎**：固定版本的 [Pi Coding Agent](https://pi.dev) 运行时；对话是 Pi 原生 JSONL 会话，与 Pi CLI 兼容。
- **接口**：[REST 与 WebSocket API](docs/API.md)、[后台服务](docs/BACKGROUND_SERVICE.md)、[与 Pi CLI 共存](docs/PI_CLI.md)。

## 文档

| 主题 | 入口 |
|---|---|
| 安装、升级与恢复 | [安装与恢复](docs/INSTALL_RECOVERY.md) · [macOS](docs/MACOS.md) · [Windows](docs/WINDOWS.md) · [后台服务](docs/BACKGROUND_SERVICE.md) |
| 日常使用 | [用户指南](docs/USER_GUIDE.md) |
| 伙伴 | [伙伴模式](docs/BOT_MODE.md) · [微信与消息渠道](docs/MESSAGE_CHANNELS.md) |
| 全部功能详解 | [文档目录](docs/README.md) |
| REST 和 WebSocket API | [API 参考](docs/API.md) |
| 让自己的 Agent 帮忙 | [用户 Agent 操作指南](docs/AGENT_GUIDE.md) |
| 版本变化与后续计划 | [变更记录](CHANGELOG.md) · [Releases](https://github.com/YogurtJ/OhMyBuddy/releases) · [路线图](docs/ROADMAP.md) |

## 参与贡献

欢迎各种反馈，可以先看看[欢迎帖](https://github.com/YogurtJ/OhMyBuddy/discussions/4)。

- **Bug 和功能建议**：[新建 issue](https://github.com/YogurtJ/OhMyBuddy/issues/new/choose)。报告 Bug 时请写明 OhMyBuddy 版本和最短的复现步骤。
- **使用问题、交流和分享**：到 [Discussions](https://github.com/YogurtJ/OhMyBuddy/discussions) 发帖，或直接在欢迎帖下留言。不确定发哪里也没关系，随便发，我都会看到。
- **PR**：非常欢迎，可以从带 [`good first issue`](https://github.com/YogurtJ/OhMyBuddy/labels/good%20first%20issue) 标签的任务开始。

日志和截图请先去除凭据和私人内容。

先阅读[贡献指南](CONTRIBUTING.md)和[开发文档](docs/development/README.md)，再运行 `node scripts/install.cjs` 搭建开发环境。按[验证矩阵](docs/development/WORKFLOW.md#验证矩阵)选择覆盖本次改动的定向测试与检查；纯文档改动只核对事实并运行 `npm run check:docs`。编程 Agent 还应阅读 [AGENTS.md](AGENTS.md)。

如果 OhMyBuddy 对你有用，点个 Star 能帮更多人找到它。

## 许可证

OhMyBuddy 使用 [ISC 许可证](LICENSE)。Pi、Font Awesome、KaTeX、Mermaid 等内置组件保留各自的许可证，详见[第三方声明](THIRD_PARTY_NOTICES.md)。
