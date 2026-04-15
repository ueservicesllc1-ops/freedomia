"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createChatEngine } from "@/lib/chat/chat-engine";
import { isSupportedModel } from "@/lib/chat/model-routing";
import { defaultChatModelId } from "@/lib/chat/provider-config";
import {
  loadChatState,
  saveChatState,
  type PersistedChatState,
} from "@/lib/chat/persistence";
import {
  mockConversationMessages,
  mockConversations,
} from "@/mocks/chat";
import type { ChatContextPayload, ChatMessage, ChatState, Conversation } from "@/types/chat";

const ChatContext = createContext<ChatState | undefined>(undefined);
const chatEngine = createChatEngine();

function getNowTimeLabel() {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitialState(): PersistedChatState {
  return {
    conversations: mockConversations,
    activeConversationId: mockConversations[0]?.id ?? null,
    messageMap: mockConversationMessages,
  };
}

function loadInitialState(): PersistedChatState {
  const persisted = loadChatState();
  if (!persisted) {
    return getInitialState();
  }

  return {
    ...persisted,
    conversations: persisted.conversations.map((conversation) => ({
      ...conversation,
      modelId: isSupportedModel(conversation.modelId)
        ? conversation.modelId
        : defaultChatModelId,
    })),
  };
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const initialState = useMemo(() => loadInitialState(), []);
  const [conversations, setConversations] = useState<Conversation[]>(
    initialState.conversations,
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    initialState.activeConversationId,
  );
  const [messageMap, setMessageMap] = useState<Record<string, ChatMessage[]>>(
    initialState.messageMap,
  );
  const [isResponding, setIsResponding] = useState(false);

  useEffect(() => {
    saveChatState({
      conversations,
      activeConversationId,
      messageMap,
    });
  }, [conversations, activeConversationId, messageMap]);

  const getActiveMessages = useCallback(() => {
    if (!activeConversationId) return [];
    return messageMap[activeConversationId] ?? [];
  }, [activeConversationId, messageMap]);

  const getActiveConversation = useCallback(() => {
    if (!activeConversationId) return null;
    return conversations.find((item) => item.id === activeConversationId) ?? null;
  }, [activeConversationId, conversations]);

  const selectConversation = useCallback((conversationId: string) => {
    setActiveConversationId(conversationId);
  }, []);

  const createConversation = useCallback(() => {
    const modelId = defaultChatModelId;
    const newConversation: Conversation = {
      id: `conv-${Date.now()}`,
      title: "New conversation",
      agentId: "dev-agent",
      modelId,
      createdAt: "now",
      updatedAt: "now",
      preview: "Start a new chat",
    };

    setConversations((prev) => [newConversation, ...prev]);
    setMessageMap((prev) => ({
      ...prev,
      [newConversation.id]: [],
    }));
    setActiveConversationId(newConversation.id);
  }, []);

  const setConversationAgent = useCallback(
    (agentId: string) => {
      if (!activeConversationId) return;
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === activeConversationId ? { ...conversation, agentId } : conversation,
        ),
      );
    },
    [activeConversationId],
  );

  const setConversationModel = useCallback(
    (modelId: string) => {
      if (!activeConversationId) return;
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === activeConversationId ? { ...conversation, modelId } : conversation,
        ),
      );
    },
    [activeConversationId],
  );

  const sendMessage = useCallback(
    async (content: string, context?: ChatContextPayload) => {
      const clean = content.trim();
      if (!clean || !activeConversationId || isResponding) return;
      const currentConversation = conversations.find(
        (conversation) => conversation.id === activeConversationId,
      );
      if (!currentConversation) return;

      const userMessage: ChatMessage = {
        id: `msg-${Date.now()}-u`,
        role: "user",
        content: clean,
        timestamp: getNowTimeLabel(),
      };

      setMessageMap((prev) => ({
        ...prev,
        [activeConversationId]: [...(prev[activeConversationId] ?? []), userMessage],
      }));

      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === activeConversationId
            ? {
                ...conversation,
                title:
                  conversation.title === "New conversation"
                    ? clean.slice(0, 42)
                    : conversation.title,
                preview: clean.slice(0, 120),
                updatedAt: "now",
              }
            : conversation,
        ),
      );

      setIsResponding(true);
      const assistantMessageId = `msg-${Date.now()}-a`;
      const assistantPlaceholder: ChatMessage = {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        timestamp: getNowTimeLabel(),
        state: "streaming",
      };

      setMessageMap((prev) => ({
        ...prev,
        [activeConversationId]: [...(prev[activeConversationId] ?? []), assistantPlaceholder],
      }));

      const priorHistory = messageMap[activeConversationId] ?? [];

      const finalText = await chatEngine.streamChatResponse({
        prompt: clean,
        agentId: currentConversation.agentId,
        modelId: currentConversation.modelId,
        conversation: currentConversation,
        history: priorHistory,
        context,
        onDelta: (text) => {
          setMessageMap((prev) => ({
            ...prev,
            [activeConversationId]: (prev[activeConversationId] ?? []).map((message) =>
              message.id === assistantMessageId
                ? {
                    ...message,
                    content: text,
                    state: "streaming" as const,
                  }
                : message,
            ),
          }));
        },
      });

      setMessageMap((prev) => ({
        ...prev,
        [activeConversationId]: (prev[activeConversationId] ?? []).map((message) =>
          message.id === assistantMessageId
            ? {
                ...message,
                content: finalText,
                state: "complete" as const,
              }
            : message,
        ),
      }));

      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === activeConversationId
            ? {
                ...conversation,
                preview: finalText.slice(0, 120),
                updatedAt: "now",
              }
            : conversation,
        ),
      );
      setIsResponding(false);
    },
    [activeConversationId, conversations, isResponding, messageMap],
  );

  const value = useMemo(
    () => ({
      conversations,
      activeConversationId,
      isResponding,
      getActiveConversation,
      getActiveMessages,
      selectConversation,
      createConversation,
      setConversationAgent,
      setConversationModel,
      sendMessage,
    }),
    [
      conversations,
      activeConversationId,
      isResponding,
      getActiveConversation,
      getActiveMessages,
      selectConversation,
      createConversation,
      setConversationAgent,
      setConversationModel,
      sendMessage,
    ],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChatStore() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChatStore must be used within ChatProvider");
  }

  return context;
}
