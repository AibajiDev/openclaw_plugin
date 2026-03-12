/**
 * OpenClaw WebSocket 通道插件
 *
 * 功能：
 * - 📨 消息收发（WebSocket）
 * - 🔒 Token 认证（Header）
 * - 🔄 实时通信
 *
 * 安装：
 *   openclaw plugins install .
 *
 * 配置：
 *   openclaw onboard openclaw-websocket-channel
 */

import SimpleIMChannelAdapter from './adapter';
import { SimpleIMChannelConfig, ResolvedSimpleIMAccount, ChannelPlugin, PluginApi, PluginRuntime } from './types';

// 全局运行时变量
let runtime: PluginRuntime | null = null;

// 设置运行时
export function setSimpleIMRuntime(next: PluginRuntime) {
  runtime = next;
  console.log('WebSocket channel runtime set successfully');
}

// 获取OpenClaw运行时
function getOpenClawRuntime() {
  if (runtime) {
    console.log('Using registered OpenClaw runtime');
    return runtime;
  }
  
  // 尝试直接使用OpenClaw的API作为备选方案
  try {
    // 检查是否在OpenClaw环境中
    if (typeof global !== 'undefined' && (global as any).openclaw) {
      const openclaw = (global as any).openclaw;
      const runtime = openclaw.runtime || openclaw.getRuntime?.();
      if (runtime) {
        console.log('Using OpenClaw global runtime');
        return runtime;
      }
    }
    if (typeof window !== 'undefined' && (window as any).openclaw) {
      const openclaw = (window as any).openclaw;
      const runtime = openclaw.runtime || openclaw.getRuntime?.();
      if (runtime) {
        console.log('Using OpenClaw browser runtime');
        return runtime;
      }
    }
    if (typeof globalThis !== 'undefined' && (globalThis as any).openclaw) {
      const openclaw = (globalThis as any).openclaw;
      const runtime = openclaw.runtime || openclaw.getRuntime?.();
      if (runtime) {
        console.log('Using OpenClaw globalThis runtime');
        return runtime;
      }
    }
    
    // 尝试导入OpenClaw模块（Node.js环境）
    if (typeof require !== 'undefined') {
      try {
        const openclaw = require('openclaw');
        const runtime = openclaw.runtime || openclaw.getRuntime?.();
        if (runtime) {
          console.log('Using OpenClaw Node.js runtime');
          return runtime;
        }
      } catch (error) {
        console.log('OpenClaw module not found, trying other methods');
      }
    }
  } catch (error) {
    console.log('Error getting OpenClaw runtime:', (error as Error).message);
  }
  
  // 没有找到运行时，返回undefined
  console.log('No OpenClaw runtime found');
  return undefined;
}

// 真实运行时检查函数
function isRealRuntime(runtime: any): boolean {
  return !!runtime?.channel?.reply?.dispatchReplyFromConfig;
}

const CHANNEL_ID = 'openclaw-websocket-channel';
const CHANNEL_LABEL = 'WebSocket Channel';
const CHANNEL_BLURB = 'OpenClaw channel plugin with WebSocket transport and token-based authentication';

// 辅助函数：获取插件配置
function getSimpleIMConfig(cfg: any): SimpleIMChannelConfig {
  return cfg && cfg.channels && cfg.channels[CHANNEL_ID] || {};
}

// 辅助函数：获取账户ID列表
function listSimpleIMAccountIds(cfg: any): string[] {
  try {
    const config = getSimpleIMConfig(cfg);
    if (config.userId) {
      return [config.userId];
    }
    return ['default'];
  } catch (error) {
    console.error('Error in listSimpleIMAccountIds:', error);
    return ['default'];
  }
}

