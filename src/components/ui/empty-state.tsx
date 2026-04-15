import { Button } from "@/components/ui/button";

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-muted/40 p-5 text-center">
      <p className="text-base font-medium text-white">{title}</p>
      <p className="mt-2 max-w-md text-xs text-gray-400">{description}</p>
      {actionLabel ? (
        <Button className="mt-4 h-8 px-3 text-xs" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
