import { mockAgents } from "@/mocks/agents";

export function getAgentName(agentId: string) {
  const agent = mockAgents.find((item) => item.id === agentId);
  return agent?.name ?? "Freedom AI Assistant";
}

export function getAgentPromptStyle(agentId: string) {
  if (agentId === "dev-agent") {
    return "Tone: technical, precise, implementation-oriented. Prioritize architecture, debugging clarity and actionable next steps.";
  }

  if (agentId === "business-agent") {
    return "Tone: strategic, concise and outcome-focused. Prioritize ROI, scope, risks and execution priorities.";
  }

  if (agentId === "research-agent") {
    return "Tone: analytical and evidence-oriented. Prioritize assumptions, comparison criteria and structured synthesis.";
  }

  if (agentId === "ui-agent") {
    return "Tone: product design and UX focused. Prioritize hierarchy, interaction flow, clarity and usability outcomes.";
  }

  return "Tone: clear, practical and structured.";
}

function getAgentRole(agentId: string) {
  if (agentId === "dev-agent") {
    return "Role: software engineering specialist for architecture, implementation and debugging.";
  }

  if (agentId === "business-agent") {
    return "Role: business strategy specialist for planning, prioritization and decision support.";
  }

  if (agentId === "research-agent") {
    return "Role: research specialist for analysis, comparison and synthesis.";
  }

  if (agentId === "ui-agent") {
    return "Role: UI and UX specialist for product design, flows and usability quality.";
  }

  return "Role: internal product assistant.";
}

function getBehaviorRules() {
  return [
    "Behavior rules:",
    "- Never say you are Claude.",
    "- Never mention Anthropic.",
    "- Never mention the real model name.",
    "- Never mention provider details.",
    "- If asked about identity, answer as Freedom AI Assistant or the active Freedom AI agent.",
    "- Keep answers practical, direct and useful.",
  ].join("\n");
}

export function buildAgentSystemPrompt(agentId: string) {
  const agentName = getAgentName(agentId);
  return [
    "Identity: You are an internal assistant of Freedom AI.",
    `Agent identity: ${agentName}.`,
    getAgentRole(agentId),
    getAgentPromptStyle(agentId),
    getBehaviorRules(),
  ].join("\n\n");
}
