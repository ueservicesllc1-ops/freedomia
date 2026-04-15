"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useIdeWorkspace } from "@/contexts/ide-workspace-context";
import { loadRecentWorkspaces } from "@/lib/ide/recent-workspaces";

const NEEDS_IDE = new Set([
  "new",
  "open",
  "openFolder",
  "openRecent",
  "save",
  "saveAs",
  "close",
]);

type MenuItem =
  | { type: "item"; id: string; label: string; shortcut?: string; disabled?: boolean }
  | { type: "sep" };

const fileMenuStructure: MenuItem[] = [
  { type: "item", id: "new", label: "New File", shortcut: "Ctrl+N" },
  { type: "item", id: "open", label: "Open File…", shortcut: "Ctrl+O" },
  { type: "item", id: "openFolder", label: "Open Folder…", shortcut: "Ctrl+K Ctrl+O" },
  { type: "item", id: "openRecent", label: "Open Recent", shortcut: "Ctrl+R" },
  { type: "sep" },
  { type: "item", id: "save", label: "Save", shortcut: "Ctrl+S" },
  { type: "item", id: "saveAs", label: "Save Workspace As…", shortcut: "Ctrl+Shift+S" },
  { type: "sep" },
  { type: "item", id: "prefs", label: "Preferences", shortcut: "Ctrl+," },
  { type: "sep" },
  { type: "item", id: "close", label: "Close Editor", shortcut: "Ctrl+W" },
  { type: "item", id: "exit", label: "Exit", shortcut: "Alt+F4" },
];

export function IdeFileMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const { actions } = useIdeWorkspace();
  const [open, setOpen] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const ideReady = pathname === "/chat" && actions !== null;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setRecentOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const run = useCallback(
    async (id: string) => {
      setRecentOpen(false);
      if (id === "exit") {
        if (actions?.exitSession) {
          actions.exitSession();
        } else {
          await fetch("/api/auth/logout", { method: "POST" });
          router.push("/login");
          router.refresh();
        }
        setOpen(false);
        return;
      }
      if (!actions) return;
      if (id === "new") actions.newUntitledFile();
      if (id === "open") actions.openLocalFileDialog();
      if (id === "openFolder") actions.openDemoFolder();
      if (id === "openRecent") {
        setRecentOpen((v) => !v);
        return;
      }
      if (id === "save") actions.saveWorkspace();
      if (id === "saveAs") actions.saveWorkspaceAs();
      if (id === "close") actions.closeActiveEditorTab();
      if (id !== "openRecent") setOpen(false);
    },
    [actions, router],
  );

  const recent = loadRecentWorkspaces();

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
        File
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute left-0 top-full z-[200] mt-0.5 min-w-[280px] overflow-hidden rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          {fileMenuStructure.map((item, index) => {
            if (item.type === "sep") {
              return <div key={`sep-${index}`} className="my-1 h-px bg-[#3c3c3c]" />;
            }

            if (item.id === "prefs") {
              return (
                <Link
                  key={item.id}
                  href="/settings"
                  role="menuitem"
                  className="flex w-full items-center justify-between gap-6 px-3 py-1.5 text-left text-[12px] text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                  onClick={() => setOpen(false)}
                >
                  <span>{item.label}</span>
                  {item.shortcut ? (
                    <span className="font-mono text-[10px] text-[#8f8f8f]">{item.shortcut}</span>
                  ) : null}
                </Link>
              );
            }

            const needsIde = NEEDS_IDE.has(item.id);
            const disabled = needsIde && !ideReady;

            return (
              <div key={item.id} className="relative">
                <button
                  type="button"
                  role="menuitem"
                  disabled={Boolean(disabled)}
                  className={`flex w-full items-center justify-between gap-6 px-3 py-1.5 text-left text-[12px] ${
                    disabled
                      ? "cursor-not-allowed text-[#6b6b6b]"
                      : "text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                  }`}
                  onClick={() => {
                    if (!disabled) void run(item.id);
                  }}
                >
                  <span>{item.label}</span>
                  {item.shortcut ? (
                    <span className="font-mono text-[10px] text-[#8f8f8f]">{item.shortcut}</span>
                  ) : null}
                </button>

                {item.id === "openRecent" && recentOpen && recent.length > 0 ? (
                  <div className="absolute left-full top-0 z-[201] ml-px min-w-[220px] overflow-hidden rounded border border-[#3c3c3c] bg-[#252526] py-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
                    {recent.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        className="block w-full truncate px-3 py-1.5 text-left text-[11px] text-[#cccccc] hover:bg-[#2a2d2e] hover:text-white"
                        onClick={() => {
                          if (actions) actions.applyRecentWorkspace(entry.id);
                          setOpen(false);
                          setRecentOpen(false);
                        }}
                      >
                        {entry.name}
                      </button>
                    ))}
                  </div>
                ) : null}

                {item.id === "openRecent" && recentOpen && recent.length === 0 ? (
                  <div className="absolute left-full top-0 z-[201] ml-px min-w-[200px] rounded border border-[#3c3c3c] bg-[#252526] px-3 py-2 text-[11px] text-[#8f8f8f] shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
                    No recent workspaces
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
