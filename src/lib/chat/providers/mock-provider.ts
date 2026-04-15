import { getAgentName } from "@/lib/chat/agent-instructions";
import type { ChatProviderRequest, ChatProviderResponse } from "@/types/chat";

function getAgentTone(agentId: string) {
  if (agentId === "dev-agent") {
    return "Technical direction: break this into clear modules, define interfaces first, and validate with incremental tests.";
  }

  if (agentId === "business-agent") {
    return "Business direction: frame the outcome, define scope, identify ROI, and convert this into a delivery-ready plan.";
  }

  if (agentId === "research-agent") {
    return "Research direction: compare alternatives, highlight assumptions, and provide evidence-backed conclusions.";
  }

  return "UX direction: focus on hierarchy, visual clarity, and user flows before refining micro-interactions.";
}

function splitIntoChunks(text: string) {
  const words = text.split(" ");
  const chunkSize = 8;
  const chunks: string[] = [];

  for (let index = 0; index < words.length; index += chunkSize) {
    chunks.push(`${words.slice(index, index + chunkSize).join(" ")} `);
  }

  return chunks;
}

export async function generateMockResponse(
  request: ChatProviderRequest,
): Promise<ChatProviderResponse> {
  const compactPrompt =
    request.prompt.length > 140
      ? `${request.prompt.slice(0, 140)}...`
      : request.prompt;

  const finalText = [
    `${getAgentName(request.agentId)} from Freedom AI here.`,
    getAgentTone(request.agentId),
    `Next step: based on "${compactPrompt}", I can produce a step-by-step execution draft.`,
  ].join(" ");

  const chunks = splitIntoChunks(finalText).map((text, index, allChunks) => ({
    text,
    done: index === allChunks.length - 1,
  }));

  return {
    finalText,
    chunks,
  };
}
