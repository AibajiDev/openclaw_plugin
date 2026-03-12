// 插件配置类型
export interface SimpleIMChannelConfig {
  enabled?: boolean;
  token: string;
  wsEndpoint: string;
  userId?: string;
  heartbeatInterval?: number;
}

// 解析后的账户类型
export interface ResolvedSimpleIMAccount {
  accountId: string;
  userId: string;
  token: string;
  wsEndpoint: string;
  heartbeatInterval: number;
  config: SimpleIMChannelConfig;
}

// 消息类型
export interface SimpleIMMessage {
  id?: string;
  from: string;
  to: string;
  text: string;
  type?: string;
  timestamp?: number;
  conversation_id?: string;
  prompt?: string; // 服务器传递的 prompt
}

// 发送消息请求
export interface SendMessageRequest {
  to: string;
  text: string;
  type: string;
  from?: string;
  conversation_id?: string;
}

// 发送消息响应
export interface SendMessageResponse {
  success: boolean;
  error?: string;
}

// 上下文类型
export interface Context {
  cfg: any;
  account: ResolvedSimpleIMAccount;
  target?: string;
  message?: string;
  mediaUrl?: string;
  chatId?: string;
  userId?: string;
  action?: string;
  card?: any;
  filePath?: string;
  fileName?: string;
  messageId?: string;
  targetChatId?: string;
  messageIds?: string[];
  userIds?: string[];
  description?: string;
  folderId?: string;
  fields?: any;
  recordId?: string;
  tableId?: string;
  appToken?: string;
  range?: string;
  values?: any;
  startIndex?: string;
  count?: string;
  style?: any;
  mergeType?: string;
  sortSpecs?: any;
  frozenRows?: string;
  frozenColumns?: string;
  find?: string;
  replace?: string;
  viewName?: string;
  viewType?: string;
  roleId?: string;
  memberId?: string;
  memberType?: string;
  tablePerm?: string;
  recPerm?: string;
  workflowId?: string;
  enabled?: boolean;
  spreadsheetToken?: string;
  sheetId?: string;
  calendarId?: string;
  eventId?: string;
  summary?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  taskId?: string;
  due?: string;
  tasklistId?: string;
  minutes?: string;
  dependencyTaskIds?: string[];
  dependencyType?: string;
  attachmentId?: string;
  spaceId?: string;
  nodeToken?: string;
  objType?: string;
  parentNodeToken?: string;
  title?: string;
  targetParentToken?: string;
  targetSpaceId?: string;
  memberRole?: string;
  query?: string;
  chatIds?: string[];
  docTypes?: string[];
  types?: string[];
  image?: string;
  audio?: string;
  format?: string;
  text?: string;
  targetLang?: string;
  sourceLang?: string;
  userMailboxId?: string;
  subject?: string;
  to?: string | any[];
  cc?: string | any[];
  bcc?: string | any[];
  bodyHtml?: string;
  bodyPlainText?: string;
  email?: string;
  name?: string;
  mailGroupId?: string;
  publicMailboxId?: string;
  departmentId?: string;
  fetchChild?: boolean;
  groupId?: string;
  members?: any[];
  approvalCode?: string;
  form?: string;
  instanceCode?: string;
  addSignUserIds?: string[];
  addSignType?: string;
  reason?: string;
  targetNodeId?: string;
  comment?: string;
  transferUserId?: string;
  topic?: string;
  taskStatus?: string;
  commentId?: string;
  mainKey?: string;
  aliases?: string[];
  richText?: string;
  repoId?: string;
  entityId?: string;
  draftId?: string;
}

// 通道插件接口
export interface ChannelPlugin<T> {
  id: string;
  meta: {
    id: string;
    label: string;
    selectionLabel: string;
    docsPath: string;
    blurb: string;
  };
  capabilities: {
    chatTypes: string[];
    reactions: boolean;
    reply: boolean;
    media: boolean;
  };
  onboarding: any;
  actions?: any;
  agentTools?: (params: { cfg: any }) => any[];
  config: {
    listAccountIds: (cfg: any) => string[];
    resolveAccount: (cfg: any, accountId?: string) => T;
    resolveTarget?: (account: T, targetId: string) => any;
    isConfigured: (account: T, cfg: any) => boolean | Promise<boolean>;
  };
  outbound: {
    deliveryMode: string;
    textChunkLimit: number;
    sendText: (ctx: any) => Promise<{ ok: boolean; error?: Error }>;
    sendMedia: (ctx: any) => Promise<{ ok: boolean; error?: Error }>;
  };
  gateway: {
    startAccount: (ctx: any) => Promise<void>;
  };
}

// 插件运行时接口
export interface PluginRuntime {
  channel: {
    reply: {
      dispatchReplyWithBufferedBlockDispatcher: (options: any) => Promise<void>;
    };
  };
  config?: any;
  logger?: any;
}

// 插件API接口
export interface PluginApi {
  registerChannel: (plugin: any) => void;
  registerCli?: (callback: any, options?: any) => void;
  config?: any;
  runtime: PluginRuntime;
  logger?: any;
}