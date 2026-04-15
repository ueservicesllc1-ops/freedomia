import { NextResponse } from "next/server";
import { runServerChatEngine } from "@/lib/server/chat/chat-engine";
import type { ChatApiRequest, ChatApiResponse } from "@/types/chat";

function badRequest(message: string) {
  const response: ChatApiResponse = {
    ok: false,
    error: {
      code: "VALIDATION_ERROR",
      message,
    },
  };
  return NextResponse.json(response, { status: 400 });
}

export async function POST(request: Request) {
  let body: ChatApiRequest;
  try {
    body = (await request.json()) as ChatApiRequest;
  } catch {
    return badRequest("Invalid JSON payload.");
  }

  if (!body?.prompt?.trim()) {
    return badRequest("Prompt is required.");
  }

  if (!body?.conversation?.id) {
    return badRequest("Conversation is required.");
  }

  if (!body?.agentId || !body?.modelId) {
    return badRequest("Agent and model are required.");
  }

  const result = await runServerChatEngine(body);
  const statusCode = result.ok ? 200 : 422;
  return NextResponse.json(result, { status: statusCode });
}
