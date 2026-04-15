import type { AiModel } from "@/types/chat";

// Central model catalog for UI and server routing.
// Keep this file as the single source of truth.
export const chatModels: AiModel[] = [
  {
    id: "anthropic:claude-sonnet-4-5",
    name: "Claude Sonnet 4.5",
    provider: "anthropic",
    providerModel: "claude-sonnet-4-5",
    tier: "balanced",
  },
  {
    id: "anthropic:claude-opus-4-1",
    name: "Claude Opus 4.1",
    provider: "anthropic",
    providerModel: "claude-opus-4-1",
    tier: "deep",
  },
  {
    id: "mock:freedom-mock-v1",
    name: "Freedom Mock v1",
    provider: "mock",
    providerModel: "freedom-mock-v1",
    tier: "fast",
  },
];

export const defaultChatModelId = chatModels[0]?.id ?? "mock:freedom-mock-v1";
