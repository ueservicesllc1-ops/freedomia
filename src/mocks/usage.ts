import type { UsageStat, UsageSummary } from "@/types/usage";

export const mockUsageStats: UsageStat[] = [
  { label: "Messages", value: "1,284", delta: "+8.2%", trend: "up" },
  { label: "Credits used", value: "8,940", delta: "+3.1%", trend: "up" },
  { label: "Response avg", value: "2.1s", delta: "-0.4s", trend: "down" },
  { label: "Active sessions", value: "12", delta: "+2", trend: "up" },
];

export const mockUsageSummary: UsageSummary = {
  period: "Last 30 days",
  messagesUsed: 1284,
  creditsUsed: 8940,
  activeDays: 18,
};
