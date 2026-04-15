import { Button } from "@/components/ui/button";
import { ConversationListItem } from "@/components/chat/conversation-list-item";
import { UsageSummaryCard } from "@/components/dashboard/usage-summary-card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { SectionBlock } from "@/components/ui/section-block";
import { StatCard } from "@/components/ui/stat-card";
import { featuredAgentIds, mockAgents } from "@/mocks/agents";
import { mockConversations } from "@/mocks/chat";
import { mockUsageStats, mockUsageSummary } from "@/mocks/usage";
import { Card } from "@/components/ui/card";

export default function DashboardPage() {
  const featuredAgents = mockAgents.filter((agent) => featuredAgentIds.includes(agent.id));

  return (
    <section className="space-y-3.5">
      <PageHeader
        title="Control Center"
        description="Operational overview for conversations, agents and productivity."
        action={<Badge variant="soft">Workspace Online</Badge>}
      />

      <Card className="border-indigo-400/20 bg-gradient-to-r from-surface to-indigo-950/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-indigo-200">Freedom AI</p>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
              Productivity workspace is ready.
            </h2>
            <p className="mt-1 text-xs text-gray-300">
              Continue active chats, switch specialists and track team output in one place.
            </p>
          </div>
          <div className="flex gap-2">
            <Button className="h-8 px-3 text-xs">Open Chat</Button>
            <Button variant="ghost" className="h-8 px-3 text-xs">
              Agents
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {mockUsageStats.map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            delta={stat.delta}
            trend={stat.trend}
          />
        ))}
      </div>

      <div className="grid gap-2.5 xl:grid-cols-[1.4fr_1fr]">
        <SectionBlock
          title="Quick Actions"
          description="Shortcuts for high-frequency workflows."
        >
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: "Continue Chat", subtitle: "Resume last thread" },
              { title: "Switch Agent", subtitle: "Change specialist" },
              { title: "Review Usage", subtitle: "Monitor productivity" },
            ].map((item) => (
              <Card key={item.title} className="p-3">
                <p className="text-xs font-medium text-white">{item.title}</p>
                <p className="mt-1 text-[11px] text-gray-400">{item.subtitle}</p>
              </Card>
            ))}
          </div>
        </SectionBlock>
        <UsageSummaryCard summary={mockUsageSummary} />
      </div>

      <div className="grid gap-2.5 xl:grid-cols-[1fr_1.2fr]">
        <SectionBlock title="Featured Agents" description="Primary specialists this week.">
          <div className="space-y-2">
            {featuredAgents.map((agent) => (
              <Card key={agent.id} className="p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-white">{agent.name}</p>
                  <Badge variant="soft">{agent.status}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-gray-400">{agent.description}</p>
              </Card>
            ))}
          </div>
        </SectionBlock>

        <SectionBlock title="Recent Activity" description="Latest conversation updates.">
          <div className="space-y-2">
            {mockConversations.slice(0, 3).map((conversation, index) => (
              <ConversationListItem
                key={conversation.id}
                conversation={conversation}
                active={index === 0}
              />
            ))}
          </div>
        </SectionBlock>
      </div>
    </section>
  );
}
