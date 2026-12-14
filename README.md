# Eve Antigravity ACP · DSH 使用手册

非官方社区分支，基于 [AlaIchhe/dsh-antigravity-acp 2.0.2](https://github.com/AlaIchhe/dsh-antigravity-acp/tree/7ce98edc56c04ea9f4e3e260bced5233fc6dd5e3)，保留原作者 [MIT 许可](LICENSE)。与 Google、DSH 官方无隶属关系。This fork adds a local two-session MCP bridge diagnostic. It does not include a model, account or quota.

[下载预构建安装包](https://github.com/yeeeverly-byte/eve-antigravity-acp/releases/download/v2.0.2-eve.2/eve-antigravity-acp-2.0.2-eve.2.tgz) · [版本与校验文件](https://github.com/yeeeverly-byte/eve-antigravity-acp/releases/tag/v2.0.2-eve.2) · [反馈问题](https://github.com/yeeeverly-byte/eve-antigravity-acp/issues)

## 适用范围

适合希望在 DeepSeek Harness 中使用自己已有的 Antigravity 账号，并让模型调用 DSH 工具的用户。DSH 通过标准输入输出启动本机 `agy acp`；工具请求通过临时的本机 HTTP MCP 桥交回 DSH。可选模型、地区、额度和收费由账号及服务方决定。不是独立 API Key 网关，也不是 Claude Code 或 SSH 远程代理。

| 项目 | 要求或验证边界 |
|---|---|
| DSH | `>=0.3.0-rc.1 <0.4.0-0`；不要跳过宿主版本检查 |
| Node.js | `^24.22.3` 或 `>=26.13.1`，注意宿主内置 Node 可能不同于终端 |
| Antigravity CLI | 上游最低 1.5.25，建议使用有 ACP 支持的 1.5.30 或先验证新版本；需有可用账号 |
| 本次测试 | macOS Apple Silicon，构建机 Node 26.5.0 低于声明范围；类型、构建、快速测试（224 通过、5 跳过）和本地桥自检通过。未做本版完整桌面账号实测或 Windows/Linux 验收 |

## 安装与首次使用

1. 从 [Antigravity 官方站点](https://antigravity.google/) 安装 CLI 并按官方流程登录。终端运行 `agy --version`、`agy models` 和 `agy usage --json`。先确认账号能获取模型和用量，不要把完整输出发到公开 issue。
2. 等已有任务完成。**停用原版 `dsh-bundle-antigravity-acp` 和其他占用 `antigravity-acp` 的提供商**，再启用 Eve。两版共用提供商 ID、设置与部分缓存，不能并行启用。无需额外安装 Auth 或 Preset。保留旧版以便回退。
3. 下载上面的 `.tgz` 与 `SHA256SUMS` 到同一目录。macOS 在该目录运行 `shasum -a 256 -c SHA256SUMS`，Linux 用 `sha256sum -c SHA256SUMS`。不匹配请停止。不要把 GitHub 自动生成的源码压缩包当安装包。
4. 在目标 DSH 实例中让插件管理器安装本地包：把下面的路径替换成实际绝对路径后发送给 DSH 助手。保留安装包。仅当管理器要求时重启 DSH。

```text
请用 plugin_manager 的 install_bundle 安装 file:/绝对路径/eve-antigravity-acp-2.0.2-eve.2.tgz，检查 @eve/antigravity-acp 是否已启用，不绕过版本检查。
```

5. 在模型选择器找到 **Eve Antigravity (ACP)**，选择账号实际提供的模型。用无敏感文件的临时目录新建会话，先让它只回复 OK，再要求「请实际调用 glob，只列出当前目录的一级文件，不修改内容」。查看 DSH 工具卡片及返回结果，而不是只看模型口述。关闭并恢复会话，重复只读检查。真实对话可能消耗额度。

## Eve 新增：离线排查工具挂载

从本仓库的版本标签构建，或在依赖已齐全的插件目录执行 `npm run doctor`。它创建独立临时桥，不连接当前会话、不启动 agy、不访问模型、不读取账号。它并发检查两个会话的工具列表及回包，轮换 A 的凭据，要求过期凭据被拒绝，再检查 A 重连和 B 不受影响。退出码 0 且打印 PASS 表示本地桥通过，**不代表账号、模型请求或当前 DSH 会话已经连通**。它不会自动修改配置或重放失败请求。

```sh
git clone --branch v2.0.2-eve.2 --depth 1 https://github.com/yeeeverly-byte/eve-antigravity-acp.git
cd eve-antigravity-acp
npm ci --ignore-scripts
npm run typecheck
npm run build
npm run doctor
npm run test:fast
```

## 排障与回退

| 现象 | 检查顺序 |
|---|---|
| 找不到提供商 | 核对包启用状态、宿主版本、是否要求重启、同名提供商冲突 |
| 找不到 agy | 检查桌面应用能否看到 CLI 路径，核对插件设置里的可执行文件位置 |
| 认证错误或限流 | 用官方 CLI 核对登录与额度；不要反复重发有副作用的任务 |
| 能聊天但没有工具 | 先跑 doctor。listen 失败检查本机回环访问；其他阶段失败记录阶段与版本。通过后检查 DSH 工具权限、模型和新旧会话差异 |
| 升级或回退 | 结束任务，停用当前版本，再安装目标版本的 Release 包或重新启用原版；按宿主提示重启，重复只读验收。不要删除账号或缓存 |

## 隐私与反馈

插件在宿主权限范围内运行，提示、文件内容及工具返回可能经官方 CLI 发送给模型服务。按最小权限授权，不要为排障关闭审批。反馈请给出系统、版本、失败阶段和脱敏错误，不要提交令牌、账号、完整日志、私有路径或工作区内容。

本版还修正了上游并发测试对 HTTP 到达顺序的假设。保留上游 ACP 协议与权限处理，不声称已解决所有连接故障。仅通过 GitHub Release 分发，`private: true` 防止误发 npm。
