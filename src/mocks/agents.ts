import type { Agent } from "@/types/agent";

export const mockAgents: Agent[] = [
  {
    id: "dev-agent",
    name: "Dev Agent",
    description: "Code generation, refactor, and debugging support.",
    capabilities: ["Code", "Debugging", "Architecture"],
    type: "development",
    status: "stable",
  },
  {
    id: "ui-agent",
    name: "UI Agent",
    description: "User interface structure, UX copy, and design prompts.",
    capabilities: ["UI", "UX", "Copywriting"],
    type: "design",
    status: "stable",
  },
  {
    id: "business-agent",
    name: "Business Agent",
    description: "Business proposals, summaries, and professional drafts.",
    capabilities: ["Strategy", "Emails", "Docs"],
    type: "business",
    status: "beta",
  },
  {
    id: "research-agent",
    name: "Research Agent",
    description: "Synthesis, comparison, and guided investigation tasks.",
    capabilities: ["Research", "Summaries", "Analysis"],
    type: "research",
    status: "beta",
  },
];

export const featuredAgentIds = ["dev-agent", "ui-agent", "research-agent"];
