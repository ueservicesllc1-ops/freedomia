import type { ChatProviderRequest, ChatProviderResponse } from "@/types/chat";

type OpenAiResponse = {
  output_text?: string;
};

export async function generateOpenAiResponse(
  request: ChatProviderRequest,
  apiKey: string,
  providerModel: string,
): Promise<ChatProviderResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: providerModel,
        input: request.prompt,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`OpenAI request failed with ${response.status}`);
    }

    const data = (await response.json()) as OpenAiResponse;
    const finalText = data.output_text?.trim();
    if (!finalText) {
      throw new Error("OpenAI returned empty output_text");
    }

    return {
      finalText,
      chunks: [{ text: finalText, done: true }],
    };
  } finally {
    clearTimeout(timeout);
  }
}
