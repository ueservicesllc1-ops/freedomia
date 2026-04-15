import { generateMockResponse } from "@/lib/chat/providers/mock-provider";
import type {
  ChatApiResponse,
  ChatProviderRequest,
  ChatProviderResponse,
} from "@/types/chat";

export type StreamChatParams = ChatProviderRequest & {
  onDelta: (accumulated: string) => void;
};

export type ChatEngine = {
  generateResponse: (request: ChatProviderRequest) => Promise<ChatProviderResponse>;
  streamChatResponse: (params: StreamChatParams) => Promise<string>;
};

function parseSseDataLines(buffer: string): { events: unknown[]; rest: string } {
  const events: unknown[] = [];
  let carry = buffer;
  let idx = carry.indexOf("\n\n");
  while (idx !== -1) {
    const block = carry.slice(0, idx);
    carry = carry.slice(idx + 2);
    const line = block.split("\n").find((l) => l.startsWith("data: "));
    if (line) {
      const jsonStr = line.slice("data: ".length).trim();
      if (jsonStr) {
        try {
          events.push(JSON.parse(jsonStr));
        } catch {
          // ignore malformed chunk
        }
      }
    }
    idx = carry.indexOf("\n\n");
  }
  return { events, rest: carry };
}

export function createChatEngine(): ChatEngine {
  async function generateResponse(
    request: ChatProviderRequest,
  ): Promise<ChatProviderResponse> {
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
  }

  async function streamChatResponse(params: StreamChatParams): Promise<string> {
      const { onDelta, ...request } = params;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 120_000);

      let accumulated = "";

      try {
        const response = await fetch("/api/chat/stream", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(request),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          if (process.env.NODE_ENV !== "production") {
            console.warn("chat stream failed, using non-streaming fallback");
          }
          const fallback = await generateResponse(request);
          accumulated = fallback.finalText;
          onDelta(accumulated);
          return accumulated;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let raw = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          raw += decoder.decode(value, { stream: true });
          const { events, rest } = parseSseDataLines(raw);
          raw = rest;
          for (const evt of events) {
            if (
              evt &&
              typeof evt === "object" &&
              "text" in evt &&
              typeof (evt as { text?: string }).text === "string"
            ) {
              accumulated += (evt as { text: string }).text;
              onDelta(accumulated);
            }
            if (
              evt &&
              typeof evt === "object" &&
              "error" in evt &&
              (evt as { error?: string }).error
            ) {
              throw new Error((evt as { error: string }).error);
            }
          }
        }

        const { events: tailEvents } = parseSseDataLines(raw + "\n\n");
        for (const evt of tailEvents) {
          if (
            evt &&
            typeof evt === "object" &&
            "text" in evt &&
            typeof (evt as { text?: string }).text === "string"
          ) {
            accumulated += (evt as { text: string }).text;
            onDelta(accumulated);
          }
        }

        if (!accumulated.trim()) {
          const fallback = await generateResponse(request);
          accumulated = fallback.finalText;
          onDelta(accumulated);
        }

        return accumulated;
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.warn("chat stream error, fallback", error);
        }
        const fallback = await generateResponse(request);
        accumulated = fallback.finalText;
        onDelta(accumulated);
        return accumulated;
      } finally {
        clearTimeout(timeout);
      }
  }

  return { generateResponse, streamChatResponse };
}
