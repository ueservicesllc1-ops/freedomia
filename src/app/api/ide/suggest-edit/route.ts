import { NextResponse } from "next/server";
import { getModelConfig } from "@/lib/chat/model-routing";
import { getServerEnv } from "@/lib/config/env";
import { defaultChatModelId } from "@/lib/chat/provider-config";

type Body = {
  path?: string;
  instruction?: string;
  content?: string;
  modelId?: string;
};

type AnthropicMsg = {
  content?: { type: string; text?: string }[];
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const filePath = body.path?.trim();
  const instruction = body.instruction?.trim();
  const current = body.content ?? "";

  if (!filePath || !instruction) {
    return NextResponse.json(
      { ok: false, error: "path and instruction are required." },
      { status: 400 },
    );
  }

  const modelId = body.modelId ?? defaultChatModelId;
  const modelConfig = getModelConfig(modelId);
  const env = getServerEnv();

  if (!modelConfig || modelConfig.provider === "mock" || !env.anthropicApiKey) {
    const suggestedContent = `${current}\n\n// [Freedom AI] Mock inline edit — set ANTHROPIC_API_KEY and a real model for AI rewrites.\n// Instruction was: ${instruction.slice(0, 200)}`;
    return NextResponse.json({ ok: true, suggestedContent, mock: true });
  }

  if (modelConfig.provider !== "anthropic") {
    return NextResponse.json(
      { ok: false, error: "Inline edit currently supports Anthropic models only." },
      { status: 422 },
    );
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": env.anthropicApiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: modelConfig.providerModel,
        max_tokens: 8192,
        system:
          "You rewrite a single file. Output ONLY the complete new file contents as plain text. No markdown code fences, no preamble or commentary.",
        messages: [
          {
            role: "user",
            content: `Instruction:\n${instruction}\n\n--- CURRENT FILE (${filePath}) ---\n\n${current}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return NextResponse.json(
        { ok: false, error: `Anthropic error ${response.status}: ${errText.slice(0, 200)}` },
        { status: 422 },
      );
    }

    const data = (await response.json()) as AnthropicMsg;
    const text = (data.content ?? [])
      .filter((b) => b.type === "text" && b.text)
      .map((b) => b.text)
      .join("\n")
      .trim();

    if (!text) {
      return NextResponse.json({ ok: false, error: "Empty model response." }, { status: 422 });
    }

    let suggestedContent = text;
    if (suggestedContent.startsWith("```")) {
      suggestedContent = suggestedContent.replace(/^```[\w]*\n?/, "").replace(/\n```\s*$/, "");
    }

    return NextResponse.json({ ok: true, suggestedContent });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Suggest edit failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
