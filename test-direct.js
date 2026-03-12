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
    text: 'Hello OpenClaw! How are you?',
    from: 'test-client',
    to: 'server'
  };
  
  console.log('Sending test message:', testMessage);
  ws.send(JSON.stringify(testMessage));
});

ws.on('message', (data) => {
  console.log('Received message:', data.toString());
  try {
    const message = JSON.parse(data.toString());
    console.log('Parsed message:', message);
    
    // 如果是agent的回复，打印出来
    if (message.text && message.from === 'server' && !message.text.startsWith('Server received:')) {
      console.log('\n=== AGENT RESPONSE ===');
      console.log('Agent said:', message.text);
      console.log('=====================');
    }
  } catch (error) {
    console.error('Error parsing message:', error);
  }
});

ws.on('close', () => {
  console.log('Connection closed');
});

ws.on('error', (error) => {
  console.error('WebSocket error:', error);
});

// 10秒后关闭连接
setTimeout(() => {
  ws.close();
  console.log('Test completed');
}, 10000);