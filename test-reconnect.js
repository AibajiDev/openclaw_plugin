#!/usr/bin/env node

// 测试WebSocket自动重连功能
import ConnectionManager from './dist/connection.js';

// 配置：使用一个不存在的WebSocket服务器地址
const config = {
  token: 'demo-token',
  wsEndpoint: 'ws://localhost:9999', // 这个端口应该没有服务
  heartbeatInterval: 5000
};

console.log('开始测试WebSocket自动重连功能...');
console.log('配置: { token: "***", wsEndpoint:', config.wsEndpoint + ',', 'heartbeatInterval:', config.heartbeatInterval, '}');
console.log('目标服务器:', config.wsEndpoint);
console.log('预期重连间隔: 5秒');
console.log('=' .repeat(60));

// 创建连接管理器
const connectionManager = new ConnectionManager(config);

// 记录重连次数和时间
let reconnectCount = 0;
let lastReconnectTime = Date.now();

// 监听消息（这里主要是为了测试连接状态）
connectionManager.onMessage((message) => {
  console.log('收到消息:', message);
});

// 尝试连接
console.log('尝试第一次连接...');
connectionManager.connect()
  .then(result => {
    console.log('连接结果:', result);
  })
  .catch(error => {
    console.log('连接失败:', error);
  });

// 监控重连行为
setInterval(() => {
  const currentTime = Date.now();
  const elapsed = (currentTime - lastReconnectTime) / 1000;
  
  console.log(`\n监控状态:`);
  console.log(`当前时间: ${new Date().toLocaleTimeString()}`);
  console.log(`连接状态: ${connectionManager.isConnectionAlive() ? '已连接' : '未连接'}`);
  console.log(`重连次数: ${reconnectCount}`);
  console.log(`上次重连后经过: ${elapsed.toFixed(1)}秒`);
  
  // 检查是否需要强制断开连接来测试重连
  if (connectionManager.isConnectionAlive()) {
    console.log('连接已建立，强制断开以测试重连...');
    connectionManager.disconnect();
    lastReconnectTime = Date.now();
  }
  
}, 10000); // 每10秒检查一次

// 捕获进程终止信号
process.on('SIGINT', () => {
  console.log('\n测试结束，清理资源...');
  connectionManager.disconnect();
  process.exit(0);
});

console.log('测试脚本已启动，按 Ctrl+C 退出');
console.log('=' .repeat(60));
