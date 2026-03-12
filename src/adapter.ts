import ConnectionManager from './connection';
import MessageHandler from './message';
import { SimpleIMChannelConfig, SimpleIMMessage, SendMessageRequest, SendMessageResponse } from './types';

class SimpleIMChannelAdapter {
  private config: SimpleIMChannelConfig;
  public onMessage: ((message: SimpleIMMessage) => Promise<void>) | null = null;
  
  private connectionManager: ConnectionManager;
  private messageHandler: MessageHandler;

  constructor(config: SimpleIMChannelConfig) {
    this.config = config;
    this.connectionManager = new ConnectionManager(config);
    this.messageHandler = new MessageHandler(this);
  }

  // 连接到IM服务
  async connect(): Promise<{ success: boolean; error?: string }> {
    try {
      // 先设置消息监听器，确保不会错过早期消息
      this.connectionManager.onMessage(async (message) => {
        await this.messageHandler.handleIncomingMessage(message);
      });
      
      const result = await this.connectionManager.connect();
      
      return result;
    } catch (error) {
      console.error('Connection failed:', error);
      return { success: false, error: (error as Error).message };
    }
  }

  // 断开连接
  async disconnect(): Promise<{ success: boolean }> {
    return this.connectionManager.disconnect();
  }

  // 发送消息
  async sendMessage(message: SendMessageRequest): Promise<SendMessageResponse> {
    return this.connectionManager.sendMessage(message);
  }

  // 开始监听消息
  async startListening(onMessage: (message: SimpleIMMessage) => Promise<void>): Promise<{ success: boolean }> {
    this.onMessage = onMessage;
    
    // 确保连接是活跃的
    if (!this.connectionManager.isConnectionAlive()) {
      await this.connect();
    }

    console.log('Started listening for messages');
    return { success: true };
  }

  // 获取连接状态
  getConnectionStatus(): { connected: boolean; lastHeartbeat: number } {
    return {
      connected: this.connectionManager.isConnectionAlive(),
      lastHeartbeat: Date.now()
    };
  }

  // 清理资源
  async cleanup(): Promise<void> {
    await this.disconnect();
    console.log('Resources cleaned up');
  }
}

export default SimpleIMChannelAdapter;