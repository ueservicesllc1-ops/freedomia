export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
  state?: "complete" | "streaming";
};

export type Conversation = {
  id: string;
  title: string;
  agentId: string;
  modelId: string;
  createdAt: string;
  updatedAt: string;
  preview: string;
};

export type AiModel = {
  id: string;
  name: string;
  provider: "openai" | "anthropic" | "mock";
  providerModel: string;
  tier: "fast" | "balanced" | "deep";
};

/** Optional IDE context: server reads paths from disk and may attach a tree outline. */
export type ChatContextPayload = {
  /** Workspace-relative file paths (validated server-side). */
  attachedFilePaths?: string[];
  /** Include a summarized project tree for broad questions (@Codebase). */
  includeCodebase?: boolean;
};

export type ChatProviderRequest = {
  prompt: string;
  agentId: string;
  modelId: string;
  conversation: Conversation;
  history: ChatMessage[];
  context?: ChatContextPayload;
};

export type ChatProviderChunk = {
  text: string;
  done: boolean;
};

export type ChatProviderResponse = {
  finalText: string;
  chunks: ChatProviderChunk[];
};

export type ChatProviderErrorCode =
  | "VALIDATION_ERROR"
  | "PROVIDER_NOT_CONFIGURED"
  | "MODEL_NOT_SUPPORTED"
  | "PROVIDER_TIMEOUT"
  | "PROVIDER_NETWORK_ERROR"
  | "PROVIDER_BAD_RESPONSE"
  | "INTERNAL_ERROR";

export type ChatProviderError = {
  code: ChatProviderErrorCode;
  message: string;
  provider?: "openai" | "anthropic" | "mock";
};

export type ChatApiRequest = {
  prompt: string;
  agentId: string;
  modelId: string;
  conversation: Conversation;
  history: ChatMessage[];
  context?: ChatContextPayload;
};

export type ChatApiResponse = {
  ok: boolean;
  data?: ChatProviderResponse;
  error?: ChatProviderError;
  meta?: {
    provider: "openai" | "anthropic" | "mock";
    modelId: string;
    fallbackUsed: boolean;
  };
};

export type ChatState = {
  conversations: Conversation[];
  activeConversationId: string | null;
  isResponding: boolean;
  getActiveConversation: () => Conversation | null;
  getActiveMessages: () => ChatMessage[];
  selectConversation: (conversationId: string) => void;
  createConversation: () => void;
  setConversationAgent: (agentId: string) => void;
  setConversationModel: (modelId: string) => void;
  sendMessage: (content: string, context?: ChatContextPayload) => Promise<void>;
};
