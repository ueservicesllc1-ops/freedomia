"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { WorkspaceSymbol } from "@/lib/ide/workspace-symbols";

export type IdeQuickOpenMode = "file" | "symbol";

type IdeQuickOpenProps = {
  open: boolean;
  mode: IdeQuickOpenMode;
  onClose: () => void;
  files: string[];
  symbols: WorkspaceSymbol[];
  onPickFile: (path: string) => void;
  onPickSymbol: (symbol: WorkspaceSymbol) => void;
};

export function IdeQuickOpen({
  open,
  mode,
  onClose,
  files,
  symbols,
  onPickFile,
  onPickSymbol,
}: IdeQuickOpenProps) {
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
  }, [open, mode]);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files;
    return files.filter((p) => p.toLowerCase().includes(q));
  }, [files, query]);

  const filteredSymbols = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return symbols.slice(0, 200);
    return symbols
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) || s.filePath.toLowerCase().includes(q),
      )
      .slice(0, 200);
  }, [symbols, query]);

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

  const title = mode === "file" ? "Go to File" : "Go to Symbol in Workspace";

  return (
    <div
      className="fixed inset-0 z-[110] flex items-start justify-center bg-black/55 pt-[12vh] px-4"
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
          {title}
        </p>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={mode === "file" ? "Search file by name…" : "Search workspace symbols…"}
          className="w-full border-b border-border/70 bg-[#0f1421] px-3 py-2.5 text-[13px] text-gray-100 outline-none placeholder:text-gray-500"
          autoComplete="off"
          spellCheck={false}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (mode === "file" && filteredFiles[0]) {
                e.preventDefault();
                onPickFile(filteredFiles[0]);
                onClose();
              }
              if (mode === "symbol" && filteredSymbols[0]) {
                e.preventDefault();
                onPickSymbol(filteredSymbols[0]);
                onClose();
              }
            }
          }}
        />
        <ul className="max-h-[min(50vh,320px)] overflow-y-auto py-1" id={listId}>
          {mode === "file" ? (
            filteredFiles.length === 0 ? (
              <li className="px-3 py-2 text-[12px] text-gray-500">No matching files</li>
            ) : (
              filteredFiles.map((path) => (
                <li key={path}>
                  <button
                    type="button"
                    className="flex w-full items-center px-3 py-2 text-left font-mono text-[12px] text-gray-200 hover:bg-white/5"
                    onClick={() => {
                      onPickFile(path);
                      onClose();
                    }}
                  >
                    {path}
                  </button>
                </li>
              ))
            )
          ) : filteredSymbols.length === 0 ? (
            <li className="px-3 py-2 text-[12px] text-gray-500">
              No symbols (open files / saved content indexed)
            </li>
          ) : (
            filteredSymbols.map((sym) => (
              <li key={`${sym.filePath}:${sym.line}:${sym.name}`}>
                <button
                  type="button"
                  className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-white/5"
                  onClick={() => {
                    onPickSymbol(sym);
                    onClose();
                  }}
                >
                  <span className="text-[12px] text-gray-100">{sym.name}</span>
                  <span className="font-mono text-[10px] text-gray-500">
                    {sym.kind} · {sym.filePath}:{sym.line}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
        <div className="border-t border-border/60 px-3 py-1.5 text-[10px] text-gray-500">
          Enter open · Esc close · {mode === "file" ? "Ctrl+P" : "Ctrl+T"}
        </div>
      </div>
    </div>
  );
}
