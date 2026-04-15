import { cn } from "@/lib/utils/cn";

type SectionBlockProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

export function SectionBlock({
  title,
  description,
  action,
  className,
  children,
}: SectionBlockProps) {
  return (
    <section
      className={cn(
        "rounded-xl border border-border/90 bg-surface/95 p-4 shadow-[0_0_0_1px_rgba(91,108,255,0.03)]",
        className,
      )}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-white">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-gray-400">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
