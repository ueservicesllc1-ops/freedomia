import { generateMockResponse } from "@/lib/chat/providers/mock-provider";
import type {
  ChatApiResponse,
  ChatProviderRequest,
  ChatProviderResponse,
} from "@/types/chat";

export type ChatEngine = {
  generateResponse: (request: ChatProviderRequest) => Promise<ChatProviderResponse>;
};

export function createChatEngine(): ChatEngine {
  return {
    async generateResponse(request) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        });

        const payload = (await response.json()) as ChatApiResponse;
        if (!response.ok || !payload.ok || !payload.data) {
          if (process.env.NODE_ENV !== "production") {
            console.warn("chat-engine fallback to mock", payload.error);
          }
          return generateMockResponse(request);
        }

        return payload.data;
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.warn("chat-engine network fallback to mock", error);
        }
        return generateMockResponse(request);
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}
