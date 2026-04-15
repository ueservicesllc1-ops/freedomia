import type { ChatMessage } from "@/types/chat";
import { buildFullSystemPrompt } from "@/lib/server/chat/project-context";

type StreamEvent = {
  type?: string;
  delta?: { type?: string; text?: string };
};

export async function* streamAnthropicText(params: {
  apiKey: string;
  model: string;
  agentId: string;
  history: ChatMessage[];
  userMessage: string;
  maxTokens?: number;
  signal?: AbortSignal;
}): AsyncGenerator<string> {
  const system = await buildFullSystemPrompt(params.agentId);
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": params.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: params.model,
      max_tokens: params.maxTokens ?? 4096,
      stream: true,
      system,
      messages: [
        ...params.history.slice(-8).map((message) => ({
          role: message.role,
          content: message.content,
        })),
        { role: "user", content: params.userMessage },
      ],
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Anthropic stream failed: ${response.status} ${errText.slice(0, 200)}`);
  }

  if (!response.body) {
    throw new Error("Anthropic stream: empty body");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let carry = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    carry += decoder.decode(value, { stream: true });

    let boundary = carry.indexOf("\n\n");
    while (boundary !== -1) {
      const block = carry.slice(0, boundary);
      carry = carry.slice(boundary + 2);
      boundary = carry.indexOf("\n\n");

      const dataLine = block
        .split("\n")
        .find((line) => line.startsWith("data: "));
      if (!dataLine) continue;
      const jsonStr = dataLine.slice("data: ".length).trim();
      if (!jsonStr || jsonStr === "[DONE]") continue;

      let evt: StreamEvent;
      try {
        evt = JSON.parse(jsonStr) as StreamEvent;
      } catch {
        continue;
      }

      if (evt.type === "content_block_delta" && evt.delta?.type === "text_delta" && evt.delta.text) {
        yield evt.delta.text;
      }
    }
  }
}