// 辅助函数：解析账户
function resolveSimpleIMAccount(cfg: any, accountId?: string): ResolvedSimpleIMAccount {
  try {
    const config = getSimpleIMConfig(cfg);
    return {
      accountId: accountId || config.userId || 'default',
      userId: config.userId || 'default',
      token: config.token || '',
      wsEndpoint: config.wsEndpoint || '',
      heartbeatInterval: config.heartbeatInterval || 30000,
      config: config
    };
  } catch (error) {
    console.error('Error in resolveSimpleIMAccount:', error);
    return {
      accountId: accountId || 'default',
      userId: 'default',
      token: '',
      wsEndpoint: '',
      heartbeatInterval: 30000,
      config: {
        token: '',
        wsEndpoint: ''
      }
    };
  }
}

// Onboarding 适配器
const simpleIMOnboardingAdapter = {
  channel: CHANNEL_ID,

  getStatus: async function({ cfg }: { cfg: any }) {
    const simpleIMCfg = getSimpleIMConfig(cfg);
    const configured = !!(simpleIMCfg?.token && simpleIMCfg?.wsEndpoint);
    return {
      channel: CHANNEL_ID,
      configured,
      statusLines: [`WebSocket Channel: ${configured ? "configured ✓" : "needs token & WebSocket endpoint"}`],
      selectionHint: configured ? "configured" : "needs configuration"
    };
  },

  configure: async function(ctx: any) {
    const { cfg, prompter } = ctx;
    let next = cfg;
    const currentCfg = getSimpleIMConfig(cfg);
    const hasToken = !!currentCfg?.token;
    const hasWsEndpoint = !!currentCfg?.wsEndpoint;

    await prompter.note(
      [
        "📖 WebSocket Channel 插件配置",
        "",
        "1) 输入 WebSocket 服务器的 URL",
        "2) 输入用于认证的 token（将在 Header 中发送）",
        "3) 可选：设置用户 ID 和心跳间隔",
        "",
        "示例 WebSocket URL: wss://your-server.com/ws"
      ].join("\n"),
      "配置向导"
    );

    let token: string | null = null;
    let wsEndpoint: string | null = null;
    let userId: string | null = null;
    let heartbeatInterval: number | null = null;

    if (hasToken) {
      const keep = await prompter.confirm({
        message: `Token 已配置，是否保留？`,
        initialValue: true
      });
      if (!keep) {
        token = String(
          await prompter.text({
            message: "请输入认证 Token",
            validate: (v: string) => (v?.trim() ? undefined : "必填")
          })
        ).trim();
      }
    } else {
      token = String(
        await prompter.text({
          message: "请输入认证 Token",
          validate: (v: string) => (v?.trim() ? undefined : "必填")
        })
      ).trim();
    }

    if (hasWsEndpoint) {
      const keep = await prompter.confirm({
        message: `WebSocket 端点已配置，是否保留？`,
        initialValue: true
      });
      if (!keep) {
        wsEndpoint = String(
          await prompter.text({
            message: "请输入 WebSocket 端点 URL",
            validate: (v: string) => (v?.trim() ? undefined : "必填")
          })
        ).trim();
      }
    } else {
      wsEndpoint = String(
        await prompter.text({
          message: "请输入 WebSocket 端点 URL",
          validate: (v: string) => (v?.trim() ? undefined : "必填")
        })
      ).trim();
    }

    // 可选配置
    if (currentCfg?.userId) {
      const keep = await prompter.confirm({
        message: `用户 ID 已配置为 ${currentCfg.userId}，是否保留？`,
        initialValue: true
      });
      if (!keep) {
        userId = String(
          await prompter.text({
            message: "请输入用户 ID (可选，默认为 'default')",
            initialValue: "default"
          })
        ).trim();
      }
    } else {
      userId = String(
        await prompter.text({
          message: "请输入用户 ID (可选，默认为 'default')",
          initialValue: "default"
        })
      ).trim();
    }

    if (currentCfg?.heartbeatInterval) {
      const keep = await prompter.confirm({
        message: `心跳间隔已配置为 ${currentCfg.heartbeatInterval}ms，是否保留？`,
        initialValue: true
      });
      if (!keep) {
        heartbeatInterval = parseInt(
          await prompter.text({
            message: "请输入心跳间隔 (毫秒，可选，默认为 30000)",
            initialValue: "30000"
          }), 10
        ) || 30000;
      }
    } else {
      heartbeatInterval = parseInt(
        await prompter.text({
          message: "请输入心跳间隔 (毫秒，可选，默认为 30000)",
          initialValue: "30000"
        }), 10
      ) || 30000;
    }

    next = {
      ...next,
      channels: {
        ...(next.channels || {}),
        [CHANNEL_ID]: {
          ...currentCfg,
          enabled: true,
          ...(token ? { token } : {}),
          ...(wsEndpoint ? { wsEndpoint } : {}),
          ...(userId ? { userId } : {}),
          ...(heartbeatInterval ? { heartbeatInterval } : {})
        }
      }
    };

    return { cfg: next, accountId: userId || currentCfg?.userId || 'default' };
  },

  disable: function(cfg: any) {
    return {
      ...cfg,
      channels: {
        ...(cfg.channels || {}),
        [CHANNEL_ID]: { ...(cfg.channels?.[CHANNEL_ID] || {}), enabled: false }
      }
    };
  }
};

