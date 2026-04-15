"use client";

import { useChatStore } from "@/store/chat-store";

export function useActiveChat() {
  const store = useChatStore();
  const conversation = store.getActiveConversation();
  const messages = store.getActiveMessages();

  return {
    ...store,
    activeConversation: conversation,
    activeMessages: messages,
  };
}
