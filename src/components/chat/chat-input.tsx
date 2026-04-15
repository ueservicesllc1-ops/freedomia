"use client";

import { useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";

const quickActions = ["Generate summary", "Refactor idea", "Create plan"];

type ChatInputProps = {
  onSend: (content: string) => Promise<void> | void;
  isSending?: boolean;
  mode?: "default" | "ide";
  /** IDE mode: attach ref to the single-line input for global focus shortcuts */
  ideInputRef?: RefObject<HTMLInputElement | null>;
};

export function ChatInput({
  onSend,
  isSending = false,
  mode = "default",
  ideInputRef,
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const isIde = mode === "ide";

  async function handleSend() {
    const clean = value.trim();
    if (!clean || isSending) return;
    await onSend(clean);
    setValue("");
  }

  return (
    <div
      className={
        isIde
          ? "rounded-md border border-border/70 bg-[#0f1421] p-1.5"
          : "space-y-2.5 rounded-xl border border-border/90 bg-surface p-3"
      }
    >
      {isIde ? null : (
        <div className="flex flex-wrap gap-1.5">
          {quickActions.map((action) => (
            <Button
              key={action}
              variant="ghost"
              className="h-7 px-2.5 text-[11px] text-gray-300 hover:text-gray-100"
              onClick={() => setValue(action)}
            >
              {action}
            </Button>
          ))}
        </div>
      )}

      {isIde ? (
        <div className="flex items-center gap-2">
          <input
            ref={ideInputRef}
            type="text"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                setValue("");
                return;
              }
              if (event.key !== "Enter") return;
              event.preventDefault();
              void handleSend();
            }}
            placeholder="Message Freedom AI…"
            title="Enter send · Esc clear · Alt+Shift+C focus · Ctrl/Cmd+L editor↔chat · Ctrl/Cmd+J panel · Ctrl/Cmd+Shift+P commands"
            className="min-h-8 min-w-0 flex-1 rounded-md border border-border bg-[#101726] px-2.5 py-1.5 text-[12px] leading-5 text-gray-100 outline-none placeholder:text-gray-500 transition-[border-color,box-shadow] focus:border-indigo-400/35 focus:ring-1 focus:ring-indigo-400/20"
            autoComplete="off"
            aria-label="Chat message"
          />
          <Button
            className="h-8 shrink-0 px-2.5 text-[11px]"
            onClick={() => void handleSend()}
            disabled={!value.trim() || isSending}
          >
            {isSending ? "Thinking..." : "Send"}
          </Button>
        </div>
      ) : (
        <>
          <textarea
            value={value}
            onChange={(event) => setValue(event.target.value)}
            rows={3}
            placeholder="Ask Freedom AI to help with code, architecture, UX, research or business tasks..."
            className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-[13px] leading-6 text-gray-100 outline-none placeholder:text-gray-500 transition-[border-color,box-shadow] focus:border-indigo-400/35 focus:ring-2 focus:ring-indigo-400/20"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-gray-500">Attachments panel ready for file support.</p>
            <Button
              className="h-8 px-3 text-xs"
              onClick={() => void handleSend()}
              disabled={!value.trim() || isSending}
            >
              {isSending ? "Thinking..." : "Send Message"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
