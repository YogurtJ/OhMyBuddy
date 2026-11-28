# OhMyBuddy 路线图

本页记录产品方向。已发布能力以 [Releases](https://github.com/YogurtJ/OhMyBuddy/releases) 和对应版本说明为准；当前源码中尚未发布的改动见 [CHANGELOG](../CHANGELOG.md)。源码完成、实例已启用和公开版本已发布分别核对。

现有功能见[文档目录](README.md)，各版实机验证结果见[平台说明](RELEASE_INSTALL_VALIDATION.md)。

## 当前工程方向

- 跟随 Pi 更新，成组验证 OhMyBuddy 适配与依赖。
- 按职责逐步收敛前端协调逻辑与旧媒体入口，理由和约束见 [架构 · 设计取舍与已知技术债](development/ARCHITECTURE.md#设计取舍与已知技术债)。
- 长会话与大项目下的列表、任务目录、索引与首开性能持续测量。

## 后续候选方向

以下方向尚无固定日期，也不表示已具备完整实现：

- 更多真实媒体服务商、手机/Safari 和原生平台验收。
- 更广的媒体协议和可恢复的持久批量工作流。
- 通用的跨平台/跨身份会话树迁移、代码检查点与后台任务总览。
