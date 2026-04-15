"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useIdeGo } from "@/contexts/ide-go-context";

type GoEntry =
  | { type: "item"; id: string; label: string; shortcut?: string; disabled?: boolean; title?: string }
  | { type: "sep" }
  | { type: "sub"; id: "switchEditor" | "switchGroup"; label: string };

const staticEntries: GoEntry[] = [
  { type: "item", id: "back", label: "Back", shortcut: "Alt+←" },
  { type: "item", id: "forward", label: "Forward", shortcut: "Alt+→" },
  { type: "item", id: "lastEdit", label: "Last Edit Location", shortcut: "Ctrl+M Ctrl+Q" },
  { type: "sep" },
  { type: "sub", id: "switchEditor", label: "Switch Editor" },
  { type: "sub", id: "switchGroup", label: "Switch Group" },
  { type: "sep" },
  { type: "item", id: "goToFile", label: "Go to File…", shortcut: "Ctrl+P" },
  {
    type: "item",
    id: "workspaceSymbols",
    label: "Go to Symbol in Workspace…",
    shortcut: "Ctrl+T",
  },
  { type: "sep" },
  {
    type: "item",
    id: "editorSymbols",
    label: "Go to Symbol in Editor…",
    shortcut: "Ctrl+Shift+O",
  },
  { type: "item", id: "definition", label: "Go to Definition", shortcut: "F12" },
  { type: "item", id: "declaration", label: "Go to Declaration" },
  { type: "item", id: "typeDefinition", label: "Go to Type Definition" },
  {
    type: "item",
    id: "implementations",
    label: "Go to Implementations",
    shortcut: "Ctrl+F12",
  },
  {
    type: "item",
    id: "addSymbolChat",
    label: "Add Symbol to Current Chat",
  },
  {
    type: "item",
    id: "references",
    label: "Go to References",
    shortcut: "Shift+F12",
  },
  { type: "item", id: "addSymbolNewChat", label: "Add Symbol to New Chat" },
  { type: "sep" },
  {
    type: "item",
    id: "goToLine",
    label: "Go to Line/Column…",
    shortcut: "Ctrl+G",
  },
  {
    type: "item",
    id: "goToBracket",
    label: "Go to Bracket",
    shortcut: "Ctrl+Shift+\\",
  },
  { type: "sep" },
  { type: "item", id: "nextProblem", label: "Next Problem", shortcut: "F8" },
  {
    type: "item",
    id: "prevProblem",
    label: "Previous Problem",
    shortcut: "Shift+F8",
  },
  { type: "sep" },
  { type: "item", id: "nextChange", label: "Next Change", shortcut: "Alt+F3" },
  {
    type: "item",
    id: "prevChange",
    label: "Previous Change",
    shortcut: "Shift+Alt+F3",
  },
];

export function IdeGoMenu() {
  const pathname = usePathname();
  const { actions } = useIdeGo();
  const [open, setOpen] = useState(false);
  const [openSub, setOpenSub] = useState<"switchEditor" | "switchGroup" | null>(null);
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

  const run = useCallback(
    (id: string) => {
      if (!actions) return;
      setOpen(false);
      setOpenSub(null);
      switch (id) {
        case "back":
          actions.navigateBack();
          break;
        case "forward":
          actions.navigateForward();
          break;
        case "lastEdit":
          actions.lastEditLocation();
          break;
        case "goToFile":
          actions.openGoToFile();
          break;
        case "workspaceSymbols":
          actions.openWorkspaceSymbols();
          break;
        case "editorSymbols":
          actions.goToSymbolInEditor();
          break;
        case "definition":
          actions.goToDefinition();
          break;
        case "declaration":
          actions.goToDeclaration();
          break;
        case "typeDefinition":
          actions.goToTypeDefinition();
          break;
        case "implementations":
          actions.goToImplementations();
          break;
        case "addSymbolChat":
          actions.addSymbolToCurrentChat();
          break;
        case "references":
          actions.goToReferences();
          break;
        case "addSymbolNewChat":
          actions.addSymbolToNewChat();
          break;
        case "goToLine":
          actions.goToLineColumn();
          break;
        case "goToBracket":
          actions.goToBracket();
          break;
        case "nextProblem":
          actions.nextProblem();
          break;
        case "prevProblem":
          actions.previousProblem();
          break;
        case "nextChange":
          actions.nextChange();
          break;
        case "prevChange":
          actions.previousChange();
          break;
        default:
          break;
      }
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
        Go
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute left-0 top-full z-[200] mt-0.5 min-w-[340px] max-w-[min(100vw-16px,420px)] overflow-visible rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          {staticEntries.map((entry, index) => {
            if (entry.type === "sep") {
              return <div key={`sep-${index}`} className="my-1 h-px bg-[#3c3c3c]" />;
            }

            if (entry.type === "sub") {
              const isOpen = openSub === entry.id;
              if (entry.id === "switchGroup") {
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
                        className="absolute left-full top-0 z-[201] ml-px min-w-[220px] overflow-hidden rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                        role="menu"
                      >
                        <button
                          type="button"
                          disabled
                          title="This IDE uses a single editor group"
                          className="flex w-full cursor-not-allowed px-3 py-1.5 text-left text-[12px] text-[#6b6b6b]"
                        >
                          Single editor group
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              }

              // switchEditor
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
                  {isOpen && ideReady && actions ? (
                    <div
                      className="absolute left-full top-0 z-[201] ml-px max-h-[min(60vh,280px)] min-w-[240px] overflow-y-auto rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                      role="menu"
                    >
                      {actions.openEditorTabs.length === 0 ? (
                        <div className="px-3 py-1.5 text-[12px] text-[#6b6b6b]">No open editors</div>
                      ) : (
                        actions.openEditorTabs.map((tab) => (
                          <button
                            key={tab}
                            type="button"
                            role="menuitem"
                            className="flex w-full items-center px-3 py-1.5 text-left font-mono text-[11px] text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                            title={tab}
                            onClick={() => {
                              actions.switchEditorPick(tab);
                              setOpen(false);
                              setOpenSub(null);
                            }}
                          >
                            {tab.split("/").pop()}
                          </button>
                        ))
                      )}
                    </div>
                  ) : null}
                </div>
              );
            }

            let disabled = !ideReady;
            let title: string | undefined;

            if (entry.id === "back") {
              disabled = !ideReady || !actions?.canNavigateBack;
            } else if (entry.id === "forward") {
              disabled = !ideReady || !actions?.canNavigateForward;
            } else if (entry.id === "nextChange" || entry.id === "prevChange") {
              disabled = !ideReady || !actions?.canNavigateChange;
              if (!actions?.canNavigateChange && ideReady) {
                title = "No Git changes or repository unavailable";
              }
            }

            return (
              <button
                key={entry.id}
                type="button"
                role="menuitem"
                disabled={disabled}
                title={title ?? entry.title}
                className={`flex w-full items-center justify-between gap-8 px-3 py-1.5 text-left text-[12px] ${
                  disabled
                    ? "cursor-not-allowed text-[#6b6b6b]"
                    : "text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                }`}
                onClick={() => {
                  if (!disabled) run(entry.id);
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