// 消息动作适配器
const simpleIMMessageActions = {
  listActions: () => [
    { action: "send", description: "发送消息", params: ["target", "message"] },
    { action: "send_receipt", description: "发送消息回执", params: ["target", "messageId"] }
  ],

  extractToolSend: (ctx: any) => ({
    to: ctx.target,
    text: ctx.message,
  }),

  extractToolSendReceipt: (ctx: any) => ({
    to: ctx.target,
    messageId: ctx.messageId,
    type: 'received'
  }),

  handleAction: async (ctx: any) => {
    try {
      const adapter = new SimpleIMChannelAdapter(ctx.account.config);
      let result;
      
      if (ctx.action === 'send') {
        result = await adapter.sendMessage({
          to: ctx.target,
          text: ctx.message,
          type: 'text',
          conversation_id: ctx.conversation_id
        });
      } else if (ctx.action === 'send_receipt') {
        result = await adapter.sendMessage({
          to: ctx.target,
          text: '',
          type: 'received',
          conversation_id: ctx.conversation_id
        });
      } else {
        return { ok: false, error: new Error(`Unknown action: ${ctx.action}`) };
      }
      
      return { ok: result.success, error: result.error ? new Error(result.error) : undefined };
    } catch (error) {
      console.error('Error in handleAction:', error);
      return { ok: false, error: error as Error };
    }
  }
};

