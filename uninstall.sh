#!/bin/bash

set -euo pipefail

PLUGIN_ID="openclaw-websocket-channel"
PLUGIN_NAME="OpenClaw WebSocket Channel"

echo "正在卸载 ${PLUGIN_NAME}..."

if ! command -v openclaw &> /dev/null; then
    echo "错误: openclaw 命令不可用，请确保已安装并添加到 PATH"
    exit 1
fi

if ! command -v jq &> /dev/null; then
    echo "错误: jq 命令不可用，请安装 jq（用于处理 JSON 配置）"
    exit 1
fi

if [ -d "$HOME/.openclaw" ]; then
    OPENCLAW_DIR="$HOME/.openclaw"
else
    OPENCLAW_DIR=$(openclaw config get --json 2>/dev/null | jq -r '.configDir' 2>/dev/null || echo "$HOME/.openclaw")
fi

PLUGIN_DIR="$OPENCLAW_DIR/extensions/$PLUGIN_ID"
CONFIG_FILE="$OPENCLAW_DIR/openclaw.json"

echo "插件目录: $PLUGIN_DIR"
echo "配置文件: $CONFIG_FILE"

if [ -f "$CONFIG_FILE" ]; then
    BACKUP_FILE="$CONFIG_FILE.bak.uninstall.$(date +%Y%m%d_%H%M%S)"
    echo "备份配置文件到: $BACKUP_FILE"
    cp "$CONFIG_FILE" "$BACKUP_FILE"
fi

echo "使用 OpenClaw 命令卸载插件..."
openclaw plugins uninstall "$PLUGIN_ID" 2>/dev/null || echo "警告: 插件卸载失败，可能尚未安装"

if [ -d "$PLUGIN_DIR" ]; then
    echo "删除插件目录..."
    rm -rf "$PLUGIN_DIR"
else
    echo "插件目录不存在，跳过删除"
fi

echo "清理配置..."
if [ -f "$CONFIG_FILE" ]; then
    jq --arg plugin_id "$PLUGIN_ID" 'del(.channels[$plugin_id], .plugins.entries[$plugin_id])' "$CONFIG_FILE" > "$CONFIG_FILE.tmp"
    mv "$CONFIG_FILE.tmp" "$CONFIG_FILE"
else
    echo "配置文件不存在，跳过清理"
fi

echo
echo "卸载完成，请重启 gateway 以完成修改"
echo "如果需要重新安装，请运行: ./install.sh <token> <ws-endpoint> <user-id> <heartbeat-interval>"
