import WebSocket from 'ws';

// 连接到WebSocket服务器
const ws = new WebSocket('ws://localhost:8080', {
  headers: {
    'Authorization': 'Bearer demo-token'
  }
});

ws.on('open', () => {
  console.log('Connected to WebSocket server');
  
  // 发送一条测试消息
  const conversationId = `conv-${Date.now()}`;
  const testMessage = {
    type: 'text',
    text: '你好，OpenClaw！',
    from: 'demo-user',
    to: 'server',
    id: `msg-${Date.now()}`,
    conversation_id: conversationId
  };
  console.log(`Sending message with conversation_id: ${conversationId}`);
  console.log('Sending message:', testMessage.text);
  ws.send(JSON.stringify(testMessage));
  
  // 等待agent回复
  console.log('Waiting for agent response...');
  // 10秒后关闭连接
  setTimeout(() => {
    console.log('Connection closed after waiting for response');
    ws.close();
  }, 10000);
});

ws.on('message', (data) => {
  // 只打印消息，不处理回执，避免循环
  console.log('Received message:', data.toString());
});

ws.on('close', () => {
  console.log('Connection closed');
});

ws.on('error', (error) => {
  console.error('WebSocket error:', error);
});
