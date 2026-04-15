import type { ChatMessage as ChatMessageType } from "@/types/chat";
import { cn } from "@/lib/utils/cn";

type ChatMessageProps = {
  message: ChatMessageType;
};

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[96%] rounded-md border px-2.5 py-2",
          isUser
            ? "border-indigo-400/25 bg-indigo-500/10 text-indigo-50"
            : "border-border bg-[#141a27] text-gray-100",
        )}
      >
        <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-gray-400">
          {isUser ? "You" : "Assistant"} · {message.timestamp}
        </p>
        <p className="text-[12px] leading-[1.55]">{message.content}</p>
      </div>
    </div>
  );
}
