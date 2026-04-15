import { chatModels } from "@/lib/chat/provider-config";
import type { AiModel } from "@/types/chat";

export function getModelConfig(modelId: string): AiModel | null {
  return chatModels.find((model) => model.id === modelId) ?? null;
}

export function isSupportedModel(modelId: string) {
  return Boolean(getModelConfig(modelId));
}
