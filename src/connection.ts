import WebSocket from 'ws';
import { SimpleIMChannelConfig, SimpleIMMessage, SendMessageRequest, SendMessageResponse } from './types';

class ConnectionManager {
  private config: SimpleIMChannelConfig;
  private ws: WebSocket | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private isConnected: boolean = false;
  private isReconnecting: boolean = false;
  private shouldReconnect: boolean = true;
  private messageHandlers: ((message: SimpleIMMessage) => void)[] = [];

  constructor(config: SimpleIMChannelConfig) {
    this.config = config;
  }

  private reconnect(): void {
    if (!this.shouldReconnect || this.isReconnecting) {
      return; // 已经在重连中，避免重复
    }
    
    if (this.isConnected) {
      this.isConnected = false;
      this.stopHeartbeat();
    }
    
    this.isReconnecting = true;
    
    // 尝试重新连接
    this.reconnectTimeout = setTimeout(() => {
      console.log('Attempting to reconnect...');
      this.connect().then(result => {
        this.isReconnecting = false;
        this.reconnectTimeout = null;
        if (result.success) {
          console.log('WebSocket reconnected successfully');
        } else {
          console.error('Failed to reconnect:', result.error);
          // 连接失败时再次尝试重连
          this.reconnect();
        }
      }).catch(error => {
        this.isReconnecting = false;
        this.reconnectTimeout = null;
        console.error('Error reconnecting:', error);
        // 连接错误时再次尝试重连
        this.reconnect();
      });
    }, 5000); // 5秒后尝试重新连接
  }

  connect(): Promise<{ success: boolean; error?: string }> {
    return new Promise((resolve, reject) => {
      try {
        this.shouldReconnect = true;

        // 构建WebSocket URL
        const url = this.config.wsEndpoint;
        
        // 创建WebSocket连接，通过header传递token
        this.ws = new WebSocket(url, {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': this.config.token
          }
        });

        this.ws.on('open', () => {
          console.log('WebSocket connected');
          this.isConnected = true;
          this.startHeartbeat();
          resolve({ success: true });
        });

        this.ws.on('message', (data) => {
          try {
            const message: SimpleIMMessage = JSON.parse(data.toString());
            this.messageHandlers.forEach(handler => {
              handler(message);
            });
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        });

        this.ws.on('close', () => {
          this.isConnected = false;
          this.stopHeartbeat();
          if (this.shouldReconnect) {
            console.log('WebSocket disconnected, attempting to reconnect...');
            this.reconnect();
          }
        });

        this.ws.on('error', (error) => {
          console.error('WebSocket error:', error);
          if (this.shouldReconnect) {
            this.reconnect();
          }
          reject({ success: false, error: error.message });
        });

      } catch (error) {
        console.error('Error connecting to WebSocket:', error);
        this.reconnect();
        reject({ success: false, error: (error as Error).message });
      }
    });
  }

  disconnect(): Promise<{ success: boolean }> {
    return new Promise((resolve) => {
      this.shouldReconnect = false;
      this.isReconnecting = false;
      this.stopHeartbeat();
      if (this.reconnectTimeout) {
        clearTimeout(this.reconnectTimeout);
        this.reconnectTimeout = null;
      }
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
      this.isConnected = false;
      resolve({ success: true });
    });
  }

  sendMessage(message: SendMessageRequest): Promise<SendMessageResponse> {
    return new Promise((resolve) => {
      if (this.isConnected && this.ws) {
        try {
          this.ws.send(JSON.stringify(message));
          resolve({ success: true });
        } catch (error) {
          console.error('Error sending message:', error);
          resolve({ success: false, error: (error as Error).message });
        }
      } else {
        resolve({ success: false, error: 'Not connected' });
      }
    });
  }

  sendHeartbeat(): void {
    if (this.isConnected && this.ws) {
      try {
        this.ws.send(JSON.stringify({ type: 'heartbeat' }));
      } catch (error) {
        console.error('Error sending heartbeat:', error);
      }
    }
  }

  startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat();
    }, this.config.heartbeatInterval || 30000);
  }

  stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  onMessage(handler: (message: SimpleIMMessage) => void): void {
    this.messageHandlers.push(handler);
  }

  isConnectionAlive(): boolean {
    return this.isConnected && this.ws !== null;
  }
}

export default ConnectionManager;