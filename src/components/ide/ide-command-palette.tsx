"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

export type IdeCommandItem = {
  id: string;
  label: string;
  keywords?: string[];
};

type IdeCommandPaletteProps = {
  open: boolean;
  onClose: () => void;
  commands: IdeCommandItem[];
  onRun: (id: string) => void;
};

export function IdeCommandPalette({
  open,
  onClose,
  commands,
  onRun,
}: IdeCommandPaletteProps) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      setQuery("");
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((cmd) => {
      if (cmd.label.toLowerCase().includes(q)) return true;
      return cmd.keywords?.some((k) => k.toLowerCase().includes(q)) ?? false;
    });
  }, [commands, query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/55 pt-[15vh] px-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${listId}-title`}
        className="w-full max-w-lg overflow-hidden rounded-lg border border-border/80 bg-[#121826] shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <p id={`${listId}-title`} className="sr-only">
          Command palette
        </p>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a command name…"
          className="w-full border-b border-border/70 bg-[#0f1421] px-3 py-2.5 text-[13px] text-gray-100 outline-none placeholder:text-gray-500"
          autoComplete="off"
          spellCheck={false}
          onKeyDown={(e) => {
            if (e.key === "Enter" && filtered[0]) {
              e.preventDefault();
              onRun(filtered[0].id);
              onClose();
            }
          }}
        />
        <ul className="max-h-[min(50vh,320px)] overflow-y-auto py-1" id={listId}>
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-[12px] text-gray-500">No matching commands</li>
          ) : (
            filtered.map((cmd) => (
              <li key={cmd.id}>
                <button
                  type="button"
                  className="flex w-full items-center px-3 py-2 text-left text-[12px] text-gray-200 hover:bg-white/5"
                  onClick={() => {
                    onRun(cmd.id);
                    onClose();
                  }}
                >
                  {cmd.label}
                </button>
              </li>
            ))
          )}
        </ul>
        <div className="border-t border-border/60 px-3 py-1.5 text-[10px] text-gray-500">
          Enter run · Esc close · Cursor-style shortcuts in Freedom AI
        </div>
      </div>
    </div>
  );
}
