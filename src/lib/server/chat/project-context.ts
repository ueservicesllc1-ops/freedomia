import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import { buildAgentSystemPrompt } from "@/lib/chat/agent-instructions";

const MAX_RULES_CHARS = 12_000;

const RULE_FILES = [".cursorrules", "FREEDOM.md", ".freedom/rules.md"] as const;

export async function loadOptionalProjectRules(): Promise<string> {
  const root = process.cwd();
  const chunks: string[] = [];

  for (const name of RULE_FILES) {
    try {
      const full = path.join(root, name);
      const text = await fs.readFile(full, "utf8");
      const trimmed = text.trim();
      if (!trimmed) continue;
      chunks.push(`### ${name}\n${trimmed.slice(0, MAX_RULES_CHARS)}`);
    } catch {
      // missing file is normal
    }
  }

  if (chunks.length === 0) return "";
  return `\n\n---\n## Project context (from repo files)\n${chunks.join("\n\n")}`;
}

export async function buildFullSystemPrompt(agentId: string): Promise<string> {
  const base = buildAgentSystemPrompt(agentId);
  const extra = await loadOptionalProjectRules();
  return base + extra;
}
