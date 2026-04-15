import { cn } from "@/lib/utils/cn";

type BadgeProps = {
  children: React.ReactNode;
  variant?: "default" | "soft";
};

export function Badge({ children, variant = "default" }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        variant === "default" &&
          "border-indigo-400/30 bg-indigo-500/15 text-indigo-200",
        variant === "soft" && "border-border bg-surface-muted text-gray-300",
      )}
    >
      {children}
    </span>
  );
}
