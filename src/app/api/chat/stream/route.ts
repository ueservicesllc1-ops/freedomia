import { generateMockResponse } from "@/lib/chat/providers/mock-provider";
import { getModelConfig } from "@/lib/chat/model-routing";
import { getServerEnv } from "@/lib/config/env";
import { streamAnthropicText } from "@/lib/server/chat/anthropic-stream";
import { buildAugmentedUserPrompt } from "@/lib/server/chat/build-prompt-context";
import type { ChatApiRequest, ChatProviderRequest } from "@/types/chat";

function validateBody(body: ChatApiRequest | null): string | null {
  if (!body?.prompt?.trim()) return "Prompt is required.";
  if (!body?.conversation?.id) return "Conversation is required.";
  if (!body?.agentId || !body?.modelId) return "Agent and model are required.";
  return null;
}

export async function POST(request: Request) {
  let body: ChatApiRequest;
  try {
    body = (await request.json()) as ChatApiRequest;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const err = validateBody(body);
  if (err) {
    return new Response(JSON.stringify({ error: err }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const env = getServerEnv();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        const augmented = await buildAugmentedUserPrompt(body as ChatProviderRequest);
        const providerRequest: ChatProviderRequest = {
          ...body,
          prompt: augmented,
        };

        const modelConfig = getModelConfig(body.modelId);
        if (!modelConfig) {
          send({ error: "MODEL_NOT_SUPPORTED" });
          controller.close();
          return;
        }

        let full = "";

        if (modelConfig.provider === "anthropic" && env.anthropicApiKey) {
          for await (const piece of streamAnthropicText({
            apiKey: env.anthropicApiKey,
            model: modelConfig.providerModel,
            agentId: body.agentId,
            history: body.history,
            userMessage: augmented,
            maxTokens: 4096,
            signal: request.signal,
          })) {
            full += piece;
            send({ text: piece });
          }
        } else {
          const mock = await generateMockResponse(providerRequest);
          const text = mock.finalText;
          const pieces = text.split(/(\s+)/);
          for (const piece of pieces) {
            full += piece;
            send({ text: piece });
            await new Promise((r) => setTimeout(r, 8));
          }
        }

        send({ done: true, fullText: full });
        controller.close();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Stream failed";
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
