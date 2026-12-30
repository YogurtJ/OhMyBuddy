<div align="center">

<img src="public/brand/logo-192.png" alt="OhMyBuddy logo" width="96" height="96">

# OhMyBuddy

**A personal AI companion and a coding workspace, hosted on your own computer.**

Keep track of plans with a Buddy. Follow a coding task from the first tool call to the final diff.<br>
Use your browser, phone or WeChat. Open source and built on [Pi Coding Agent](https://pi.dev).

[![Latest release](https://img.shields.io/github/v/release/YogurtJ/OhMyBuddy?style=flat-square&label=release)](https://github.com/YogurtJ/OhMyBuddy/releases/latest)
[![License: ISC](https://img.shields.io/badge/license-ISC-blue?style=flat-square)](LICENSE)
[![Node.js 22](https://img.shields.io/badge/node-22.x-339933?style=flat-square&logo=node.js&logoColor=white)](docs/en/INSTALL.md)
[![Platforms](https://img.shields.io/badge/platform-Linux%20%7C%20macOS%20%7C%20Windows-555?style=flat-square)](#platforms)
[![Powered by Pi](https://img.shields.io/badge/powered%20by-Pi%20coding%20agent-7c3aed?style=flat-square)](https://pi.dev)

**English** · [简体中文](README.zh-CN.md)

[Download](https://github.com/YogurtJ/OhMyBuddy/releases/latest) · [Quick start](#quick-start) · [User guide](docs/en/USER_GUIDE.md) · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/YogurtJ/OhMyBuddy/issues/new/choose) · [Discussions](https://github.com/YogurtJ/OhMyBuddy/discussions)

<img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/hero-en.webp" alt="Workspace shows project threads, a table of budget alert cases and the corrected comparison in the file panel" width="100%">

<sub>A budget alert in Workspace. Captured in OhMyBuddy with sample conversations, projects, model settings and execution results. The GIFs speed up the action and highlight mouse clicks.</sub>

</div>

## What is OhMyBuddy?

OhMyBuddy is a personal AI assistant that runs on your computer. Open it in a browser and switch between two views.

- **Buddy** keeps track of everyday plans. Mention that your parents prefer flat paths, and your Buddy can use that detail when you ask where to take them this weekend. Open the receipt under a reply to check what it saved and see your original words.
- Open a project folder in **Workspace**. Ask why you missed a budget warning at 80%. Follow the plan and tool calls, ask about an edge case in a side chat, then review each changed file.

OhMyBuddy stores chat history, memory and credentials on the host machine. You choose the models and providers. When you use a remote model, the request sends relevant messages, file contents and tool results to that provider.

> Formerly **Pivane**. Existing installations keep their data and settings. See the [rename notes](docs/development/NAMING.md).

## Quick start

Download the full installer for your system and processor from [Releases](https://github.com/YogurtJ/OhMyBuddy/releases/latest). Verify the file against the release notes. [Full installers](docs/FULL_INSTALLERS.md) include Node.js, Pi and the application dependencies. You can skip npm.

| System | Installation |
|---|---|
| Windows x64 | Double-click the `.exe` and install for your user account. |
| macOS on Apple Silicon | Open the `.dmg`, drag OhMyBuddy into Applications and launch it. |
| Linux x64 with glibc | Extract the full bundle and run `./Install.sh` as a regular user in the extracted folder. A systemd user service is required. |

Open <http://127.0.0.1:11408> and connect a model under **Settings → Providers and models**. Create your first **Buddy** or open a project folder in **Workspace**. For phone access, set up an access token and follow [Network & access](docs/en/USER_GUIDE.md#network--access).

<details>
<summary>Install from source</summary>

Install **Node.js 22.x (at least 22.19.0)**, npm, Bash and [ripgrep](https://github.com/BurntSushi/ripgrep). Follow the [installation guide](docs/en/INSTALL.md) to verify and unpack the release source archive. Run these commands in the extracted application folder.

```bash
node scripts/install.cjs
npm start
```

This starts the server in the foreground. For everyday use, keep your data outside the application directory and [install the background service](docs/BACKGROUND_SERVICE.md) to start it at login.

</details>

<details>
<summary>Ask a coding agent to install OhMyBuddy</summary>

Give this prompt to a coding agent on the target computer.

```text
Install OhMyBuddy from https://github.com/YogurtJ/OhMyBuddy on this computer.
Follow docs/AGENT_GUIDE.md and the installation guide for this platform:
use the latest release, verify its checksum, install it as a background service,
and tell me the URL, version and data paths. Never print or copy my API keys.
```

</details>

> **Already using Pi CLI?** OhMyBuddy uses the same Pi identity by default, so your models, logins, settings and sessions are available right away. Avoid writing to the same session from the CLI and the browser at the same time. See [existing Pi users](docs/en/INSTALL.md#existing-pi-cli-users).

## Features

[Buddy](#what-did-your-buddy-save) · [Workspace](#how-does-workspace-help-fix-a-missed-alert) · [Automation](#multi-agent-and-automation) · [WeChat](#wechat) · [Media models](#media-lab-and-voice) · [Mobile](#everyday-use)

### What did your Buddy save?

Open **View this note** under the reply to check the camera reminder. Choose **View all notes**, then **Reference** to see the walking preference saved in an earlier conversation about city walks.

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/buddy-en.gif" alt="Type a camera and tripod reminder, open Sprout’s receipt and check the original messages behind the reminder and a walking preference" width="100%"></p>

- Give a Buddy a name, a personality and a working folder. Choose an avatar preset, combine its shape, colors and expression, or upload a picture. An optional two-to-three-minute interview covers how it should address you, what it helps with and how it should work.
- Each Buddy has one ongoing main chat and up to 100 topics. Organize topics into groups, search them and move several at once. Deleted topics go to a recoverable trash. The main chat and all topics share one notebook, “What I’m keeping in mind”, along with the Buddy’s memory and skills. Each conversation keeps its own history.
- Long chats stay usable. Old tool output is trimmed and summaries are written while the chat is idle. Earlier parts of the chat stay readable, and the Buddy can search their original wording.
- Each turn shows one reply and a one-line summary of the process, which you can expand. Memory, notebook, skill, settings and schedule changes appear as receipts you can open.
- Run several Buddies side by side, each with separate memory. A new Buddy can copy the "About you" notes you select from another Buddy.
- Choose Hands-off, Careful or Ask every time to control when a Buddy asks for confirmation. Proactive messages and background learning have separate switches and budgets. See the [Buddy guide](docs/en/BUDDY.md).

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/buddy-organize-en.webp" alt="Sprout’s profile settings with avatar states, presets, customization and image upload" width="100%"></p>

### How does Workspace help fix a missed alert?

Why did spending $1,200 on a $1,500 budget trigger no warning? In this example the agent changes the check from “above 80%” to “at least 80%”. Open **Files this turn** to review the change and the new tests.

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/workspace-en.gif" alt="Type a bug report, follow three subagents as they finish, ask a question in side chat and inspect the source and test diffs" width="100%"></p>

- Threads are organized by project and run directly in folders on the server.
- Replies stream in with thinking, tool calls and the files changed in each turn. The default compact view folds each finished turn into a one-line "time · tool calls" summary.
- The execution overview shows the current Agent phase, plan step, active tools, subagents, queues, approvals and task results.
- Attach images and files by paste or drag-and-drop, reference project files with `@`, or quote a text selection into your next message. DOCX, XLSX, PPTX and PDF uploads keep their originals, and the agent reads selected ranges on demand.
- While a task runs, you can steer it or queue a follow-up. You can also stop, retry or compact the context.
- `!command` runs a shell command on the server, and `!!command` keeps its output out of the model context.
- The model picker has search, favorites that sync across devices, per-model thinking levels and a context usage meter. A progress card shows the plan the agent is following.
- Start a thread in any project as one of your Buddies to bring its personality, memory and skills into project work.

### Sessions and history

- Sessions use Pi's native JSONL files, so they stay compatible with Pi CLI and are never copied into a separate chat database.
- Search the full text of all threads, bookmark messages, browse the session tree, fork a conversation, or edit and retry a message.
- Import Pi sessions and export them as HTML or JSONL.
- Archive projects and threads, or move a thread to another project. New threads get generated titles automatically.

### Multi-agent and automation

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/agents-en.webp" alt="The subagent panel tracks reproduction, review and testing while a side chat explains what happens at exactly 100%" width="100%"></p>

- Subagents are built in through [pi-subagents](https://pi.dev/packages/pi-subagents). A live panel shows each run's status and models, lets you steer, stop or continue it, and reports token usage and cost.
- An agent can start a new task thread or message another thread in the same project.
- Ask a follow-up in a [side chat](docs/SIDE_CHAT.md) while the main task runs. With tools enabled, it can read files. Edits and commands require approval for that reply.
- Scheduled tasks can be cron-based or one-time. They support time zones, previews of upcoming runs, budgets and run history.
- The task page also offers schedule, status and result filters, recent-run navigation and weekly schedules.

### Memory and learning

- Buddies and assistant profiles each have their own persona, notes about you and long-term memory, powered by [pi-hermes-memory](https://pi.dev/packages/pi-hermes-memory?name=memory). Overview, Settings, Memories, Skills and Learning have separate pages for reviewing changes and budgets.
- Optional background learning picks up your corrections and preferences within daily budgets.

### WeChat

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/wechat-flow-zh.webp" alt="A real WeChat interface capture with synthetic demo data" width="100%"></p>

<p align="center"><sub>Real WeChat screenshots (Chinese interface). The demo data is synthetic.</sub></p>

- Install the optional WeChat connector, sign in with a QR code and allow specific users. It connects a WeChat ClawBot (iLink) bot identity and does not take over your personal account's chats.
- Chat with a Buddy in WeChat, or bind a private chat to a Workspace thread. Send text and images; get final replies, delivered files and scheduled notifications back.
- Slash commands switch Buddies (`/bot` or `/buddy`) and topics (`/topic`), change the model or thinking level, and check status, stop or confirm work. Connection status and delivery receipts are shown in the browser. See [messaging channels (Chinese)](docs/MESSAGE_CHANNELS.md).

### Files and rendering

- Browse and search project files, review each turn's diff and compare it with the current file.
- Previews cover Markdown, code, images, PDF, CSV/TSV, SVG, audio and sandboxed HTML. Full-screen reading keeps your position; images support pan and zoom, and PDFs keep the page and zoom level.
- Search, preview, favorite and reuse uploaded originals from **My uploads**, including across projects.
- Agents can publish finished files as unchangeable snapshots that you can open and download from the chat.
- Markdown is rendered with syntax highlighting, LaTeX math (KaTeX) and Mermaid diagrams.

### Extensions and MCP

- Manage Pi packages, skills, extensions, prompt templates and themes globally or for a single project.
- MCP uses Pi's native support, including Codemode and tool search. Servers and OAuth sign-ins are managed in the browser.
- A discovery page filters recommended packages by type and installation state, with requirements and examples inside each card. The extension assistant checks sources and installs only after you ask. Installed packages and skills show versions and offer explicit update checks.
- Compare configured skills and MCP resources with the current session, then assign trusted-project capabilities with explicit scope.
- Edit the system prompt and inspect the full prompt that any thread receives.

### Media lab and voice

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/model-center-en.webp" alt="The Media models tab in Providers and models groups image, video and speech services" width="100%"></p>

- Manage chat models, media models and purpose-specific models from **Settings → Providers and models**.
- Connect chat providers with an API key or OAuth where supported, or configure your own OpenAI-compatible endpoint.
- Add image, video and speech services, test a connection beside the model, edit parameters and review the execution policy for each media type.
- An agent drafts editable parameters from a plain-language request in chat or the lab. Image and speech can run automatically when enabled. Video asks for confirmation by default.
- Generation history lets you preview, reuse and download earlier results.
- Dictate messages, review the transcript, call the current Agent from the headset button, and have replies or selected text read aloud.

<details>
<summary>See the bakery posters, product photos and icon from an earlier OhMyBuddy demo</summary>

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/media-en.webp" alt="Earlier image generation example with bakery posters, a product shot, a reference edit and an app icon" width="100%"></p>

</details>

### Everyday use

<p align="center"><img src="https://raw.githubusercontent.com/YogurtJ/OhMyBuddy/main/docs/assets/readme/phones-en.webp" alt="Three mobile views showing Buddy topics, a notebook receipt in chat and the Workspace execution overview in dark mode" width="100%"></p>

- Layouts adapt to desktop, tablet and phone screens, and OhMyBuddy can be installed to your home screen.
- In-page notifications and sounds are available, with optional Web Push for background alerts.
- A usage dashboard breaks down tokens and estimated cost by day, provider, model, project and session.
- Light and dark color themes, adjustable font sizes, and an English or Simplified Chinese interface are available.
- Check **Settings → Versions and updates** for releases and follow the [update steps](docs/UPDATES.md) for your installation.

## Platforms

OhMyBuddy runs **natively on Linux, macOS and Windows** (no WSL or Docker required). It is light enough to host on a Raspberry Pi, and you can use it from any modern browser.

OhMyBuddy listens on localhost by default. To reach it from your phone or another computer, turn on the access token, then connect over your LAN, a VPN such as Tailscale, or an HTTPS reverse proxy. See [Network & access](docs/en/USER_GUIDE.md#network--access).

## How it works

```mermaid
flowchart LR
    B["Browsers<br/>desktop · tablet · phone"] <-->|HTTP + WebSocket| S["OhMyBuddy server<br/>Node.js"]
    C["WeChat<br/>optional"] <--> S
    S <-->|RPC| W["Pi agent workers<br/>one per open thread"]
    W --> D[("Pi sessions and settings<br/>native JSONL")]
    W --> P["Your project folders"]
    W --> L["Model providers"]
    S --> M["Your media services"]
```

- A Node.js server (Express and WebSocket) serves a plain JavaScript frontend, so there is no build step.
- Each persistent thread, including every Buddy chat and topic, is served by exactly one Pi worker process, and every browser that opens it connects to that worker.
- Pi's SessionManager and JSONL files are the only record of each conversation. Usage statistics are kept in a separate ledger that stores no message content.
- Each OhMyBuddy release bundles a tested version of Pi, which is upgraded together with OhMyBuddy.

## Security model

- OhMyBuddy is meant for **personal, single-user** instances. Everyone who has the access token shares the same instance, and there are no separate user accounts.
- Project roots limit which folders you can browse, but they are **not a sandbox**. Buddies, agents, the shell, packages and extensions all run with the permissions of the server's user account. A Buddy's working style controls when it asks first; it is not an operating-system sandbox either. Install only extensions you trust.
- Only allowed WeChat users can reach a bound chat, and they can use that chat's tools, so add only people you trust.
- Media execution follows your per-type chat settings and confirmation policy. OhMyBuddy never automatically replays failed or uncertain submissions.

## FAQ

**What is the difference between Buddy and Workspace?** A Buddy is one ongoing, personal conversation that hides projects, models and context controls. Workspace is the full agent workspace for project folders. Both use the same Pi runtime, and you can start a Workspace thread as a Buddy to bring its memory along.

**Is OhMyBuddy just a web UI for Pi?** It started that way, as Pivane. It still runs Pi's own runtime and session files, but Buddies, visible memory, WeChat, scheduled tasks and the media lab make it a personal agent you can use every day without opening a terminal.

**Can my Buddy remember a plan from another topic?** All topics for the same Buddy share one notebook. Search for the plan and open **Source** to read the original words. Deleting a topic preserves saved notes and quotations. Remove them separately in the notebook.

**Is it a replacement for Pi CLI?** No, it is a companion. Both share the same Pi identity, so you can use whichever fits the moment.

**Does it need a GPU?** No. Models run at your providers or on endpoints you configure.

**How do I upgrade?** **Settings → Versions and updates** shows available releases. Complete platform bundles with a signed distribution source can confirm an update there; an independent launcher verifies, backs up and switches versions. Source installations and older installs retain the independent Agent prompt. See [updates](docs/UPDATES.md) and [installation and recovery](docs/en/INSTALL.md#backups-upgrades-and-recovery).

**Which languages are supported?** The interface is available in English and Simplified Chinese. Your conversations can be in any language your model supports.

## For AI agents

If you are an AI agent helping someone install, configure, upgrade or troubleshoot OhMyBuddy, start with the [agent operations guide](docs/AGENT_GUIDE.md). Read [AGENTS.md](AGENTS.md) only when you are asked to change the source code.

- **What it is:** a self-hosted personal AI agent ("Buddies" with memory) plus a coding-agent workspace ("Workspace"), formerly named Pivane. ISC license.
- **Names in code:** the API, data directories and WeChat command call Buddies `bot` (`/api/pi/bots`, `/bot`); the Workspace tab is `chat`.
- **Full installers** include the runtime. Source installs require Node.js 22.x (at least 22.19.0), npm, Bash and ripgrep.
- **Default address:** `http://127.0.0.1:11408`. It listens on localhost by default; turn on the access token before allowing other devices.
- **Engine:** a pinned [Pi coding agent](https://pi.dev) runtime. Conversations are Pi-native JSONL sessions, compatible with Pi CLI.
- **Interfaces:** [REST and WebSocket API](docs/API.md), [background service](docs/BACKGROUND_SERVICE.md), [Pi CLI coexistence](docs/PI_CLI.md).

## Documentation

| Topic | Where to start |
|---|---|
| Install, upgrade and recover | [Installation guide](docs/en/INSTALL.md) · [Background service](docs/BACKGROUND_SERVICE.md) |
| Daily use | [User guide](docs/en/USER_GUIDE.md) |
| Buddies | [Buddy guide](docs/en/BUDDY.md) |
| All features, in detail (mostly in Chinese) | [Documentation index](docs/README.md) |
| REST and WebSocket API | [API reference](docs/API.md) |
| Help from your own agent | [Agent operations guide](docs/AGENT_GUIDE.md) |
| What's new and what's next | [Changelog](CHANGELOG.md) · [Releases](https://github.com/YogurtJ/OhMyBuddy/releases) · [Roadmap](docs/ROADMAP.md) |

## Contributing

Feedback of any kind is welcome. Start with the [welcome post](https://github.com/YogurtJ/OhMyBuddy/discussions/5).

- **Bugs and feature requests:** [open an issue](https://github.com/YogurtJ/OhMyBuddy/issues/new/choose). For bugs, include your OhMyBuddy version and the shortest steps that reproduce it.
- **Questions, chat and sharing:** post in [Discussions](https://github.com/YogurtJ/OhMyBuddy/discussions) or reply to the welcome post. Not sure where something belongs? Post it anywhere and I'll see it.
- **Pull requests:** welcome. Issues labeled [`good first issue`](https://github.com/YogurtJ/OhMyBuddy/labels/good%20first%20issue) are a good place to start.

Remove credentials and private content from logs and screenshots first.

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [development docs](docs/development/README.md), then run `node scripts/install.cjs` to set up development. Choose targeted tests and checks from the [validation matrix](docs/development/WORKFLOW.md#验证矩阵); documentation-only changes need fact checking and `npm run check:docs`. Coding agents should also read [AGENTS.md](AGENTS.md).

If OhMyBuddy is useful to you, a star helps other people find it.

## License

OhMyBuddy is released under the [ISC License](LICENSE). Pi, Font Awesome, KaTeX, Mermaid and other bundled components keep their own licenses; see [Third-party notices](THIRD_PARTY_NOTICES.md).
