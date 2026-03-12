import http from 'http';

const server = http.createServer((req, res) => {
  console.log(`[${new Date().toLocaleTimeString()}] Received HTTP request: ${req.method} ${req.url}`);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain');
  res.end('HTTP 200 OK');
});

server.listen(8080, () => {
  console.log(`[${new Date().toLocaleTimeString()}] HTTP server running on http://localhost:8080`);
  console.log('This server returns HTTP 200 for all requests');
  console.log('WebSocket clients will receive HTTP 200 instead of WebSocket handshake');
});

server.on('error', (error) => {
  console.error(`[${new Date().toLocaleTimeString()}] Server error:`, error);
});