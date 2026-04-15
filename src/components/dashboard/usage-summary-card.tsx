import { Card } from "@/components/ui/card";
import type { UsageSummary } from "@/types/usage";

type UsageSummaryCardProps = {
  summary: UsageSummary;
};

export function UsageSummaryCard({ summary }: UsageSummaryCardProps) {
  return (
    <Card className="h-full">
      <p className="text-xs text-gray-400">{summary.period}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div>
          <p className="text-[11px] text-gray-500">Messages</p>
          <p className="text-base font-semibold text-white">{summary.messagesUsed}</p>
        </div>
        <div>
          <p className="text-[11px] text-gray-500">Credits</p>
          <p className="text-base font-semibold text-white">{summary.creditsUsed}</p>
        </div>
        <div>
          <p className="text-[11px] text-gray-500">Active days</p>
          <p className="text-base font-semibold text-white">{summary.activeDays}</p>
        </div>
      </div>
    </Card>
  );
}
