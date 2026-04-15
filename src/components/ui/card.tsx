import { cn } from "@/lib/utils/cn";

type CardProps = {
  className?: string;
  children: React.ReactNode;
};

export function Card({ className, children }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/90 bg-surface p-4 shadow-[0_1px_0_0_rgba(255,255,255,0.03),0_0_0_1px_rgba(91,108,255,0.04)] transition-colors",
        className,
      )}
    >
      {children}
    </div>
  );
}
