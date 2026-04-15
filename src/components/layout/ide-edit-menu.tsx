"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useIdeEditor } from "@/contexts/ide-editor-context";

const NEEDS_EDITOR = new Set([
  "undo",
  "redo",
  "cut",
  "copy",
  "paste",
  "find",
  "replace",
  "findInFiles",
  "lineComment",
  "blockComment",
]);

type MenuItem =
  | { type: "item"; id: string; label: string; shortcut?: string }
  | { type: "sep" };

const editMenuStructure: MenuItem[] = [
  { type: "item", id: "undo", label: "Undo", shortcut: "Ctrl+Z" },
  { type: "item", id: "redo", label: "Redo", shortcut: "Ctrl+Y" },
  { type: "sep" },
  { type: "item", id: "cut", label: "Cut", shortcut: "Ctrl+X" },
  { type: "item", id: "copy", label: "Copy", shortcut: "Ctrl+C" },
  { type: "item", id: "paste", label: "Paste", shortcut: "Ctrl+V" },
  { type: "sep" },
  { type: "item", id: "find", label: "Find", shortcut: "Ctrl+F" },
  { type: "item", id: "replace", label: "Replace", shortcut: "Ctrl+H" },
  { type: "item", id: "findInFiles", label: "Find in Files", shortcut: "Ctrl+Shift+F" },
  { type: "sep" },
  { type: "item", id: "lineComment", label: "Toggle Comment", shortcut: "Ctrl+/" },
  { type: "item", id: "blockComment", label: "Toggle Block Comment", shortcut: "Shift+Alt+A" },
];

export function IdeEditMenu() {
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
    (id: string) => {
      if (!actions) return;
      setOpen(false);
      if (id === "undo") actions.undo();
      else if (id === "redo") actions.redo();
      else if (id === "cut") actions.cut();
      else if (id === "copy") actions.copy();
      else if (id === "paste") actions.paste();
      else if (id === "find") actions.find();
      else if (id === "replace") actions.replace();
      else if (id === "findInFiles") actions.findInFiles();
      else if (id === "lineComment") actions.toggleLineComment();
      else if (id === "blockComment") actions.toggleBlockComment();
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
        Edit
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute left-0 top-full z-[200] mt-0.5 min-w-[300px] overflow-hidden rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          {editMenuStructure.map((item, index) => {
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
                  <span className="font-mono text-[10px] text-[#8f8f8f]">{item.shortcut}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
