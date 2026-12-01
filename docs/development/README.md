# OhMyBuddy 开发文档

这些文档随源码版本管理，保存可复用的设计、契约和流程。机器地址、当前部署、有效授权和验证日志属于私有维护资料，源码入口通过可选的 `AGENTS.local.md` 指向本机资料。

## 新线程的阅读路径

1. 读根目录 [AGENTS.md](../../AGENTS.md) 与 [贡献指南](../../CONTRIBUTING.md)，确认任务范围和已有改动；本机入口存在时按 `AGENTS.local.md` 找到维护仓。
2. 在 [模块导航](MODULES.md) 选择本次任务的职责组，只读对应实现、功能契约和测试；需要理解跨模块数据流时查 [架构](ARCHITECTURE.md)。
3. 用 [开发流程](WORKFLOW.md#验证矩阵) 确定验证范围。涉及本机运行状态时查维护仓与实际实例；涉及公开发行时查 [发布流程](RELEASING.md)。

源码行为、实际部署、公开发行是三个独立状态。版本与依赖分别查当前树的 `package.json` / `package-lock.json`、运行实例状态和正式 Release；历史验收与旧计划只证明其记录时的范围。

<a id="symptom-routing"></a>

## 按现象定位

| 用户遇到的现象 | 先区分哪一步 | 第一处源码与定向用例 |
|---|---|---|
| 打开工作台慢，项目里的线程越多越慢 | 浏览器 Network 中是首屏脚本耗时，还是 `/api/pi/projects` 或 `/api/pi/sessions` 等待较久？前者查资源装载，后者对比首次、再次读取及改动一个会话后的读取 | [首屏加载](../../public/pi-feature-loader.js) · [首屏用例](../../test/browser/pi-startup-loading.cjs)<br>[列表元数据](../../server/pi-session-metadata.js) · [列表缓存用例](../../test/pi-session-cache.test.js) |
| 长会话往上翻、展开旧工具过程慢 | 看 `get_history_archive` 的 `view`、页偏移和响应时间。响应慢查分支分页，响应已到但滚动卡查分段渲染 | [后端分页](../../server/pi-history-archive.js) · [回看用例](../../test/pi-history-archive.test.js)<br>[前端回看](../../public/pi-transcript-archive.js) · [浏览器用例](../../test/browser/pi-transcript-archive.cjs) |
| 切线程或重连后跳回旧线程 | 对照 `open_session` 的目标、当前 socket 代次和快照之后收到的事件。先复现快速连续选择的顺序 | [聊天连接与选择](../../public/pi-chat.js) · [导航用例](../../test/browser/pi-chat-navigation.cjs) |
| 关掉标签后还有 worker，或任务结束仍显示忙 | 对照 `/api/pi/activity`、worker 当前工作和实际退出时点。确认在等任务、等待回收还是正在停机 | [生命周期投影](../../server/pi-worker-lifecycle.js) · [回收与退出用例](../../test/pi-worker-retirement.test.js) |
| 语音通话已连接，说话后没有得到回复 | 用通话内测量区分麦克风采集、转写和任务接收。按使用的独立通话或 Agent 通话走对应路径 | [实时语音服务](../../server/pi-realtime-voice-service.js) · [Agent 通话](../../server/pi-realtime-agent-voice.js) · [合成语音用例](../../test/pi-realtime-voice.test.js) |

已拿到命令名、事件名或错误码时，在仓库根目录顺着同一个词找调用链。例如 `rg -n -F 'get_history_archive' public server test` 可以同时找到浏览器请求、网关派发和真实 worker 的回归用例。其他功能按[模块导航](MODULES.md)选职责组。

### 把需求和证据交给下一位 Agent

交接写在原任务或本机私有维护记录里。下面这份示例来自历史回看优化。

| 交接项 | 示例 |
|---|---|
| 用户操作与验收 | 展开旧回合的第 3,001–3,100 个工具步骤，只为该页候选步骤生成标签，仍能查看这一轮的总步数与对应结果。 |
| 复现与定位 | `node test/benchmarks/history-archive.cjs` 在固定内存分支上分别测目录、正文和过程页。`get_history_archive` → `historyArchive` → `selectProcessSteps`。 |
| 已验证与下一步 | 该页的工具参数读取从 4,000 次降到 100 次。用基准输出的响应 SHA-256 核对分页结果，在相同 Node 版本下比较中位耗时。若用户仍觉得慢，下一步测浏览器等待响应和渲染各花了多久。 |
| 交付状态 | 填写本次实际完成的源码验证、运行实例版本及待验证项。实例地址、日志与授权按[文档责任](WORKFLOW.md#文档责任)归档。 |

## 按任务查找

| 需要了解什么 | 入口 |
|---|---|
| 一类功能应该修改哪里、相关契约在哪 | [模块导航](MODULES.md) |
| 系统边界、数据流、设计取舍与已知技术债 | [架构](ARCHITECTURE.md) |
| 模块协作、具体生命周期、缓存与失败边界 | [运行与界面实现细节](RUNTIME.md) |
| 开发步骤、验证范围、文档责任 | [开发流程](WORKFLOW.md) |
| 助手身份、旧分类退役与档案记忆的实现边界 | [助手档案实现](AGENT_PROFILES.md) |
| OhMyBuddy 名称、旧版本兼容、项目迁移 | [命名与迁移](NAMING.md) |
| Pi/第三方依赖、公开 API 和升级验证 | [依赖与上游适配](DEPENDENCIES.md) |
| 候选包、发布与恢复演练 | [发布流程](RELEASING.md) |
| 字段和协议 | [API](../API.md)、对应功能文档（索引见 [文档目录](../README.md)） |
| 平台原生组件 | [native](../../native/README.md) |

用户可见行为以功能文档为准；实现细节以本目录为准；两者都不记录某台机器的部署状态。文档与实现不一致时核对对应源码和测试，修正文档；现有约束的调整按 [约定的修改](WORKFLOW.md#约定的修改) 处理。

## 仓库地图

| 路径 | 查找内容 |
|---|---|
| `server.js`、`server/` | 启动装配、HTTP/WS、原生会话与 worker、配置和持久化服务 |
| `public/` | 网页入口、页面组件、样式、国际化和渲染 |
| `scripts/` | 安装、验证、发行与迁移入口 |
| `test/`、`test/browser/`、`test/release/` | Node 行为测试、浏览器脚本、准确归档验收 |
| `native/` | 平台文件身份组件、二进制与 manifest |
| `pi-packages/`、`vendor/manifest.json` | 本项目能力包与明确登记的上游发布内容 |
| `docs/`、`docs/development/`、`docs/releases/` | 功能契约、开发设计、历史版本说明 |

精确文件位置以 [模块导航](MODULES.md) 为索引；源码与发行文件发现由 `scripts/source-files.cjs` 统一管理。资料归属与合并/归档原则见 [文档责任](WORKFLOW.md#文档责任)。

## 验证入口

统一的 [验证矩阵](WORKFLOW.md#验证矩阵) 区分本机部署（只跑相关测试）和公开发布（全量与准确包验收）；[结果复用](WORKFLOW.md#验证结果复用与失效) 定义证据和失效条件；[Node 测试入口](WORKFLOW.md#node-测试入口与计时) 提供定向运行、清单与耗时报告。

Node 用例递归发现 `test/` 下的 `.test.js`；浏览器回归位于 `test/browser/`（`npm run test:browser`），归档演练位于 `test/release/`，两者不由 `npm test` 执行。依赖、手动脚本和隔离要求见 [浏览器与重型专项](WORKFLOW.md#浏览器与重型专项)。
