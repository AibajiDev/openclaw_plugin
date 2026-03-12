import WebSocket from 'ws';

// 连接到WebSocket服务器
const ws = new WebSocket('ws://localhost:8080', {
  headers: {
    'Authorization': 'Bearer demo-token'
  }
});

ws.on('open', () => {
  console.log('Connected to WebSocket server');
  
  // 发送测试消息
  const testMessage = {
    type: 'text',
    text: 'Hello OpenClaw from demo client',
    from: 'demo-client',
    to: 'client'
  };
  
  console.log('Sending test message:', testMessage);
  ws.send(JSON.stringify(testMessage));
});

ws.on('message', (data) => {
  console.log('Received message:', data.toString());
});

ws.on('close', () => {
  console.log('Connection closed');
});

ws.on('error', (error) => {
  console.error('WebSocket error:', error);
});

// 5秒后关闭连接
setTimeout(() => {
  ws.close();
}, 5000);
