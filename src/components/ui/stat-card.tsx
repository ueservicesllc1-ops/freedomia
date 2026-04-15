import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

type StatCardProps = {
  label: string;
  value: string;
  delta: string;
  trend: "up" | "down";
};

export function StatCard({ label, value, delta, trend }: StatCardProps) {
  return (
    <Card>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="mt-1 text-xl font-semibold text-white">{value}</p>
      <p
        className={cn(
          "mt-1.5 text-[11px] font-medium",
          trend === "up" ? "text-emerald-300" : "text-amber-200",
        )}
      >
        {delta} vs last period
      </p>
    </Card>
  );
}
