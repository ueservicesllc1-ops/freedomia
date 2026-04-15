"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SectionBlock } from "@/components/ui/section-block";
import { mockAgents } from "@/mocks/agents";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils/cn";

export default function AgentsPage() {
  const { selectedAgentId, setSelectedAgentId } = useAppStore();

  return (
    <section className="space-y-3.5">
      <PageHeader
        title="Agents"
        description="Specialist catalog for focused execution workflows."
      />
      <SectionBlock
        title="Agent Catalog"
        description="Choose one specialist per workflow context."
      >
        <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
          {mockAgents.map((agent) => {
            const selected = agent.id === selectedAgentId;
            return (
              <Card
                key={agent.id}
                className={cn(
                  "flex h-full flex-col justify-between transition-colors",
                  selected && "border-indigo-400/40 bg-indigo-500/8",
                )}
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-medium text-white">{agent.name}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant="soft">{agent.type}</Badge>
                      <Badge variant={agent.status === "stable" ? "default" : "soft"}>
                        {agent.status}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-gray-300">{agent.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {agent.capabilities.map((capability) => (
                      <Badge key={capability} variant="soft">
                        {capability}
                      </Badge>
                    ))}
                  </div>
                </div>

                <Button
                  className="mt-4 h-8 w-full text-xs"
                  variant={selected ? "primary" : "ghost"}
                  onClick={() => setSelectedAgentId(agent.id)}
                >
                  {selected ? "Active agent" : "Use agent"}
                </Button>
              </Card>
            );
          })}
        </div>
      </SectionBlock>
    </section>
  );
}
