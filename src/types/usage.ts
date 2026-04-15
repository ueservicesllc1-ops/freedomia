export type UsageStat = {
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
};

export type UsageSummary = {
  period: string;
  messagesUsed: number;
  creditsUsed: number;
  activeDays: number;
};
