# MemoraX QQ Project Bridge

[English](README.md) | 简体中文

一个 DeepSeek Harness（DSH）插件：把
[`@tencent-connect/dsh-qqbot`](https://github.com/tencent-connect/dsh-qqbot)
接入的每个 QQ 群，绑定到独立的 [MemoraX](https://platform.memoraxai.com/) 项目，
并使用该项目的专属读写 API Key。

**一个 QQ 群 → 一个项目。** 未绑定的群会被直接拒绝，不会回退到账号的 Default Project。

## 功能

- `memorax_qq_search`：检索当前群绑定项目的团队记忆。
- `memorax_qq_remember`：保存决议、待办、踩坑或团队事实。
- `memorax_qq_project_status`：查看当前群绑定的项目。
- 使用 `dsh-qqbot` 自己的群会话映射，群访问权限和 @ 规则继续由 QQ 机器人控制。
- 直接调用 MemoraX 官方 API，不依赖 MemoraX Code。

## 前置条件

- 支持 Host 插件的 DSH（已用 Desktop `0.3.0-rc.4` 测试）。
- `@tencent-connect/dsh-qqbot` 已接入 QQ 群（已用 `0.5.6` 测试）。
- 一个 MemoraX 项目及其专属读写 API Key。
- Node.js 20.3+（运行命名空间辅助脚本）。

## 安装

1. 确认 QQ 机器人能在群里回复。
2. 在 DSH Desktop 的 **插件 → 添加插件** 中安装本目录（含 `package.json`），或用 CLI：

   ```bash
   npx @deepseek-ai/dsh plugin --profile <profile> add /absolute/path/to/dsh-memorax-qq-bridge
   ```

3. 在 MemoraX Console 创建项目并生成读写 API Key，把 Key 加到 DSH 凭据文件
   （`~/.dsh/.credentials.yaml`）的 `refs` 下：

   ```yaml
   refs:
     MEMORAX_QQGROUP_ABC123: "<你的读写 API Key>"
   ```

4. 在群里发送 `/bot-me` 获取本群 OpenID，然后计算命名空间：

   ```bash
   node scripts/qq-namespace.mjs <GROUP_OPENID>
   ```

5. 把 [`bindings.example.json`](bindings.example.json) 复制为
   `~/.dsh/qq-memorax-bindings.json`，用第 4 步的命名空间填入项目 ID、项目名和凭据引用名。
6. 在群里问机器人：**“这个群的记忆绑定到哪个 MemoraX 项目？”**

## 使用

在群里 @ 机器人：

- “上次我们决定了什么？” → 检索团队记忆
- “记住：……” → 写入决议、待办、踩坑或团队事实
- “这个群的记忆写到哪个项目？” → 查看项目绑定

由 Agent 决定何时调用这些工具，不是每条消息自动写回。

架构与限制见 [ARCHITECTURE.md](docs/ARCHITECTURE.md)，安全说明见 [SECURITY.md](SECURITY.md)，许可证见 [LICENSE](LICENSE)。
