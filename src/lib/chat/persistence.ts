import type { ChatMessage, Conversation } from "@/types/chat";

export type PersistedChatState = {
  conversations: Conversation[];
  activeConversationId: string | null;
  messageMap: Record<string, ChatMessage[]>;
};

const STORAGE_KEY = "freedom_ai_chat_state_v2";

export function loadChatState(): PersistedChatState | null {
  if (typeof window === "undefined") return null;

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as PersistedChatState;
  } catch {
    return null;
  }
}

export function saveChatState(state: PersistedChatState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
