import type { AiModel, ChatMessage, Conversation } from "@/types/chat";
import { chatModels } from "@/lib/chat/provider-config";

export const mockModels: AiModel[] = chatModels;

export const mockConversations: Conversation[] = [
  {
    id: "conv-1",
    title: "SaaS onboarding flow refactor",
    agentId: "dev-agent",
    modelId: "anthropic:claude-sonnet-4-5",
    createdAt: "Today",
    updatedAt: "2m ago",
    preview: "Let's split the onboarding flow into feature modules and shared state.",
  },
  {
    id: "conv-2",
    title: "Landing page copy iteration",
    agentId: "ui-agent",
    modelId: "anthropic:claude-sonnet-4-5",
    createdAt: "Today",
    updatedAt: "1h ago",
    preview: "Drafting hero variants with stronger B2B value proposition.",
  },
  {
    id: "conv-3",
    title: "Client proposal outline",
    agentId: "business-agent",
    modelId: "anthropic:claude-opus-4-1",
    createdAt: "Today",
    updatedAt: "4h ago",
    preview: "Created a 3-section proposal with milestones and pricing blocks.",
  },
];

export const mockMessages: ChatMessage[] = [
  {
    id: "msg-1",
    role: "user",
    content:
      "I need a clean architecture for a multi-agent SaaS app where we can add auth and billing later.",
    timestamp: "10:11",
  },
  {
    id: "msg-2",
    role: "assistant",
    content:
      "Start with domain-oriented folders: app routes, shared UI components, typed mocks, and a light state layer. Keep API routes isolated so you can swap providers without touching UI.",
    timestamp: "10:12",
  },
  {
    id: "msg-3",
    role: "user",
    content: "Great. Give me the minimum components to keep the chat UI scalable.",
    timestamp: "10:13",
  },
  {
    id: "msg-4",
    role: "assistant",
    content:
      "Use separate components for message bubble, chat input, model selector, agent selector, and conversation list item. This keeps UI reusable across dashboard and chat modules.",
    timestamp: "10:14",
  },
];

export const mockConversationMessages: Record<string, ChatMessage[]> = {
  "conv-1": mockMessages,
  "conv-2": [
    {
      id: "msg-5",
      role: "user",
      content: "Give me three hero copy variations for a B2B AI product.",
      timestamp: "09:22",
    },
    {
      id: "msg-6",
      role: "assistant",
      content:
        "Here are three variants focused on speed, reliability and measurable ROI for teams.",
      timestamp: "09:23",
    },
  ],
  "conv-3": [
    {
      id: "msg-7",
      role: "user",
      content: "Draft a short proposal structure for a six-week implementation.",
      timestamp: "08:40",
    },
    {
      id: "msg-8",
      role: "assistant",
      content:
        "I prepared a concise structure with scope, timeline, milestones and commercial terms.",
      timestamp: "08:41",
    },
  ],
};
