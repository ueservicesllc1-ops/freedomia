import type { ChatProviderRequest, ChatProviderResponse } from "@/types/chat";
import {
  buildAgentSystemPrompt,
} from "@/lib/chat/agent-instructions";

type AnthropicTextBlock = {
  type: string;
  text?: string;
};

type AnthropicResponse = {
  content?: AnthropicTextBlock[];
};

function getAgentSystemPrompt(agentId: string) {
  return buildAgentSystemPrompt(agentId);
}

export async function generateAnthropicResponse(
  request: ChatProviderRequest,
  apiKey: string,
  providerModel: string,
): Promise<ChatProviderResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: providerModel,
        max_tokens: 600,
        system: getAgentSystemPrompt(request.agentId),
        messages: [
          ...request.history.slice(-8).map((message) => ({
            role: message.role,
            content: message.content,
          })),
          { role: "user", content: request.prompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Anthropic request failed with ${response.status}`);
    }

    const data = (await response.json()) as AnthropicResponse;
    const finalText = (data.content ?? [])
      .filter((item) => item.type === "text" && item.text)
      .map((item) => item.text)
      .join("\n")
      .trim();

    if (!finalText) {
      throw new Error("Anthropic returned empty content");
    }

    return {
      finalText,
      chunks: [{ text: finalText, done: true }],
    };
  } finally {
    clearTimeout(timeout);
  }
}
