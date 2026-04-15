import { getServerEnv } from "@/lib/config/env";
import { getModelConfig } from "@/lib/chat/model-routing";
import { generateMockResponse } from "@/lib/chat/providers/mock-provider";
import { buildAugmentedUserPrompt } from "@/lib/server/chat/build-prompt-context";
import { generateAnthropicResponse } from "@/lib/server/chat/providers/anthropic-provider";
import { generateOpenAiResponse } from "@/lib/server/chat/providers/openai-provider";
import type { ChatApiResponse, ChatProviderRequest } from "@/types/chat";

export async function runServerChatEngine(
  request: ChatProviderRequest,
): Promise<ChatApiResponse> {
  const augmentedPrompt = await buildAugmentedUserPrompt(request);
  const requestWithPrompt: ChatProviderRequest = {
    ...request,
    prompt: augmentedPrompt,
  };

  const modelConfig = getModelConfig(request.modelId);
  if (!modelConfig) {
    return {
      ok: false,
      error: {
        code: "MODEL_NOT_SUPPORTED",
        message: `Model ${request.modelId} is not supported.`,
      },
    };
  }

  const env = getServerEnv();
  const provider = modelConfig.provider;

  try {
    if (provider === "openai") {
      if (!env.openaiApiKey) {
        const data = await generateMockResponse(requestWithPrompt);
        return {
          ok: true,
          data,
          meta: { provider: "mock", modelId: request.modelId, fallbackUsed: true },
        };
      }

      const data = await generateOpenAiResponse(
        requestWithPrompt,
        env.openaiApiKey,
        modelConfig.providerModel,
      );
      return {
        ok: true,
        data,
        meta: { provider: "openai", modelId: request.modelId, fallbackUsed: false },
      };
    }

    if (provider === "anthropic") {
      if (!env.anthropicApiKey) {
        const data = await generateMockResponse(requestWithPrompt);
        return {
          ok: true,
          data,
          meta: { provider: "mock", modelId: request.modelId, fallbackUsed: true },
        };
      }

      const data = await generateAnthropicResponse(
        requestWithPrompt,
        env.anthropicApiKey,
        modelConfig.providerModel,
      );
      return {
        ok: true,
        data,
        meta: { provider: "anthropic", modelId: request.modelId, fallbackUsed: false },
      };
    }

    const data = await generateMockResponse(requestWithPrompt);
    return {
      ok: true,
      data,
      meta: { provider: "mock", modelId: request.modelId, fallbackUsed: false },
    };
  } catch (error) {
    if (env.appEnv !== "production") {
      console.error("chat-engine provider error", error);
    }

    if (
      error instanceof Error &&
      error.name === "AbortError" &&
      env.appEnv !== "production"
    ) {
      console.warn("chat-engine provider timeout, using mock fallback");
    }

    const fallback = await generateMockResponse(requestWithPrompt);
    return {
      ok: true,
      data: fallback,
      meta: { provider: "mock", modelId: request.modelId, fallbackUsed: true },
    };
  }
}
