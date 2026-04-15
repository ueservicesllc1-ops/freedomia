import type { Conversation } from "@/types/chat";
import { cn } from "@/lib/utils/cn";

type ConversationListItemProps = {
  conversation: Conversation;
  active?: boolean;
  onClick?: () => void;
};

export function ConversationListItem({
  conversation,
  active = false,
  onClick,
}: ConversationListItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full rounded-lg border px-3 py-2.5 text-left transition-[background-color,border-color,box-shadow] duration-150",
        active
          ? "border-indigo-400/35 bg-indigo-500/8 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
          : "border-border bg-surface hover:border-indigo-400/15 hover:bg-surface-muted/80",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-xs font-semibold text-white" suppressHydrationWarning>
          {conversation.title}
        </p>
        <span className="shrink-0 text-[11px] text-gray-500" suppressHydrationWarning>
          {conversation.updatedAt}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-5 text-gray-400" suppressHydrationWarning>
        {conversation.preview}
      </p>
    </button>
  );
}
