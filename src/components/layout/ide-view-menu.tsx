"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useIdeView } from "@/contexts/ide-view-context";

type MenuEntry =
  | { type: "item"; id: ViewItemId; label: string; shortcut?: string; disabled?: boolean }
  | { type: "sep" }
  | {
      type: "sub";
      id: "appearance" | "editorLayout";
      label: string;
      children: { id: ViewSubId; label: string; disabled?: boolean }[];
    };

type ViewItemId =
  | "commandPalette"
  | "openView"
  | "explorer"
  | "search"
  | "scm"
  | "run"
  | "extensions"
  | "problems"
  | "output"
  | "debugConsole"
  | "terminal"
  | "wordWrap";

type ViewSubId = "toggleMinimap" | "layoutSingle";

const viewMenuStructure: MenuEntry[] = [
  { type: "item", id: "commandPalette", label: "Command Palette…", shortcut: "Ctrl+Shift+P" },
  { type: "item", id: "openView", label: "Open View…", shortcut: "" },
  { type: "sep" },
  {
    type: "sub",
    id: "appearance",
    label: "Appearance",
    children: [{ id: "toggleMinimap", label: "Minimap" }],
  },
  {
    type: "sub",
    id: "editorLayout",
    label: "Editor Layout",
    children: [{ id: "layoutSingle", label: "Single", disabled: true }],
  },
  { type: "sep" },
  { type: "item", id: "explorer", label: "Explorer", shortcut: "Ctrl+Shift+E" },
  { type: "item", id: "search", label: "Search", shortcut: "Ctrl+Shift+F" },
  {
    type: "item",
    id: "scm",
    label: "Source Control",
    shortcut: "Ctrl+Shift+G",
    disabled: true,
  },
  { type: "item", id: "run", label: "Run", shortcut: "Ctrl+Shift+D", disabled: true },
  {
    type: "item",
    id: "extensions",
    label: "Extensions",
    shortcut: "Ctrl+Shift+X",
    disabled: true,
  },
  { type: "sep" },
  { type: "item", id: "problems", label: "Problems", shortcut: "Ctrl+Shift+M" },
  { type: "item", id: "output", label: "Output", shortcut: "Ctrl+Shift+U" },
  {
    type: "item",
    id: "debugConsole",
    label: "Debug Console",
    shortcut: "Ctrl+Shift+Alt+Y",
  },
  { type: "item", id: "terminal", label: "Terminal", shortcut: "Ctrl+`" },
  { type: "sep" },
  { type: "item", id: "wordWrap", label: "Word Wrap", shortcut: "Alt+Z" },
];

export function IdeViewMenu() {
  const pathname = usePathname();
  const { actions } = useIdeView();
  const [open, setOpen] = useState(false);
  const [openSub, setOpenSub] = useState<"appearance" | "editorLayout" | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const ideReady = pathname === "/chat" && actions !== null;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setOpenSub(null);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const runItem = useCallback(
    (id: ViewItemId) => {
      if (!actions) return;
      setOpen(false);
      setOpenSub(null);
      if (id === "commandPalette") actions.openCommandPalette();
      else if (id === "openView") actions.openView();
      else if (id === "explorer") actions.focusExplorer();
      else if (id === "search") actions.openSearchPanel();
      else if (id === "problems") actions.openProblems();
      else if (id === "output") actions.openOutput();
      else if (id === "debugConsole") actions.openDebugConsole();
      else if (id === "terminal") actions.openTerminal();
      else if (id === "wordWrap") actions.toggleWordWrap();
    },
    [actions],
  );

  const runSub = useCallback(
    (id: ViewSubId) => {
      if (!actions) return;
      if (id === "layoutSingle") return;
      setOpen(false);
      setOpenSub(null);
      if (id === "toggleMinimap") actions.toggleMinimap();
    },
    [actions],
  );

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`rounded px-1.5 py-0.5 outline-none transition-colors ${
          open ? "bg-white/10 text-white" : "text-gray-300 hover:bg-white/5 hover:text-white"
        }`}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        View
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute left-0 top-full z-[200] mt-0.5 min-w-[320px] max-w-[min(100vw-16px,380px)] overflow-visible rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          {viewMenuStructure.map((entry, index) => {
            if (entry.type === "sep") {
              return <div key={`sep-${index}`} className="my-1 h-px bg-[#3c3c3c]" />;
            }

            if (entry.type === "sub") {
              const isOpen = openSub === entry.id;
              return (
                <div key={entry.id} className="relative">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={!ideReady}
                    className={`flex w-full items-center justify-between gap-8 px-3 py-1.5 text-left text-[12px] ${
                      !ideReady
                        ? "cursor-not-allowed text-[#6b6b6b]"
                        : "text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                    }`}
                    onClick={() => {
                      if (!ideReady) return;
                      setOpenSub((s) => (s === entry.id ? null : entry.id));
                    }}
                  >
                    <span>{entry.label}</span>
                    <span className="text-[10px] text-[#8f8f8f]">›</span>
                  </button>
                  {isOpen && ideReady ? (
                    <div
                      className="absolute left-full top-0 z-[201] ml-px min-w-[200px] overflow-hidden rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                      role="menu"
                    >
                      {entry.children.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          role="menuitem"
                          disabled={Boolean(ch.disabled)}
                          className={`flex w-full items-center px-3 py-1.5 text-left text-[12px] ${
                            ch.disabled
                              ? "cursor-not-allowed text-[#6b6b6b]"
                              : "text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                          }`}
                          onClick={() => {
                            if (!ch.disabled) runSub(ch.id);
                          }}
                        >
                          {ch.label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            }

            const needs = !entry.disabled;
            const disabled = entry.disabled || (needs && !ideReady);

            return (
              <button
                key={entry.id}
                type="button"
                role="menuitem"
                disabled={Boolean(disabled)}
                title={
                  entry.disabled
                    ? "Not available in this build"
                    : undefined
                }
                className={`flex w-full items-center justify-between gap-8 px-3 py-1.5 text-left text-[12px] ${
                  disabled
                    ? "cursor-not-allowed text-[#6b6b6b]"
                    : "text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                }`}
                onClick={() => {
                  if (!disabled && !entry.disabled) runItem(entry.id);
                }}
              >
                <span>{entry.label}</span>
                {entry.shortcut ? (
                  <span className="shrink-0 font-mono text-[10px] text-[#8f8f8f]">
                    {entry.shortcut}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
