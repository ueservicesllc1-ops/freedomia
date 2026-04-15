"use client";

import { mockAgents } from "@/mocks/agents";
import { cn } from "@/lib/utils/cn";

type AgentSelectorProps = {
  value: string;
  onChange: (agentId: string) => void;
  mode?: "default" | "ide";
};

export function AgentSelector({
  value,
  onChange,
  mode = "default",
}: AgentSelectorProps) {
  if (mode === "ide") {
    return (
      <label className="flex items-center gap-2 text-xs font-medium text-gray-400">
        Agent
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 min-w-32 rounded-lg border border-border bg-surface px-2.5 text-xs text-gray-200 outline-none transition-[border-color,box-shadow] focus:border-indigo-400/35 focus:ring-2 focus:ring-indigo-400/20"
        >
          {mockAgents.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name.replace(" Agent", "")}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {mockAgents.map((agent) => {
        const isActive = agent.id === value;
        return (
          <button
            key={agent.id}
            type="button"
            onClick={() => onChange(agent.id)}
            className={cn(
              "h-8 rounded-lg border px-3 text-xs font-medium transition-[background-color,border-color,color] duration-150",
              isActive
                ? "border-indigo-400/35 bg-indigo-500/12 text-indigo-100"
                : "border-border bg-surface text-gray-300 hover:border-indigo-400/15 hover:bg-surface-muted",
            )}
          >
            {agent.name.replace(" Agent", "")}
          </button>
        );
      })}
    </div>
  );
}
