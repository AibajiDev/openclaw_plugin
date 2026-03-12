import { SimpleIMMessage, SendMessageResponse } from './types';
import SimpleIMChannelAdapter from './adapter';

class MessageHandler {
  private adapter: SimpleIMChannelAdapter;

  constructor(adapter: SimpleIMChannelAdapter) {
    this.adapter = adapter;
  }

  // 处理收到的消息
  async handleIncomingMessage(message: SimpleIMMessage): Promise<void> {
    try {
      console.log('Received message:', message);
      
      // 这里可以添加消息处理逻辑
      // 例如，解析消息内容，执行相应的操作等
      
      // 如果有onMessage回调，调用它
      if (this.adapter.onMessage) {
        await this.adapter.onMessage(message);
      }
    } catch (error) {
      console.error('Error handling incoming message:', error);
    }
  }

  // 发送消息
  async sendMessage(message: { to: string; text: string; type: string }): Promise<SendMessageResponse> {
    try {
      console.log('Sending message:', message);
      
      // 调用适配器的sendMessage方法
      const result = await this.adapter.sendMessage(message);
      return result;
    } catch (error) {
      console.error('Error sending message:', error);
      return { success: false, error: (error as Error).message };
    }
  }
}

export default MessageHandler;