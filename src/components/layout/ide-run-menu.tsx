"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useIdeRun } from "@/contexts/ide-run-context";

type Entry =
  | { type: "item"; id: string; label: string; shortcut?: string }
  | { type: "sep" }
  | { type: "sub"; id: "newBp"; label: string };

const structure: Entry[] = [
  { type: "item", id: "startDebugging", label: "Start Debugging", shortcut: "F5" },
  {
    type: "item",
    id: "runWithoutDebugging",
    label: "Run Without Debugging",
    shortcut: "Ctrl+F5",
  },
  { type: "item", id: "stopDebugging", label: "Stop Debugging", shortcut: "Shift+F5" },
  {
    type: "item",
    id: "restartDebugging",
    label: "Restart Debugging",
    shortcut: "Ctrl+Shift+F5",
  },
  { type: "sep" },
  { type: "item", id: "openConfigurations", label: "Open Configurations" },
  { type: "item", id: "addConfiguration", label: "Add Configuration…" },
  { type: "sep" },
  { type: "item", id: "stepOver", label: "Step Over", shortcut: "F10" },
  { type: "item", id: "stepInto", label: "Step Into", shortcut: "F11" },
  { type: "item", id: "stepOut", label: "Step Out", shortcut: "Shift+F11" },
  { type: "item", id: "continueDebug", label: "Continue", shortcut: "F5" },
  { type: "sep" },
  { type: "item", id: "toggleBreakpoint", label: "Toggle Breakpoint", shortcut: "F9" },
  { type: "sub", id: "newBp", label: "New Breakpoint" },
  { type: "sep" },
  { type: "item", id: "enableAllBp", label: "Enable All Breakpoints" },
  { type: "item", id: "disableAllBp", label: "Disable All Breakpoints" },
  { type: "item", id: "removeAllBp", label: "Remove All Breakpoints" },
  { type: "sep" },
  {
    type: "item",
    id: "installDebuggers",
    label: "Install Additional Debuggers…",
  },
];

export function IdeRunMenu() {
  const pathname = usePathname();
  const { actions } = useIdeRun();
  const [open, setOpen] = useState(false);
  const [openSub, setOpenSub] = useState<"newBp" | null>(null);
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
        case "startDebugging":
          actions.startDebugging();
          break;
        case "runWithoutDebugging":
          actions.runWithoutDebugging();
          break;
        case "stopDebugging":
          actions.stopDebugging();
          break;
        case "restartDebugging":
          actions.restartDebugging();
          break;
        case "openConfigurations":
          actions.openConfigurations();
          break;
        case "addConfiguration":
          actions.addConfiguration();
          break;
        case "stepOver":
          actions.stepOver();
          break;
        case "stepInto":
          actions.stepInto();
          break;
        case "stepOut":
          actions.stepOut();
          break;
        case "continueDebug":
          actions.continueDebug();
          break;
        case "toggleBreakpoint":
          actions.toggleBreakpoint();
          break;
        case "enableAllBp":
          actions.enableAllBreakpoints();
          break;
        case "disableAllBp":
          actions.disableAllBreakpoints();
          break;
        case "removeAllBp":
          actions.removeAllBreakpoints();
          break;
        case "installDebuggers":
          actions.installAdditionalDebuggers();
          break;
        default:
          break;
      }
    },
    [actions],
  );

  const runSub = useCallback(
    (id: string) => {
      if (!actions) return;
      setOpen(false);
      setOpenSub(null);
      if (id === "conditional") actions.newBreakpointConditional();
      if (id === "logpoint") actions.newBreakpointLogpoint();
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
        Run
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute left-0 top-full z-[200] mt-0.5 min-w-[320px] max-w-[min(100vw-16px,400px)] overflow-visible rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          {structure.map((entry, index) => {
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
                      className="absolute left-full top-0 z-[201] ml-px min-w-[220px] overflow-hidden rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
                      role="menu"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        className="flex w-full px-3 py-1.5 text-left text-[12px] text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                        onClick={() => runSub("conditional")}
                      >
                        Conditional Breakpoint…
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="flex w-full px-3 py-1.5 text-left text-[12px] text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                        onClick={() => runSub("logpoint")}
                      >
                        Logpoint…
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            }

            if (!actions) {
              return (
                <button
                  key={entry.id}
                  type="button"
                  disabled
                  className="flex w-full cursor-not-allowed items-center justify-between gap-8 px-3 py-1.5 text-left text-[12px] text-[#6b6b6b]"
                >
                  <span>{entry.label}</span>
                  {entry.shortcut ? (
                    <span className="shrink-0 font-mono text-[10px] text-[#8f8f8f]">
                      {entry.shortcut}
                    </span>
                  ) : null}
                </button>
              );
            }

            let disabled = !ideReady;
            let title: string | undefined;

            if (entry.id === "stopDebugging") {
              disabled = !ideReady || !actions.canStop;
            } else if (entry.id === "restartDebugging") {
              disabled = !ideReady || !actions.canRestart;
            } else if (
              entry.id === "stepOver" ||
              entry.id === "stepInto" ||
              entry.id === "stepOut" ||
              entry.id === "continueDebug"
            ) {
              disabled = !ideReady || !actions.canStep;
              if (!actions.canStep && ideReady) {
                title = "Requires a paused debug session (not available in this web IDE yet)";
              }
            } else if (entry.id === "openConfigurations") {
              disabled = !ideReady || !actions.openConfigurationsAvailable;
            }

            return (
              <button
                key={entry.id}
                type="button"
                role="menuitem"
                disabled={disabled}
                title={title}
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
