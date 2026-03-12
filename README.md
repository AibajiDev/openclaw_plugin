# OpenClaw WebSocket Channel

OpenClaw WebSocket Channel 是一个基于 WebSocket 的通道插件，用于把 OpenClaw 或 ClawDBot 接到自定义 WebSocket 网关。

## 功能

- 通过 WebSocket 建立双向消息通道
- 使用 token 进行连接认证
- 支持心跳保活与自动重连
- 支持消息回执与 conversation_id 透传
- 附带本地测试用的 WebSocket 示例服务端与客户端脚本

## 运行要求

- Node.js 18+
- npm
- openclaw >= 2026.1.0 或 clawdbot >= 2026.1.0

## 快速开始

### 方式一：使用安装脚本

```bash
chmod +x install.sh
./install.sh <token> <ws-endpoint> <user-id> <heartbeat-interval>
```

如果省略 token，脚本会在终端里静默提示输入。

最小示例：

```bash
./install.sh demo-token ws://localhost:8080 websocket-user 30000
```

### 方式二：手动安装

```bash
npm ci
npm run build
openclaw plugins install .
openclaw onboard openclaw-websocket-channel
```

然后设置配置：

```bash
openclaw config set channels.openclaw-websocket-channel.token "your-token"
openclaw config set channels.openclaw-websocket-channel.wsEndpoint "ws://localhost:8080"
openclaw config set channels.openclaw-websocket-channel.userId "websocket-user"
openclaw config set channels.openclaw-websocket-channel.heartbeatInterval 30000
```

## 配置项

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| token | 无 | WebSocket 认证 token |
| wsEndpoint | ws://localhost:8080 | WebSocket 服务端地址 |
| userId | websocket-user | 当前插件发送消息时使用的用户 ID |
| heartbeatInterval | 30000 | 心跳间隔，单位毫秒 |

## 本地调试

启动本地测试服务端：

```bash
node websocket-server.js
```

发送一条测试消息：

```bash
node test-ws-direct.js
```

如果你只是想验证错误的 HTTP 端点行为，可以运行：

```bash
node http-server.js
```

## 开发命令

```bash
npm ci
npm run typecheck
npm run build
```

## 仓库说明

- 运行时代码位于 src
- TypeScript 构建产物输出到 dist
- dist 和 node_modules 不纳入版本控制
- CI 使用 GitHub Actions 执行类型检查与构建验证

## 安全说明

- 不要把真实 token、私钥或生产地址提交到仓库
- 安装脚本不会在终端回显 token
- 示例服务端不会明文打印 token

## 许可证

本项目采用 MIT License，见 LICENSE。