// 主通道插件对象
export const simpleIMPlugin: ChannelPlugin<ResolvedSimpleIMAccount> = {
  id: CHANNEL_ID,

  meta: {
    id: CHANNEL_ID,
    label: CHANNEL_LABEL,
    selectionLabel: CHANNEL_LABEL,
    docsPath: '',
    blurb: CHANNEL_BLURB
  },

  capabilities: {
    chatTypes: ['direct', 'group'],
    reactions: false,
    reply: true,
    media: false
  },

  onboarding: simpleIMOnboardingAdapter,
  actions: simpleIMMessageActions,

  agentTools: ({ cfg }): any[] => {
    const account = resolveSimpleIMAccount(cfg, 'default');
    if (!account) return [];

    return [
      {
        label: CHANNEL_LABEL,
        name: 'websocketChannel',
        description: 'WebSocket channel operations',
        parameters: {
          type: 'object',
          properties: {
            action: {
              type: 'string',
              enum: ['send', 'send_receipt'],
              description: 'The action to perform'
            },
            target: {
              type: 'string',
              description: 'The target to send the message to'
            },
            message: {
              type: 'string',
              description: 'The message content (required for send action)'
            },
            messageId: {
              type: 'string',
              description: 'The ID of the message to acknowledge (required for send_receipt action)'
            }
          },
          required: ['action', 'target']
        },
        execute: async (_toolCallId: string, args: Record<string, unknown>, _signal?: AbortSignal) => {
          try {
            const action = args.action as string;
            const target = args.target as string;
            const message = args.message as string;
            const messageId = args.messageId as string;

            const adapter = new SimpleIMChannelAdapter(account.config);
            let result;

            if (action === 'send') {
              result = await adapter.sendMessage({
                to: target,
                text: message,
                type: 'text',
                from: 'openclaw',
                conversation_id: typeof args.conversation_id === 'string' ? args.conversation_id : undefined
              });
            } else if (action === 'send_receipt') {
              result = await adapter.sendMessage({
                to: target,
                text: '',
                type: 'received',
                from: 'openclaw',
                conversation_id: typeof args.conversation_id === 'string' ? args.conversation_id : undefined
              });
            } else {
              return {
                content: [{ type: 'text', text: `❌ Unknown action: ${action}` }],
                details: { ok: false, error: `Unknown action: ${action}` }
              };
            }

            if (result.success) {
              return {
                content: [{ type: 'text', text: `✅ ${action} successful` }],
                details: { ok: true }
              };
            } else {
              return {
                content: [{ type: 'text', text: `❌ ${action} failed: ${result.error}` }],
                details: { ok: false, error: result.error }
              };
            }
          } catch (error) {
            const errorMsg = error instanceof Error ? error.message : String(error);
            return {
              content: [{ type: 'text', text: `❌ Error: ${errorMsg}` }],
              details: { ok: false, error: errorMsg }
            };
          }
        }
      }
    ];
  },

  config: {
    listAccountIds: (cfg) => listSimpleIMAccountIds(cfg),
    resolveAccount: (cfg, accountId) => resolveSimpleIMAccount(cfg, accountId),

    isConfigured: async (account, _cfg) => !!(account.token && account.wsEndpoint)
  },

  outbound: {
    deliveryMode: 'gateway',
    textChunkLimit: 4000,

    sendText: async (ctx) => {
      try {
        const adapter = new SimpleIMChannelAdapter(ctx.account.config);
        const result = await adapter.sendMessage({
          to: ctx.to,
          text: ctx.text,
          type: 'text',
          from: 'openclaw',
          conversation_id: ctx.conversation_id
        });
        return { ok: result.success, error: result.error ? new Error(result.error) : undefined };
      } catch (error) {
        console.error('Error in outbound.sendText:', error);
        return { ok: false, error: error as Error };
      }
    },

    sendMedia: async (ctx) => {
      try {
        const adapter = new SimpleIMChannelAdapter(ctx.account.config);
        const text = ctx.text ? ctx.text + '\n' + ctx.mediaUrl : ctx.mediaUrl || '';
        const result = await adapter.sendMessage({
          to: ctx.to,
          text: text,
          type: 'text',
          from: 'openclaw',
          conversation_id: ctx.conversation_id
        });
        return { ok: result.success, error: result.error ? new Error(result.error) : undefined };
      } catch (error) {
        console.error('Error in outbound.sendMedia:', error);
        return { ok: false, error: error as Error };
      }
    }
  },

  gateway: {
    startAccount: async (ctx) => {
      const adapter = new SimpleIMChannelAdapter(ctx.account.config);
      const account = ctx.account;
      const cfg = ctx.cfg;
      
      // 存储prompt消息的conversation_id，用于后续过滤回复
      const promptConversationIds = new Set<string>();
      
      // 开始监听消息
      await adapter.startListening(async (message) => {
        console.log('=== New Message Received ===');
        console.log('Raw message from WebSocket:', JSON.stringify(message, null, 2));
        
        // 检查是否是 prompt 消息
        if (message.type === 'prompt') {
          console.log('=== Received Prompt Message ===');
          console.log('Prompt from server:', message.text);
          
          // 生成或使用现有的conversation_id
          const conversationId = message.conversation_id || `prompt-${Date.now()}`;
          // 记录prompt消息的conversation_id
          promptConversationIds.add(conversationId);
          console.log('Added prompt conversation_id to filter list:', conversationId);
          
          // 构建 prompt 消息上下文
          const promptCtx = {
            From: message.from,
            Body: message.text,
            AccountId: account.accountId,
            Provider: CHANNEL_ID,
            Surface: CHANNEL_ID,
            SessionKey: `${CHANNEL_ID}:${account.accountId}:${message.from}`,
            To: message.to,
            ChatType: 'direct',
            MessageId: message.id || Date.now().toString(),
            ReplyToId: undefined,
            Mentions: undefined,
            conversation_id: conversationId,
            text: message.text
          };
          
          // 尝试获取真实的OpenClaw运行时
          const realRuntime = getOpenClawRuntime();
          
          // 使用OpenClaw的消息分发器处理 prompt 消息
          console.log('Dispatching prompt message to OpenClaw agent...');
          console.log('Prompt context:', JSON.stringify(promptCtx, null, 2));
          
          try {
            // 尝试使用真实的OpenClaw运行时
            const core = realRuntime;
            
            // 检查是否有真实的运行时
            if (!core || !isRealRuntime(core)) {
              console.error('No real OpenClaw runtime available for prompt');
              return;
            }
            
            // 解析agent路由
            let route;
            try {
              route = core.channel.routing.resolveAgentRoute({
                cfg,
                channel: CHANNEL_ID,
                accountId: account.accountId,
                peer: {
                  kind: 'direct',
                  id: message.from
                }
              });
              console.log('Resolved agent route for prompt:', JSON.stringify(route, null, 2));
            } catch (routeError) {
              console.error('Error resolving agent route for prompt:', (routeError as Error).message);
              // 使用默认路由
              route = {
                sessionKey: `${CHANNEL_ID}:${account.accountId}:${message.from}`,
                accountId: account.accountId,
                agent: 'default'
              };
              console.log('Using default route for prompt:', route);
            }
            
            // 构建消息体
            const promptBody = message.prompt || '';
            console.log('Prompt body for agent:', promptBody);
            
            // 构建完整的入站上下文
            let ctxPayload;
            try {
              ctxPayload = core.channel.reply.finalizeInboundContext({
                Body: promptBody,
                BodyForAgent: promptBody,
                RawBody: promptBody,
                CommandBody: promptBody,
                From: message.from,
                To: message.to || 'server',
                SessionKey: route.sessionKey,
                AccountId: route.accountId,
                ChatType: 'direct',
                SenderName: message.from,
                SenderId: message.from,
                Provider: CHANNEL_ID,
                Surface: CHANNEL_ID,
                MessageSid: message.id || Date.now().toString(),
                Timestamp: Date.now(),
                WasMentioned: true,
                CommandAuthorized: true,
                OriginatingChannel: CHANNEL_ID,
                OriginatingTo: message.to || 'server',
                prompt: message.prompt,
                conversation_id: conversationId
              });
              console.log('Finalized inbound context for prompt:', JSON.stringify(ctxPayload, null, 2));
            } catch (contextError) {
              console.error('Error finalizing inbound context for prompt:', (contextError as Error).message);
              // 使用简化的上下文
              ctxPayload = {
                Body: promptBody,
                BodyForAgent: promptBody,
                From: message.from,
                To: message.to || 'server',
                SessionKey: route.sessionKey,
                AccountId: route.accountId,
                ChatType: 'direct',
                MessageSid: message.id || Date.now().toString(),
                Timestamp: Date.now(),
                prompt: message.prompt,
                conversation_id: conversationId
              };
              console.log('Using simplified context for prompt:', ctxPayload);
            }
            
            // 使用与飞书插件相同的方法分发消息
            console.log('=== Prompt Dispatch Started ===');
            try {
              await core.channel.reply.dispatchReplyWithBufferedBlockDispatcher({
                ctx: promptCtx,
                cfg,
                dispatcherOptions: {
                  deliver: async (payload: { text?: string; mediaUrl?: string; mediaUrls?: string[] }) => {
                    console.log('=== Deliver Method Called for Prompt ===');
                    console.log('Deliver payload:', JSON.stringify(payload, null, 2));
                    const text = payload.text ?? '';
                    
                    // 发送回复消息
                    if (text) {
                      // 检查回复的conversation_id是否是prompt消息的conversation_id
                      if (promptConversationIds.has(conversationId)) {
                        console.log('Skipping prompt reply message (OpenClaw对prompt的响应):', text);
                        console.log('Prompt conversation_id found in filter list:', conversationId);
                        // 直接返回，不发送prompt相关的回复
                        return;
                      } else {
                        console.log('Sending reply to prompt from agent to:', message.from);
                        console.log('Reply text:', text);
                        console.log('Including conversation_id:', conversationId);
                        try {
                          const result = await adapter.sendMessage({
                            to: message.from,
                            text: text,
                            type: 'prompt_reply', // 对prompt的响应使用prompt_reply类型
                            from: 'openclaw',
                            conversation_id: conversationId
                          });
                          console.log('Reply to prompt sent successfully:', result);
                        } catch (error) {
                          console.error('Error sending reply to prompt:', (error as Error).message);
                        }
                      }
                    } else {
                      console.log('No text in payload, skipping reply to prompt');
                    }
                    console.log('=== Deliver Method Completed for Prompt ===');
                  }
                }
              });
              console.log('Prompt dispatched to agent successfully');
            } catch (dispatchError) {
              console.error('Error in dispatchReplyWithBufferedBlockDispatcher for prompt:', (dispatchError as Error).message);
            } finally {
              console.log('=== Prompt Dispatch Completed ===');
            }
          } catch (error) {
            console.error('Error dispatching prompt message to agent:', (error as Error).message);
          }
          
          return; // 处理完 prompt 消息后返回
        }
        
        // 确保消息有必要的字段
        if (!message.from || !message.text) {
          console.warn('Invalid message format, missing from or text field');
          return;
        }
        
        // 立即发送已收到的回执
        await adapter.sendMessage({
          to: message.from,
          text: '',
          type: 'received',
          from: 'openclaw',
          conversation_id: message.conversation_id
        });
        console.log('Sent received receipt from openclaw to:', message.from);
        
        // 保存conversation_id
          const conversationId = message.conversation_id;
          console.log('Received message with conversation_id:', conversationId);
          
          // 构建消息上下文
          const msgCtx = {
            From: message.from,
            Body: message.text || '',
            AccountId: account.accountId,
            Provider: CHANNEL_ID,
            Surface: CHANNEL_ID,
            SessionKey: `${CHANNEL_ID}:${account.accountId}:${message.from}`,
            To: message.to,
            ChatType: 'direct',
            MessageId: message.id || Date.now().toString(),
            ReplyToId: undefined,
            Mentions: undefined,
            conversation_id: conversationId
          };
        
        // 尝试获取真实的OpenClaw运行时
        const realRuntime = getOpenClawRuntime();
        console.log('Using OpenClaw runtime:', isRealRuntime(realRuntime) ? 'Real' : 'None');
        
        // 使用OpenClaw的消息分发器处理消息
        console.log('Dispatching message to OpenClaw agent...');
        console.log('Message context:', JSON.stringify(msgCtx, null, 2));
        
        try {
          // 尝试使用真实的OpenClaw运行时
          const core = realRuntime;
          
          // 检查是否有真实的运行时
          if (!core || !isRealRuntime(core)) {
            console.error('No real OpenClaw runtime available');
            // 只记录日志，不发送错误消息，避免循环
            return;
          }
          
          // 检查core对象的结构
          console.log('Core object structure:', Object.keys(core));
          if (core.channel) {
            console.log('Channel object structure:', Object.keys(core.channel));
            if (core.channel.routing) {
              console.log('Routing object structure:', Object.keys(core.channel.routing));
            }
            if (core.channel.reply) {
              console.log('Reply object structure:', Object.keys(core.channel.reply));
            }
          }
          
          // 解析agent路由
          let route;
          try {
            route = core.channel.routing.resolveAgentRoute({
              cfg,
              channel: CHANNEL_ID,
              accountId: account.accountId,
              peer: {
                kind: 'direct',
                id: message.from
              }
            });
            console.log('Resolved agent route:', JSON.stringify(route, null, 2));
          } catch (routeError) {
            console.error('Error resolving agent route:', (routeError as Error).message);
            console.error('Route error stack:', (routeError as Error).stack);
            // 使用默认路由
            route = {
              sessionKey: `${CHANNEL_ID}:${account.accountId}:${message.from}`,
              accountId: account.accountId,
              agent: 'default'
            };
            console.log('Using default route:', route);
          }
          
          // 构建消息体
          const messageBody = message.text || '';
          console.log('Message body for agent:', messageBody);
          
          // 构建完整的入站上下文
          let ctxPayload;
          try {
            ctxPayload = core.channel.reply.finalizeInboundContext({
              Body: messageBody,
              BodyForAgent: messageBody,
              RawBody: messageBody,
              CommandBody: messageBody,
              From: message.from,
              To: message.to || 'server',
              SessionKey: route.sessionKey,
              AccountId: route.accountId,
              ChatType: 'direct',
              SenderName: message.from,
              SenderId: message.from,
              Provider: CHANNEL_ID,
              Surface: CHANNEL_ID,
              MessageSid: message.id || Date.now().toString(),
              Timestamp: Date.now(),
              WasMentioned: true,
              CommandAuthorized: true,
              OriginatingChannel: CHANNEL_ID,
              OriginatingTo: message.to || 'server'
            });
            console.log('Finalized inbound context:', JSON.stringify(ctxPayload, null, 2));
          } catch (contextError) {
            console.error('Error finalizing inbound context:', (contextError as Error).message);
            // 使用简化的上下文
            ctxPayload = {
              Body: messageBody,
              BodyForAgent: messageBody,
              From: message.from,
              To: message.to || 'server',
              SessionKey: route.sessionKey,
              AccountId: route.accountId,
              ChatType: 'direct',
              MessageSid: message.id || Date.now().toString(),
              Timestamp: Date.now()
            };
            console.log('Using simplified context:', ctxPayload);
          }
          
          // 创建完整的回复分发器
          const dispatcher = {
            deliver: async (payload: { text?: string; mediaUrl?: string; mediaUrls?: string[] }) => {
              console.log('=== Deliver Method Called ===');
              console.log('Deliver payload:', JSON.stringify(payload, null, 2));
              const text = payload.text ?? '';
              
              // 发送回复消息
              if (text) {
                console.log('Sending reply from agent to:', message.from);
                console.log('Reply text:', text);
                console.log('Including conversation_id:', conversationId);
                try {
                  const result = await adapter.sendMessage({
                    to: message.from,
                    text: text,
                    type: 'text',
                    from: 'openclaw',
                    conversation_id: conversationId
                  });
                  console.log('Reply sent successfully:', result);
                } catch (error) {
                  console.error('Error sending reply:', (error as Error).message);
                  console.error('Reply error stack:', (error as Error).stack);
                }
              } else {
                console.log('No text in payload, skipping reply');
              }
              console.log('=== Deliver Method Completed ===');
            },
            // 其他必要的方法
            prepare: async () => {
              console.log('Dispatcher prepare called');
            },
            markAsIdle: () => {
              console.log('Dispatcher markAsIdle called');
            },
            markAsBusy: () => {
              console.log('Dispatcher markAsBusy called');
            },
            // 添加更多必要的方法
            deliverBlocks: async (blocks: any[]) => {
              console.log('Deliver blocks called with:', blocks);
              // 处理blocks格式的消息
              const text = blocks.map(block => {
                if (block.type === 'text') return block.text;
                return '';
              }).join('\n');
              
              if (text) {
                await adapter.sendMessage({
                  to: message.from,
                  text: text,
                  type: 'text',
                  from: 'openclaw',
                  conversation_id: conversationId
                });
              }
            },
            deliverChunk: async (chunk: { text: string }) => {
              console.log('Deliver chunk called with:', chunk);
              await adapter.sendMessage({
                to: message.from,
                text: chunk.text,
                type: 'text',
                from: 'openclaw',
                conversation_id: conversationId
              });
            }
          };
          
          // 使用与飞书插件相同的方法分发消息
          console.log('=== Message Dispatch Started ===');
          console.log('Calling dispatchReplyWithBufferedBlockDispatcher...');
          console.log('Dispatcher options:', Object.keys(dispatcher));
          console.log('Context payload:', JSON.stringify(msgCtx, null, 2));
          
          try {
            console.log('Before dispatchReplyWithBufferedBlockDispatcher call');
            await core.channel.reply.dispatchReplyWithBufferedBlockDispatcher({
              ctx: msgCtx,
              cfg,
              dispatcherOptions: {
                deliver: async (payload: { text?: string; mediaUrl?: string; mediaUrls?: string[] }) => {
                  console.log('=== Deliver Method Called ===');
                  console.log('Deliver payload:', JSON.stringify(payload, null, 2));
                  const text = payload.text ?? '';
                  
                  // 发送回复消息
                  if (text) {
                    console.log('Sending reply from agent to:', message.from);
                    console.log('Reply text:', text);
                    console.log('Including conversation_id:', conversationId);
                    try {
                      const result = await adapter.sendMessage({
                        to: message.from,
                        text: text,
                        type: 'text',
                        from: 'openclaw',
                        conversation_id: conversationId
                      });
                      console.log('Reply sent successfully:', result);
                    } catch (error) {
                      console.error('Error sending reply:', (error as Error).message);
                      console.error('Reply error stack:', (error as Error).stack);
                    }
                  } else {
                    console.log('No text in payload, skipping reply');
                  }
                  console.log('=== Deliver Method Completed ===');
                }
              }
            });
            console.log('After dispatchReplyWithBufferedBlockDispatcher call');
            console.log('Message dispatched to agent successfully');
          } catch (dispatchError) {
            console.error('Error in dispatchReplyWithBufferedBlockDispatcher:', (dispatchError as Error).message);
            console.error('Error stack:', (dispatchError as Error).stack);
            console.error('Error object:', JSON.stringify(dispatchError, Object.getOwnPropertyNames(dispatchError)));
          } finally {
            console.log('=== Message Dispatch Completed ===');
          }
        } catch (error) {
          console.error('Error dispatching message to agent:', (error as Error).message);
          console.error('Error stack:', (error as Error).stack);
          
          // 发送错误消息
          try {
            await adapter.sendMessage({
              to: message.from,
              text: 'Error processing message',
              type: 'text',
              conversation_id: conversationId
            });
          } catch (sendError) {
            console.error('Error sending error message:', (sendError as Error).message);
          }
        }
        console.log('=== Message Processing Completed ===');
      });
      
      // 保持通道活跃
      return new Promise((resolve) => {
        if (ctx.abortSignal) {
          ctx.abortSignal.addEventListener('abort', () => {
            adapter.disconnect();
            resolve();
          }, { once: true });
        }
      });
    }
  }
};

// 插件对象
export const plugin = {
  id: CHANNEL_ID,
  name: CHANNEL_LABEL,
  description: CHANNEL_BLURB,
  register: (api: PluginApi) => {
    console.log('WebSocket channel plugin registered');
    // 设置运行时
    setSimpleIMRuntime(api.runtime);
    api.registerChannel({ plugin: simpleIMPlugin });
  }
};

// 插件注册
export default plugin;



// 导出类型
export * from './types';

// 导出适配器
export { default as SimpleIMChannelAdapter } from './adapter';