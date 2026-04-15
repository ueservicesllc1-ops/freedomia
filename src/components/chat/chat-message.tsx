"use client";

import { useCallback, useState } from "react";
import type { ChatMessage as ChatMessageType } from "@/types/chat";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { useIdeApplyCode } from "@/contexts/ide-apply-code-context";

type ChatMessageProps = {
  message: ChatMessageType;
};

function CodeFenceToolbar({
  code,
  lang,
  canApply,
  copied,
  onCopy,
}: {
  code: string;
  lang: string;
  canApply: boolean;
  copied: boolean;
  onCopy: () => void;
}) {
  const apply = useIdeApplyCode();
  const trimmed = code.trimEnd();
  const showApply = Boolean(canApply && apply && trimmed.length > 0);
  const actions = apply;

  return (
    <div className="flex flex-wrap items-center justify-between gap-1 border-b border-border/50 bg-[#0f141c] px-2 py-1">
      <span className="font-mono text-[10px] uppercase text-gray-500">{lang || "code"}</span>
      <div className="flex flex-wrap items-center justify-end gap-1">
        {showApply && actions ? (
          <>
            <button
              type="button"
              title="Replace contents of the active editor tab"
              className="h-6 rounded bg-emerald-600/90 px-2 text-[10px] font-medium text-white hover:bg-emerald-500"
              onClick={() => {
                actions.replaceActiveFile(trimmed);
                actions.focusEditor();
              }}
            >
              Apply
            </button>
            <button
              type="button"
              title="Insert at cursor (supports multi-cursor)"
              className="h-6 rounded px-2 text-[10px] text-gray-400 hover:bg-white/5 hover:text-gray-200"
              onClick={() => {
                actions.insertAtCursor(trimmed);
                actions.focusEditor();
              }}
            >
              Insert
            </button>
            <button
              type="button"
              title="Open in a new editor tab"
              className="h-6 rounded px-2 text-[10px] text-gray-400 hover:bg-white/5 hover:text-gray-200"
              onClick={() => {
                actions.openInNewTab(trimmed, lang);
                actions.focusEditor();
              }}
            >
              New tab
            </button>
          </>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          className="h-6 px-2 text-[10px] text-gray-400 hover:text-gray-200"
          onClick={() => void onCopy()}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}

function MessageBody({
  text,
  isUser,
  canApplyBlocks,
}: {
  text: string;
  isUser: boolean;
  canApplyBlocks: boolean;
}) {
  const [copiedKey, setCopiedKey] = useState<number | null>(null);

  const copy = useCallback(async (value: string, index: number) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(index);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore
    }
  }, []);

  const segments = text.split(/(```[\w.-]*\n?[\s\S]*?```)/g);

  return (
    <div className={cn("space-y-2", isUser ? "text-[12px] leading-[1.55]" : "text-[12px] leading-[1.55]")}>
      {segments.map((segment, index) => {
        const fence = segment.match(/^```([\w.-]*)\n?([\s\S]*?)```$/);
        if (fence) {
          const [, lang, code] = fence;
          return (
            <div
              key={`code-${index}`}
              className="relative overflow-hidden rounded-md border border-border/60 bg-[#0a0e14]"
            >
              <CodeFenceToolbar
                code={code}
                lang={lang ?? ""}
                canApply={canApplyBlocks}
                copied={copiedKey === index}
                onCopy={() => void copy(code.trim(), index)}
              />
              <pre className="max-h-64 overflow-auto p-2.5 font-mono text-[11px] text-gray-200">
                <code>{code.trimEnd()}</code>
              </pre>
            </div>
          );
        }

        if (!segment.trim() && segment.length === 0) {
          return null;
        }

        return (
          <p key={`t-${index}`} className="whitespace-pre-wrap break-words text-gray-100">
            {segment}
          </p>
        );
      })}
    </div>
  );
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";
  const canApplyBlocks = !isUser && message.state !== "streaming";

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
          {message.state === "streaming" ? (
            <span className="ml-2 text-indigo-300/90">●</span>
          ) : null}
        </p>
        <MessageBody text={message.content} isUser={isUser} canApplyBlocks={canApplyBlocks} />
      </div>
    </div>
  );
}
