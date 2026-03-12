import { WebSocketServer } from 'ws';

const port = Number(process.env.PORT || 8080);
const server = new WebSocketServer({ port });

// 时间戳函数
function timestamp() {
  return `[${new Date().toLocaleTimeString()}]`;
}

console.log(`${timestamp()} WebSocket test server running on ws://localhost:${port}`);

function readToken(req) {
  let token = req.headers['token'];
  if (Array.isArray(token)) {
    token = token[0];
  }

  if (!token && req.headers['authorization']) {
    const authHeader = Array.isArray(req.headers['authorization'])
      ? req.headers['authorization'][0]
      : req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    return authHeader;
  }

  return token;
}

server.on('connection', (ws, req) => {
  console.log(`${timestamp()} New connection established`);
  const token = readToken(req);
  
  if (!token) {
    console.log(`${timestamp()} No token provided, closing connection`);
    ws.close();
    return;
  }
  
  console.log(`${timestamp()} Connection authenticated`);
  
  // 发送欢迎消息
  const welcomeMessage = JSON.stringify({
    type: 'text',
    text: 'Connected to the OpenClaw WebSocket test server.',
    from: 'server',
    to: 'client'
  });
  console.log(`${timestamp()} Sending welcome message`);
  ws.send(welcomeMessage);
  
  ws.on('message', (message) => {
    console.log(`${timestamp()} Received raw message`);
    try {
      const data = JSON.parse(message);
      console.log(`${timestamp()} Parsed message type: ${data.type || 'unknown'}`);

      if (data.type === 'heartbeat') {
        return;
      }

      server.clients.forEach((client) => {
        if (client.readyState === 1 && client !== ws) {
          client.send(JSON.stringify(data));
        }
      });
    } catch (error) {
      console.error(`${timestamp()} Error processing message:`, error);
    }
  });
  
  ws.on('close', () => {
    console.log(`${timestamp()} Connection closed`);
  });
  
  ws.on('error', (error) => {
    console.error(`${timestamp()} WebSocket error:`, error);
  });
});

server.on('error', (error) => {
  console.error(`${timestamp()} Server error:`, error);
});