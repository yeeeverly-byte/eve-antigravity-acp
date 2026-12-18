# Eve Antigravity ACP · DSH 使用手册

非官方社区分支，基于 [AlaIchhe/dsh-antigravity-acp 2.4.0](https://github.com/AlaIchhe/dsh-antigravity-acp/tree/08e525c5fd2b6344a279417c9518917a0975d60d)，保留原作者 [MIT 许可](LICENSE)。与 Google、DSH 官方无隶属关系。This fork syncs upstream v2.4.0 (agy 1.6.0 baseline, dynamic new model discovery including Gemini Helium, MCP preload readiness gate, non-blocking SWR live quota push) and adds an offline two-session MCP bridge diagnostic (`npm run doctor`). It does not include a model, account or quota.

[下载预构建安装包](https://github.com/yeeeverly-byte/eve-antigravity-acp/releases/download/v2.4.0-eve.1/eve-antigravity-acp-2.4.0-eve.1.tgz) · [版本与校验文件](https://github.com/yeeeverly-byte/eve-antigravity-acp/releases/tag/v2.4.0-eve.1) · [反馈问题](https://github.com/yeeeverly-byte/eve-antigravity-acp/issues)

## 适用范围

适合希望在 DeepSeek Harness 中使用自己已有的 Antigravity 账号，并让模型调用 DSH 工具的用户。DSH 通过标准输入输出启动本机 `agy acp`；工具请求通过临时的本机 HTTP MCP 桥交回 DSH。可选模型、地区、额度和收费由账号及服务方决定。不是独立 API Key 网关，也不是 Claude Code 或 SSH 远程代理。

### v2.4.0-eve.1 核心升级（相对 v2.0.2-eve.2）

- **新模型与 `agy 1.6.0` 基线适配**：完整同步上游 v2.1.0–v2.4.0，接入 `agy 1.6.0` 契约门禁基线；动态折叠并识别官方 `agy models` 新增家族（如 **Gemini Helium** Low/Medium/High/XHigh 等）及各自独立思考档位；适配 `agy 1.5.32+` `AGY_CLI_AUTO_COMPACT_OVERRIDE=100%` 与分模型上下文上限（Gemini 786K / Claude 872K / Argon 983K）。
- **MCP 工具预载就绪门禁与自愈**：解决上游 `agy` 在 `session/new` / `resume` / `fork` 期间静默吞错导致首轮以 0 个 MCP 工具空跑的问题，未收到 `tools/list` 时自动执行轮换凭据重试与进程冷启重试，并暴露桥侧诊断状态。
- **非阻塞 SWR 实时推送额度架构**：`QuotaStore` 毫秒级返回内存/磁盘缓存并通过 `watchEvents` 实时广播，消除慢子进程引发的反向代理 502 与跨标签页不同步。
- **稳定性与能力加固**：修复 180s MCP 超时迟到结果恢复与多会话隔离、支持原生 Nano Banana 生图开关、适配 `dsh-provider-ui@1.1.2` 设置页。
- **Eve 离线自检升级**：`npm run doctor` 新增对 v2.4.0 `hasListedCurrentTools()` 预载就绪门禁与 `scopeDiagnostics()` 的离线断言，同时保留双会话隔离、旧凭据 401 拒绝与重连校验。

| 项目 | 要求或验证边界 |
|---|---|
| DSH | `>=0.3.0-rc.1 <0.4.0-0`（已同步适配 `0.3.0-rc.4`）；不要跳过宿主版本检查 |
| Node.js | `^24.22.3` 或 `>=26.13.1`，注意宿主内置 Node 可能不同于终端 |
| Antigravity CLI | 推荐 **`1.6.0`**（最低 `1.5.25`，`1.5.32+` 起支持自动压缩覆盖与分模型上下文上限）；需有可用账号 |
| 本次测试 | macOS Apple Silicon，本机 `agy 1.6.0`、DSH `0.3.0-rc.4`；构建机 Node 26.5.0 低于声明范围；契约基线、Biome 检查、类型检查、构建、离线桥自检与完整单元测试通过。未做 Windows/Linux 验收 |

## 安装与首次使用

1. 从 [Antigravity 官方站点](https://antigravity.google/) 安装 CLI（已安装可执行 `agy update` 升级到 `1.6.0`）并按官方流程登录。终端运行 `agy --version`、`agy models` 和 `agy usage --json`。先确认账号能获取模型和用量，不要把完整输出发到公开 issue。
2. 等已有 Anti 任务完成。**停用原版 `dsh-bundle-antigravity-acp` 和其他占用 `antigravity-acp` 的提供商**，再启用 Eve。两版共用提供商 ID、设置与部分缓存，不能并行启用。无需额外安装 Auth 或 Preset。保留旧版以便回退。
3. 下载上面的 `.tgz` 与 `SHA256SUMS` 到同一目录。macOS 在该目录运行 `shasum -a 256 -c SHA256SUMS`，Linux 用 `sha256sum -c SHA256SUMS`。不匹配请停止。不要把 GitHub 自动生成的源码压缩包当安装包。
4. 在目标 DSH 实例中让插件管理器安装本地包：把下面的路径替换成实际绝对路径后发送给 DSH 助手。保留安装包。仅当管理器要求时重启 DSH。

```text
请用 plugin_manager 的 install_bundle 安装 file:/绝对路径/eve-antigravity-acp-2.4.0-eve.1.tgz，检查 @eve/antigravity-acp 是否已启用，不绕过版本检查。
```

5. 在模型选择器找到 **Eve Antigravity (ACP)**，确认账号实际提供的模型（含新增模型如 Gemini Helium）。用无敏感文件的临时目录新建会话，先让它只回复 OK，再要求「请实际调用 glob，只列出当前目录的一级文件，不修改内容」。查看 DSH 工具卡片及返回结果，而不是只看模型口述。关闭并恢复会话，重复只读检查。真实对话可能消耗额度。

## Eve 新增：离线排查工具挂载与预载门禁

从本仓库的版本标签构建，或在依赖已齐全的插件目录执行 `npm run doctor`。它创建独立临时桥，不连接当前会话、不启动 agy、不访问模型、不读取账号。它并发检查两个会话的工具预载门禁（`hasListedCurrentTools`）、工具列表及回包，轮换 A 的凭据，要求门禁复位且过期凭据返回 401，再检查 A 重连就绪与 B 不受影响。退出码 0 且打印 PASS 表示本地桥通过，**不代表账号、模型请求或当前 DSH 会话已经连通**。它不会自动修改配置或重放失败请求。

```sh
git clone --branch v2.4.0-eve.1 --depth 1 https://github.com/yeeeverly-byte/eve-antigravity-acp.git
cd eve-antigravity-acp
npm ci --ignore-scripts
npm run check:baseline
npm run lint
npm run typecheck
npm run build
npm run doctor
npm run test:unit
```

## 排障与回退

| 现象 | 检查顺序 |
|---|---|
| 找不到提供商 | 核对包启用状态、宿主版本、是否要求重启、同名提供商冲突 |
| 找不到新模型 | 先运行 `agy --version` 与 `agy models` 确认 CLI 升级到 `1.6.0` 且账号可见；重启会话或在设置页刷新模型目录 |
| 找不到 agy | 检查桌面应用能否看到 CLI 路径，核对插件设置里的可执行文件位置 |
| 认证错误或限流 | 用官方 CLI 核对登录与额度；不要反复重发有副作用的任务 |
| 能聊天但没有工具 | 先跑 doctor。listen 失败检查本机回环访问；其他阶段失败记录阶段与版本。通过后检查是否触发 `AGY_MCP_PRELOAD_FAILED`、DSH 工具权限、模型和新旧会话差异 |
| 升级或回退 | 结束任务，停用当前版本，再安装目标版本的 Release 包或重新启用原版；按宿主提示重启，重复只读验收。不要删除账号或缓存 |

## 隐私与反馈

插件在宿主权限范围内运行，提示、文件内容及工具返回可能经官方 CLI 发送给模型服务。按最小权限授权，不要为排障关闭审批。反馈请给出系统、版本、失败阶段和脱敏错误，不要提交令牌、账号、完整日志、私有路径或工作区内容。

本版同时保留对上游并发测试 HTTP 到达顺序假设的确定性修正。保留上游 ACP 协议与权限处理，仅通过 GitHub Release 分发，`private: true` 防止误发 npm。
