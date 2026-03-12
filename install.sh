#!/bin/bash

set -euo pipefail

PLUGIN_ID="openclaw-websocket-channel"
PLUGIN_NAME="OpenClaw WebSocket Channel"

if ! command -v openclaw &> /dev/null; then
    echo "错误: openclaw 命令不可用，请确保已安装并添加到 PATH"
    exit 1
fi

if ! command -v jq &> /dev/null; then
    echo "错误: jq 命令不可用，请安装 jq（用于处理 JSON 配置）"
    exit 1
fi

if [ ! -f "package.json" ] || ! grep -q '"name": "openclaw-websocket-channel"' package.json; then
    echo "错误: 请在 ${PLUGIN_NAME} 仓库根目录中运行此脚本"
    exit 1
fi

TOKEN="${1:-}"
WS_ENDPOINT="${2:-ws://localhost:8080}"
USER_ID="${3:-websocket-user}"
HEARTBEAT_INTERVAL="${4:-30000}"

if [ -z "$TOKEN" ]; then
    printf "请输入 WebSocket 认证 token: "
    read -r -s TOKEN
    echo
fi

if [ -z "$TOKEN" ]; then
    echo "错误: token 不能为空"
    exit 1
fi

echo "正在安装 ${PLUGIN_NAME}..."
echo "配置参数:"
echo "- WebSocket Endpoint: $WS_ENDPOINT"
echo "- User ID: $USER_ID"
echo "- Heartbeat Interval: $HEARTBEAT_INTERVAL"

echo "安装依赖..."
if [ -f "package-lock.json" ]; then
    npm ci
else
    npm install
fi

echo "构建插件..."
npm run build

echo "检查旧插件..."
if [ -d "$HOME/.openclaw" ]; then
    OPENCLAW_DIR="$HOME/.openclaw"
else
    OPENCLAW_DIR=$(openclaw config get --json 2>/dev/null | jq -r '.configDir' 2>/dev/null || echo "$HOME/.openclaw")
fi

PLUGIN_DIR="$OPENCLAW_DIR/extensions/$PLUGIN_ID"
CONFIG_FILE="$OPENCLAW_DIR/openclaw.json"

echo "插件目录: $PLUGIN_DIR"

echo "卸载旧插件..."
openclaw plugins uninstall "$PLUGIN_ID" 2>/dev/null || echo "旧插件未安装或卸载失败，将继续安装"

if [ -d "$PLUGIN_DIR" ]; then
    echo "删除旧插件目录..."
    rm -rf "$PLUGIN_DIR"
fi

if [ -f "$CONFIG_FILE" ]; then
    BACKUP_FILE="$CONFIG_FILE.bak.$(date +%Y%m%d_%H%M%S)"
    echo "备份配置文件到: $BACKUP_FILE"
    cp "$CONFIG_FILE" "$BACKUP_FILE"

    jq --arg plugin_id "$PLUGIN_ID" 'del(.channels[$plugin_id], .plugins.entries[$plugin_id])' "$CONFIG_FILE" > "$CONFIG_FILE.tmp"
    mv "$CONFIG_FILE.tmp" "$CONFIG_FILE"
fi

echo "安装插件..."
openclaw plugins install .

echo "配置插件..."
openclaw config set channels."$PLUGIN_ID".token "$TOKEN"
openclaw config set channels."$PLUGIN_ID".wsEndpoint "$WS_ENDPOINT"
openclaw config set channels."$PLUGIN_ID".userId "$USER_ID"
openclaw config set channels."$PLUGIN_ID".heartbeatInterval "$HEARTBEAT_INTERVAL"

echo "插件安装和配置完成"
echo "重启 gateway 以应用修改..."
openclaw gateway restart
echo "安装已完成，gateway 已重启"
