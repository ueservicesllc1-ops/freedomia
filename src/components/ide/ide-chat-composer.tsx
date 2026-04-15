"use client";

import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { Button } from "@/components/ui/button";
import type { ChatContextPayload } from "@/types/chat";

export type IdeChatComposerHandle = {
  appendToInput: (text: string) => void;
  focus: () => void;
  attachFile: (path: string) => void;
};

type IdeChatComposerProps = {
  onSend: (content: string, context?: ChatContextPayload) => Promise<void> | void;
  isSending?: boolean;
  ideInputRef?: RefObject<HTMLInputElement | null>;
  mentionablePaths: string[];
};

export const IdeChatComposer = forwardRef<IdeChatComposerHandle, IdeChatComposerProps>(
  function IdeChatComposer(
    { onSend, isSending = false, ideInputRef, mentionablePaths }: IdeChatComposerProps,
    ref,
  ) {
    const [value, setValue] = useState("");
    const [includeCodebase, setIncludeCodebase] = useState(false);
    const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
    const [mentionOpen, setMentionOpen] = useState(false);
    const [mentionFilter, setMentionFilter] = useState("");
    const containerRef = useRef<HTMLDivElement>(null);
    const innerInputRef = useRef<HTMLInputElement | null>(null);

    const setInputRef = useCallback(
      (el: HTMLInputElement | null) => {
        innerInputRef.current = el;
        if (ideInputRef) ideInputRef.current = el;
      },
      [ideInputRef],
    );

    useImperativeHandle(
      ref,
      () => ({
        appendToInput: (text: string) => {
          setValue((v) => (v ? `${v}${text}` : text));
        },
        focus: () => innerInputRef.current?.focus(),
        attachFile: (path: string) => {
          setAttachedFiles((prev) => (prev.includes(path) ? prev : [...prev, path]));
        },
      }),
      [],
    );

    const mentionItems = useMemo(() => {
      const q = mentionFilter.toLowerCase();
      const files = q
        ? mentionablePaths.filter((p) => p.toLowerCase().includes(q)).slice(0, 40)
        : mentionablePaths.slice(0, 40);
      return files;
    }, [mentionFilter, mentionablePaths]);

    const updateMentionState = useCallback((next: string) => {
      setValue(next);
      const match = /@([\w./()\-]*)$/.exec(next);
      if (match) {
        setMentionOpen(true);
        setMentionFilter(match[1] ?? "");
      } else {
        setMentionOpen(false);
        setMentionFilter("");
      }
    }, []);

    const pickMention = useCallback((path: string) => {
      setAttachedFiles((prev) => (prev.includes(path) ? prev : [...prev, path]));
      setValue((v) => v.replace(/@[\w./()\-]*$/, "").trimEnd());
      setMentionOpen(false);
      setMentionFilter("");
    }, []);

    const pickCodebase = useCallback(() => {
      setIncludeCodebase(true);
      setValue((v) => v.replace(/@[\w./()\-]*$/, "").trimEnd());
      setMentionOpen(false);
      setMentionFilter("");
    }, []);

    async function handleSend() {
      const clean = value.trim();
      if (!clean || isSending) return;
      const context: ChatContextPayload | undefined =
        includeCodebase || attachedFiles.length > 0
          ? {
              includeCodebase,
              attachedFilePaths: attachedFiles.length ? [...attachedFiles] : undefined,
            }
          : undefined;
      await onSend(clean, context);
      setValue("");
      setIncludeCodebase(false);
      setAttachedFiles([]);
    }

    return (
      <div ref={containerRef} className="relative rounded-md border border-border/70 bg-[#0f1421] p-1.5">
        <div className="mb-1.5 flex min-h-[22px] flex-wrap gap-1">
          {includeCodebase ? (
            <span className="inline-flex items-center gap-1 rounded border border-indigo-500/40 bg-indigo-500/15 px-1.5 py-0.5 text-[10px] text-indigo-100">
              @Codebase
              <button
                type="button"
                className="text-indigo-200/80 hover:text-white"
                onClick={() => setIncludeCodebase(false)}
                aria-label="Remove codebase context"
              >
                ×
              </button>
            </span>
          ) : null}
          {attachedFiles.map((path) => (
            <span
              key={path}
              className="inline-flex max-w-[200px] items-center gap-1 truncate rounded border border-gray-600/50 bg-gray-800/40 px-1.5 py-0.5 text-[10px] text-gray-300"
              title={path}
            >
              @{path.split("/").slice(-2).join("/")}
              <button
                type="button"
                className="shrink-0 text-gray-400 hover:text-white"
                onClick={() => setAttachedFiles((prev) => prev.filter((p) => p !== path))}
                aria-label={`Remove ${path}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={setInputRef}
            type="text"
            value={value}
            onChange={(event) => updateMentionState(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                if (mentionOpen) {
                  event.preventDefault();
                  setMentionOpen(false);
                  return;
                }
                event.preventDefault();
                setValue("");
                return;
              }
              if (mentionOpen && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
                event.preventDefault();
              }
              if (event.key !== "Enter") return;
              if (mentionOpen && mentionItems[0]) {
                event.preventDefault();
                pickMention(mentionItems[0]);
                return;
              }
              event.preventDefault();
              void handleSend();
            }}
            placeholder="Message… (@ file, @Codebase)"
            title="@ to attach files · @Codebase for tree context · Enter send"
            className="min-h-8 min-w-0 flex-1 rounded-md border border-border bg-[#101726] px-2.5 py-1.5 text-[12px] leading-5 text-gray-100 outline-none placeholder:text-gray-500 transition-[border-color,box-shadow] focus:border-indigo-400/35 focus:ring-1 focus:ring-indigo-400/20"
            autoComplete="off"
            aria-label="Chat message"
            aria-controls={mentionOpen ? "ide-mention-list" : undefined}
          />
          <Button
            className="h-8 shrink-0 px-2.5 text-[11px]"
            onClick={() => void handleSend()}
            disabled={!value.trim() || isSending}
          >
            {isSending ? "Thinking..." : "Send"}
          </Button>
        </div>

        {mentionOpen ? (
          <ul
            id="ide-mention-list"
            role="listbox"
            className="absolute bottom-full left-0 z-50 mb-1 max-h-48 w-full max-w-md overflow-y-auto rounded-md border border-border/80 bg-[#121826] py-1 shadow-xl"
          >
            <li role="option" aria-selected="false">
              <button
                type="button"
                className="flex w-full px-2 py-1.5 text-left text-[11px] text-indigo-200 hover:bg-white/5"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pickCodebase()}
              >
                @Codebase — project tree outline
              </button>
            </li>
            {mentionItems.length === 0 ? (
              <li className="px-2 py-1.5 text-[11px] text-gray-500">No matching files</li>
            ) : (
              mentionItems.map((path) => (
                <li key={path} role="option" aria-selected="false">
                  <button
                    type="button"
                    className="flex w-full px-2 py-1 text-left font-mono text-[10px] text-gray-300 hover:bg-white/5"
                    title={path}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pickMention(path)}
                  >
                    {path}
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>
    );
  },
);
