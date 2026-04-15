"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useIdeEditor } from "@/contexts/ide-editor-context";
import type { SelectionMenuActionId } from "@/lib/ide/monaco-selection-actions";

const NEEDS_EDITOR = new Set<string>([
  "selectAll",
  "expandSelection",
  "shrinkSelection",
  "copyLineUp",
  "copyLineDown",
  "moveLineUp",
  "moveLineDown",
  "duplicateSelection",
  "addCursorAbove",
  "addCursorBelow",
  "addCursorsToLineEnds",
  "addNextOccurrence",
  "addPreviousOccurrence",
  "selectAllOccurrences",
  "toggleMultiCursorModifier",
  "toggleColumnSelection",
]);

type MenuItem =
  | { type: "item"; id: SelectionMenuActionId; label: string; shortcut?: string }
  | { type: "sep" };

const selectionMenuStructure: MenuItem[] = [
  { type: "item", id: "selectAll", label: "Select All", shortcut: "Ctrl+A" },
  {
    type: "item",
    id: "expandSelection",
    label: "Expand Selection",
    shortcut: "Shift+Alt+RightArrow",
  },
  {
    type: "item",
    id: "shrinkSelection",
    label: "Shrink Selection",
    shortcut: "Shift+Alt+LeftArrow",
  },
  { type: "sep" },
  { type: "item", id: "copyLineUp", label: "Copy Line Up", shortcut: "Shift+Alt+UpArrow" },
  { type: "item", id: "copyLineDown", label: "Copy Line Down", shortcut: "Shift+Alt+DownArrow" },
  { type: "item", id: "moveLineUp", label: "Move Line Up", shortcut: "Alt+UpArrow" },
  { type: "item", id: "moveLineDown", label: "Move Line Down", shortcut: "Alt+DownArrow" },
  { type: "item", id: "duplicateSelection", label: "Duplicate Selection", shortcut: "Ctrl+Shift+D" },
  { type: "sep" },
  {
    type: "item",
    id: "addCursorAbove",
    label: "Add Cursor Above",
    shortcut: "Ctrl+Alt+UpArrow",
  },
  {
    type: "item",
    id: "addCursorBelow",
    label: "Add Cursor Below",
    shortcut: "Ctrl+Alt+DownArrow",
  },
  {
    type: "item",
    id: "addCursorsToLineEnds",
    label: "Add Cursors to Line Ends",
    shortcut: "Shift+Alt+I",
  },
  { type: "item", id: "addNextOccurrence", label: "Add Next Occurrence", shortcut: "Ctrl+D" },
  {
    type: "item",
    id: "addPreviousOccurrence",
    label: "Add Previous Occurrence",
    shortcut: "—",
  },
  {
    type: "item",
    id: "selectAllOccurrences",
    label: "Select All Occurrences",
    shortcut: "Ctrl+Shift+L",
  },
  { type: "sep" },
  {
    type: "item",
    id: "toggleMultiCursorModifier",
    label: "Switch to Ctrl+Click for Multi-Cursor",
    shortcut: "—",
  },
  {
    type: "item",
    id: "toggleColumnSelection",
    label: "Column Selection Mode",
    shortcut: "—",
  },
];

export function IdeSelectionMenu() {
  const pathname = usePathname();
  const { actions } = useIdeEditor();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const ideReady = pathname === "/chat" && actions !== null;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const run = useCallback(
    (id: SelectionMenuActionId) => {
      if (!actions) return;
      setOpen(false);
      actions.selectionRun(id);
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
        Selection
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute left-0 top-full z-[200] mt-0.5 min-w-[340px] max-w-[min(100vw-16px,420px)] overflow-hidden rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          {selectionMenuStructure.map((item, index) => {
            if (item.type === "sep") {
              return <div key={`sep-${index}`} className="my-1 h-px bg-[#3c3c3c]" />;
            }

            const needs = NEEDS_EDITOR.has(item.id);
            const disabled = needs && !ideReady;

            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                disabled={Boolean(disabled)}
                className={`flex w-full items-center justify-between gap-6 px-3 py-1.5 text-left text-[12px] ${
                  disabled
                    ? "cursor-not-allowed text-[#6b6b6b]"
                    : "text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                }`}
                onClick={() => {
                  if (!disabled) run(item.id);
                }}
              >
                <span>{item.label}</span>
                {item.shortcut ? (
                  <span className="shrink-0 font-mono text-[10px] text-[#8f8f8f]">{item.shortcut}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
