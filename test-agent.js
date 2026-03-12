import WebSocket from 'ws';

// 连接到WebSocket服务器
const ws = new WebSocket('ws://localhost:8080', {
  headers: {
    'Authorization': 'Bearer demo-token'
  }
});

let messageId = 0;

ws.on('open', () => {
  console.log('Connected to WebSocket server');
  
  // 发送多条测试消息
  const testMessages = [
    'Hello OpenClaw! How are you?',
    'What is the current date?',
    'Tell me a joke',
    'What can you do?'
  ];
  
  // 逐个发送消息，间隔2秒
  testMessages.forEach((message, index) => {
    setTimeout(() => {
      const msgId = ++messageId;
      const testMessage = {
        type: 'text',
        text: message,
        from: 'test-client',
        to: 'server',
        id: `msg-${msgId}`
      };
      
      console.log(`\n=== Sending message ${msgId} ===`);
      console.log('Message:', testMessage);
      ws.send(JSON.stringify(testMessage));
    }, index * 2000);
  });
});

ws.on('message', (data) => {
  console.log('\n=== Received message ===');
  console.log('Raw message:', data.toString());
  try {
    const message = JSON.parse(data.toString());
    console.log('Parsed message:', message);
    
    // 如果是agent的回复，打印出来
    if (message.text && message.from === 'server' && !message.text.startsWith('Server received:') && !message.text.startsWith('Welcome to the WebSocket server!') && !message.text.startsWith('Test message at')) {
      console.log('\n🎉 AGENT RESPONSE 🎉');
      console.log('Agent said:', message.text);
      console.log('=====================');
    }
  } catch (error) {
    console.error('Error parsing message:', error);
  }
});

ws.on('close', () => {
  console.log('\nConnection closed');
});

ws.on('error', (error) => {
  console.error('WebSocket error:', error);
});

// 20秒后关闭连接
setTimeout(() => {
  ws.close();
  console.log('\nTest completed');
}, 20000);