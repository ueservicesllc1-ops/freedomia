"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { editor } from "monaco-editor";
import Editor from "@monaco-editor/react";
import { IdeCommandPalette } from "@/components/ide/ide-command-palette";
import { AgentSelector } from "@/components/chat/agent-selector";
import { ChatInput } from "@/components/chat/chat-input";
import { ChatMessage } from "@/components/chat/chat-message";
import { ModelSelector } from "@/components/chat/model-selector";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { defaultChatModelId } from "@/lib/chat/provider-config";
import { useActiveChat } from "@/hooks/use-active-chat";
import { useHydrated } from "@/hooks/use-hydrated";
import { filterIdeTree, languageLabelFromPath } from "@/lib/ide/explorer-utils";
import type { IdeNode } from "@/types/ide";

const layoutStorageKey = "freedom_ide_layout_v1";
const editorStorageKey = "freedom_ide_editor_v1";
const explorerFoldersStorageKey = "freedom_ide_explorer_folders_v1";

const defaultExpandedFolders: Record<string, boolean> = {
  src: true,
  public: true,
};

const defaultOpenFiles = [
  ".env.local",
  "src/app/(app)/chat/page.tsx",
  "src/store/chat-store.tsx",
];

function fileGlyphLabel(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".tsx")) return "TSX";
  if (lower.endsWith(".ts")) return "TS";
  if (lower.endsWith(".json")) return "{}";
  if (lower.endsWith(".css")) return "CSS";
  if (lower.endsWith(".md")) return "MD";
  if (lower.endsWith(".env.local") || lower.endsWith(".env")) return "ENV";
  const dot = filePath.lastIndexOf(".");
  if (dot >= 0 && dot < filePath.length - 1) {
    const ext = filePath.slice(dot + 1, dot + 5).toUpperCase();
    return ext.length <= 4 ? ext : ext.slice(0, 4);
  }
  return "FILE";
}

function ExplorerFileGlyph({ filePath }: { filePath: string }) {
  const label = fileGlyphLabel(filePath);
  return (
    <span
      className="inline-flex h-[14px] min-w-[22px] items-center justify-center rounded border border-gray-600/60 bg-gray-800/50 px-0.5 font-mono text-[8px] font-semibold leading-none tracking-tight text-gray-400"
      aria-hidden
    >
      {label}
    </span>
  );
}

function ExplorerFolderGlyph({ expanded }: { expanded: boolean }) {
  return (
    <span className="inline-flex w-[22px] shrink-0 items-center justify-center text-gray-500" aria-hidden>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="text-gray-500">
        <path
          d="M2.5 4.5h3.2L6.8 3h6.7v9.5H2.5V4.5Z"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinejoin="round"
          fill={expanded ? "currentColor" : "none"}
          fillOpacity={expanded ? 0.12 : 0}
        />
      </svg>
    </span>
  );
}

function scrollExplorerFileIntoView(
  container: HTMLElement | null,
  filePath: string,
): void {
  if (!container || typeof CSS === "undefined" || !CSS.escape) return;
  try {
    const el = container.querySelector<HTMLElement>(`[data-explorer-file="${CSS.escape(filePath)}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  } catch {
    // ignore invalid selector edge cases
  }
}

function scrollExplorerDirIntoView(container: HTMLElement | null, dirPath: string): void {
  if (!container || typeof CSS === "undefined" || !CSS.escape) return;
  try {
    const el = container.querySelector<HTMLElement>(`[data-explorer-dir="${CSS.escape(dirPath)}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  } catch {
    // ignore
  }
}

const activityBarItems: { id: string; label: string; glyph: ReactNode }[] = [
  {
    id: "files",
    label: "Explorer",
    glyph: (
      <path
        d="M3 4.5h4l1-1.5h7v11H3V4.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    ),
  },
  {
    id: "search",
    label: "Search",
    glyph: (
      <>
        <circle cx="7" cy="7" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M10.2 10.2 13 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: "scm",
    label: "Source control",
    glyph: (
      <>
        <circle cx="7" cy="7" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M7 9.2V14M4.5 5.2 7 2.7 9.5 5.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  {
    id: "run",
    label: "Run",
    glyph: <path d="M6 4.5 12 8 6 11.5V4.5Z" fill="currentColor" />,
  },
  {
    id: "extensions",
    label: "Extensions",
    glyph: (
      <>
        <rect x="3" y="3" width="4.5" height="4.5" rx="0.8" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <rect x="9.5" y="3" width="4.5" height="4.5" rx="0.8" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <rect x="3" y="9.5" width="4.5" height="4.5" rx="0.8" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <rect x="9.5" y="9.5" width="4.5" height="4.5" rx="0.8" fill="none" stroke="currentColor" strokeWidth="1.2" />
      </>
    ),
  },
];

function loadInitialLayout() {
  if (typeof window === "undefined") {
    return {
      explorerWidth: 250,
      chatPanelWidth: 390,
      bottomPanelHeight: 124,
      bottomPanelOpen: true,
    };
  }

  try {
    const raw = window.localStorage.getItem(layoutStorageKey);
    if (!raw) {
      return {
        explorerWidth: 250,
        chatPanelWidth: 390,
        bottomPanelHeight: 124,
        bottomPanelOpen: true,
      };
    }
    const parsed = JSON.parse(raw) as {
      explorerWidth?: number;
      chatPanelWidth?: number;
      bottomPanelHeight?: number;
      bottomPanelOpen?: boolean;
    };
    return {
      explorerWidth: Math.min(420, Math.max(210, parsed.explorerWidth ?? 250)),
      chatPanelWidth: Math.min(620, Math.max(300, parsed.chatPanelWidth ?? 390)),
      bottomPanelHeight: Math.min(260, Math.max(96, parsed.bottomPanelHeight ?? 124)),
      bottomPanelOpen: parsed.bottomPanelOpen ?? true,
    };
  } catch {
    return {
      explorerWidth: 250,
      chatPanelWidth: 390,
      bottomPanelHeight: 124,
      bottomPanelOpen: true,
    };
  }
}

function loadInitialExpandedFolders(): Record<string, boolean> {
  if (typeof window === "undefined") {
    return { ...defaultExpandedFolders };
  }
  try {
    const raw = window.localStorage.getItem(explorerFoldersStorageKey);
    if (!raw) {
      return { ...defaultExpandedFolders };
    }
    const parsed = JSON.parse(raw) as { folders?: Record<string, boolean> };
    if (parsed.folders && typeof parsed.folders === "object") {
      return { ...defaultExpandedFolders, ...parsed.folders };
    }
  } catch {
    // fall through
  }
  return { ...defaultExpandedFolders };
}

function loadInitialEditor() {
  if (typeof window === "undefined") {
    return {
      openFiles: defaultOpenFiles,
      activeFile: defaultOpenFiles[1],
    };
  }

  try {
    const raw = window.localStorage.getItem(editorStorageKey);
    if (!raw) {
      return {
        openFiles: defaultOpenFiles,
        activeFile: defaultOpenFiles[1],
      };
    }
    const parsed = JSON.parse(raw) as {
      openFiles?: string[];
      activeFile?: string;
    };
    const openFiles = parsed.openFiles?.length ? parsed.openFiles : defaultOpenFiles;
    const activeFile = parsed.activeFile ?? openFiles[0];
    return {
      openFiles,
      activeFile,
    };
  } catch {
    return {
      openFiles: defaultOpenFiles,
      activeFile: defaultOpenFiles[1],
    };
  }
}

export default function ChatPage() {
  const hydrated = useHydrated();
  const [explorerWidth, setExplorerWidth] = useState(() => loadInitialLayout().explorerWidth);
  const [chatPanelWidth, setChatPanelWidth] = useState(() => loadInitialLayout().chatPanelWidth);
  const [bottomPanelHeight, setBottomPanelHeight] = useState(
    () => loadInitialLayout().bottomPanelHeight,
  );
  const [bottomPanelOpen, setBottomPanelOpen] = useState(() => loadInitialLayout().bottomPanelOpen);
  const [explorerFilter, setExplorerFilter] = useState("");
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 });
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>(
    () => loadInitialExpandedFolders(),
  );
  const [openFiles, setOpenFiles] = useState(() => loadInitialEditor().openFiles);
  const [activeFile, setActiveFile] = useState(() => loadInitialEditor().activeFile);
  const [treeData, setTreeData] = useState<IdeNode[]>([]);
  const [fileContentMap, setFileContentMap] = useState<Record<string, string>>({});
  const [activeBottomTab, setActiveBottomTab] = useState<"terminal" | "output" | "problems">(
    "terminal",
  );
  const isChatResizingRef = useRef(false);
  const isExplorerResizingRef = useRef(false);
  const isBottomResizingRef = useRef(false);
  const {
    isResponding,
    createConversation,
    setConversationAgent,
    setConversationModel,
    sendMessage,
    activeConversation,
    activeMessages,
  } = useActiveChat();
  const hasConversation = activeMessages.length > 0;
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const explorerScrollRef = useRef<HTMLDivElement>(null);
  const composerInputRef = useRef<HTMLInputElement>(null);
  const monacoEditorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

  const activeEditorContent = useMemo(
    () =>
      fileContentMap[activeFile] ??
      [`// ${activeFile}`, "", "export const note = \"Loading file preview...\";"].join("\n"),
    [fileContentMap, activeFile],
  );

  const filteredTreeData = useMemo(
    () => filterIdeTree(treeData, explorerFilter),
    [treeData, explorerFilter],
  );

  const languageLabel = useMemo(() => languageLabelFromPath(activeFile), [activeFile]);

  const toggleFolder = (path: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [path]: !prev[path],
    }));
  };

  const openFileInEditor = (filePath: string) => {
    setOpenFiles((prev) => (prev.includes(filePath) ? prev : [...prev, filePath]));
    setActiveFile(filePath);
  };

  const revealInExplorer = (filePath: string) => {
    const segments = filePath.split("/");
    const foldersToExpand: string[] = [];
    if (segments.length > 1) {
      let current = "";
      for (let index = 0; index < segments.length - 1; index += 1) {
        current = current ? `${current}/${segments[index]}` : segments[index];
        foldersToExpand.push(current);
      }
    }

    setExpandedFolders((prev) => {
      const next = { ...prev };
      foldersToExpand.forEach((folderPath) => {
        next[folderPath] = true;
      });
      return next;
    });

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollExplorerFileIntoView(explorerScrollRef.current, filePath);
      });
    });
  };

  const revealFolderInExplorer = (folderPath: string) => {
    const segments = folderPath.split("/").filter(Boolean);
    const foldersToExpand: string[] = [];
    let current = "";
    for (let i = 0; i < segments.length; i += 1) {
      current = current ? `${current}/${segments[i]}` : segments[i];
      foldersToExpand.push(current);
    }
    setExpandedFolders((prev) => {
      const next = { ...prev };
      foldersToExpand.forEach((folder) => {
        next[folder] = true;
      });
      return next;
    });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollExplorerDirIntoView(explorerScrollRef.current, folderPath);
      });
    });
  };

  const closeFileTab = (filePath: string) => {
    setOpenFiles((prev) => {
      const next = prev.filter((file) => file !== filePath);
      if (next.length === 0) {
        return [defaultOpenFiles[0]];
      }
      if (activeFile === filePath) {
        setActiveFile(next[next.length - 1]);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(
      layoutStorageKey,
      JSON.stringify({
        explorerWidth,
        chatPanelWidth,
        bottomPanelHeight,
        bottomPanelOpen,
      }),
    );
  }, [explorerWidth, chatPanelWidth, bottomPanelHeight, bottomPanelOpen, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(
      editorStorageKey,
      JSON.stringify({
        openFiles,
        activeFile,
      }),
    );
  }, [openFiles, activeFile, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(
      explorerFoldersStorageKey,
      JSON.stringify({ folders: expandedFolders }),
    );
  }, [expandedFolders, hydrated]);

  useEffect(() => {
    if (!hydrated) return;

    const fetchTree = async () => {
      try {
        const response = await fetch("/api/ide/tree");
        const payload = (await response.json()) as { ok: boolean; data?: IdeNode[] };
        if (response.ok && payload.ok && payload.data) {
          setTreeData(payload.data);
        }
      } catch {
        // Keep current state when tree loading fails.
      }
    };

    void fetchTree();
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || !activeFile || fileContentMap[activeFile]) return;

    const fetchFile = async () => {
      try {
        const response = await fetch(`/api/ide/file?path=${encodeURIComponent(activeFile)}`);
        const payload = (await response.json()) as {
          ok: boolean;
          data?: { path: string; content: string };
        };
        if (response.ok && payload.ok && payload.data) {
          setFileContentMap((prev) => ({
            ...prev,
            [payload.data!.path]: payload.data!.content,
          }));
        }
      } catch {
        // Keep fallback preview when file loading fails.
      }
    };

    void fetchFile();
  }, [activeFile, hydrated, fileContentMap]);

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if (isChatResizingRef.current) {
        const nextWidth = window.innerWidth - event.clientX;
        const clampedWidth = Math.min(620, Math.max(300, nextWidth));
        setChatPanelWidth(clampedWidth);
      }

      if (isExplorerResizingRef.current) {
        const nextWidth = event.clientX - 46;
        const clampedWidth = Math.min(420, Math.max(210, nextWidth));
        setExplorerWidth(clampedWidth);
      }

      if (isBottomResizingRef.current) {
        const nextHeight = window.innerHeight - event.clientY - 8;
        const clampedHeight = Math.min(260, Math.max(96, nextHeight));
        setBottomPanelHeight(clampedHeight);
      }
    };

    const handleMouseUp = () => {
      isChatResizingRef.current = false;
      isExplorerResizingRef.current = false;
      isBottomResizingRef.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  useEffect(() => {
    if (!messagesContainerRef.current) return;
    messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
  }, [activeMessages, isResponding]);

  useEffect(() => {
    if (!hydrated) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.shiftKey && event.key.toLowerCase() === "p") {
        event.preventDefault();
        setCommandPaletteOpen((open) => !open);
        return;
      }
      if (mod && event.key.toLowerCase() === "j" && !event.shiftKey) {
        event.preventDefault();
        setBottomPanelOpen((open) => !open);
        return;
      }
      if (mod && event.key.toLowerCase() === "l" && !event.shiftKey) {
        event.preventDefault();
        if (document.activeElement === composerInputRef.current) {
          monacoEditorRef.current?.focus();
        } else {
          composerInputRef.current?.focus();
        }
        return;
      }
      if (event.altKey && event.shiftKey && event.key.toLowerCase() === "c") {
        event.preventDefault();
        composerInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hydrated]);

  if (!hydrated) {
    return (
      <section className="h-full bg-[#0f1117] p-2">
        <div className="h-full rounded-md border border-border/80 bg-[#11151e]" />
      </section>
    );
  }

  const renderExplorerNode = (node: IdeNode, depth = 0): ReactNode => {
    if (node.type === "directory") {
      const expanded = expandedFolders[node.path] ?? false;
      return (
        <div key={node.path}>
          <button
            type="button"
            data-explorer-dir={node.path}
            onClick={() => toggleFolder(node.path)}
            className="flex w-full items-center gap-1 rounded px-1 py-1 text-left text-[11px] font-medium text-gray-300 hover:bg-white/5 hover:text-gray-100"
            style={{ paddingLeft: `${depth * 10 + 4}px` }}
          >
            <span className="w-3 shrink-0 text-[10px] text-gray-500">{expanded ? "▾" : "▸"}</span>
            <ExplorerFolderGlyph expanded={expanded} />
            <span className="truncate">{node.name}</span>
          </button>
          {expanded && node.children
            ? node.children.map((child) => renderExplorerNode(child, depth + 1))
            : null}
        </div>
      );
    }

    return (
      <button
        key={node.path}
        type="button"
        data-explorer-file={node.path}
        onClick={() => openFileInEditor(node.path)}
        className={`flex w-full items-center gap-1.5 rounded py-0.5 pr-1 text-left text-[11px] ${
          activeFile === node.path
            ? "bg-indigo-500/20 text-indigo-100"
            : "text-gray-400 hover:bg-white/5 hover:text-gray-200"
        }`}
        style={{ paddingLeft: `${depth * 10 + 24}px` }}
      >
        <ExplorerFileGlyph filePath={node.path} />
        <span className="min-w-0 truncate">{node.name}</span>
      </button>
    );
  };

  return (
    <section className="flex h-full flex-col bg-[#0f1117] p-2">
      <div
        className="grid flex-1 overflow-hidden rounded-md border border-border/80 bg-[#11151e]"
        style={{
          gridTemplateColumns: `46px ${explorerWidth}px 6px minmax(0,1fr) 6px ${chatPanelWidth}px`,
        }}
      >
        <aside className="border-r border-border/80 bg-[#0d1017]">
          <div className="flex h-full flex-col items-center gap-1 py-2">
            {activityBarItems.map((item, index) => (
              <button
                key={item.id}
                type="button"
                title={item.label}
                className={`flex h-9 w-9 items-center justify-center rounded-md ${
                  index === 0
                    ? "bg-indigo-500/20 text-indigo-100"
                    : "text-gray-500 hover:bg-white/5 hover:text-gray-300"
                }`}
              >
                <svg
                  viewBox="0 0 16 16"
                  className="h-[18px] w-[18px] shrink-0"
                  fill="none"
                  aria-hidden
                >
                  {item.glyph}
                </svg>
              </button>
            ))}
          </div>
        </aside>

        <aside className="border-r border-border/80 bg-[#111722]">
          <div className="space-y-2 border-b border-border/80 px-3 py-2">
            <p className="text-[11px] font-semibold tracking-wide text-gray-300">EXPLORER</p>
            <input
              type="search"
              value={explorerFilter}
              onChange={(event) => setExplorerFilter(event.target.value)}
              placeholder="Filter files…"
              className="w-full rounded border border-border/60 bg-[#0f1421] px-2 py-1 text-[11px] text-gray-200 outline-none placeholder:text-gray-600 focus:border-indigo-400/30"
              aria-label="Filter explorer files"
            />
          </div>
          <div ref={explorerScrollRef} className="space-y-1 overflow-y-auto p-2 text-xs">
            {treeData.length === 0 ? (
              <p className="px-1 text-[11px] text-gray-500">Loading files...</p>
            ) : null}
            {filteredTreeData.length === 0 && treeData.length > 0 ? (
              <p className="px-1 text-[11px] text-gray-500">No files match this filter.</p>
            ) : null}
            {filteredTreeData.map((node) => renderExplorerNode(node))}
          </div>
        </aside>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize explorer panel"
          onMouseDown={() => {
            isExplorerResizingRef.current = true;
            document.body.style.cursor = "col-resize";
            document.body.style.userSelect = "none";
          }}
          className="cursor-col-resize border-r border-border/70 bg-[#0f1421] hover:bg-indigo-500/20"
        />

        <div className="flex flex-col overflow-hidden">
          <div className="flex h-10 min-w-0 items-center gap-1 overflow-x-auto border-b border-border/80 bg-[#121826] px-2">
            {openFiles.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveFile(tab)}
                className={`group flex shrink-0 items-center gap-2 rounded-t px-3 py-1.5 text-[11px] ${
                  activeFile === tab
                    ? "bg-[#1b2438] text-gray-100"
                    : "text-gray-400 hover:bg-white/5 hover:text-gray-200"
                }`}
              >
                <ExplorerFileGlyph filePath={tab} />
                <span>{tab.split("/").pop()}</span>
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(event) => {
                    event.stopPropagation();
                    closeFileTab(tab);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      closeFileTab(tab);
                    }
                  }}
                  className="text-[10px] opacity-0 transition-opacity group-hover:opacity-80 hover:text-white"
                >
                  x
                </span>
              </button>
            ))}
            <div className="ml-auto">
              <Button
                variant="ghost"
                className="h-7 px-2 text-[11px]"
                onClick={() => revealInExplorer(activeFile)}
              >
                Reveal in Explorer
              </Button>
            </div>
          </div>
          <div className="flex h-7 min-w-0 items-center gap-0.5 overflow-x-auto border-b border-border/70 bg-[#0f1421] px-2 text-[11px] text-gray-400">
            {activeFile.split("/").map((segment, index, allSegments) => {
              const pathUpTo = allSegments.slice(0, index + 1).join("/");
              const isLast = index === allSegments.length - 1;
              return (
                <span key={`${pathUpTo}-${index}`} className="inline-flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    className={`max-w-[200px] truncate rounded px-0.5 hover:bg-white/5 hover:text-gray-200 ${
                      isLast ? "text-gray-300" : ""
                    }`}
                    title={pathUpTo}
                    onClick={() => {
                      if (isLast) {
                        revealInExplorer(pathUpTo);
                      } else {
                        revealFolderInExplorer(pathUpTo);
                      }
                    }}
                  >
                    {segment}
                  </button>
                  {index < allSegments.length - 1 ? <span className="text-gray-600">/</span> : null}
                </span>
              );
            })}
          </div>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0f1421]">
            <div className="min-h-0 flex-1" key={activeFile}>
              <Editor
                theme="vs-dark"
                path={activeFile}
                value={activeEditorContent}
                height="100%"
                onMount={(ed) => {
                  monacoEditorRef.current = ed;
                  ed.onDidChangeCursorPosition((ev) => {
                    setCursorPos({
                      line: ev.position.lineNumber,
                      column: ev.position.column,
                    });
                  });
                }}
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  fontSize: 12,
                  lineHeight: 20,
                  smoothScrolling: true,
                  wordWrap: "on",
                  scrollBeyondLastLine: false,
                  lineNumbers: "on",
                  renderLineHighlight: "line",
                }}
              />
            </div>
            <div className="flex h-[22px] shrink-0 items-center gap-4 border-t border-border/60 bg-[#0c1018] px-2.5 text-[10px] text-gray-500">
              <span className="font-mono text-gray-400">
                Ln {cursorPos.line}, Col {cursorPos.column}
              </span>
              <span className="hidden sm:inline">{languageLabel}</span>
              <span className="hidden md:inline">UTF-8</span>
              <span className="hidden md:inline">LF</span>
              <span className="ml-auto text-amber-200/70">Read-only</span>
            </div>
          </div>
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize chat panel"
          onMouseDown={() => {
            isChatResizingRef.current = true;
            document.body.style.cursor = "col-resize";
            document.body.style.userSelect = "none";
          }}
          className="cursor-col-resize border-l border-r border-border/70 bg-[#0f1421] hover:bg-indigo-500/20"
        />

        <aside className="flex flex-col border-l border-border/80 bg-[#121826]">
          <div className="border-b border-border/80 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wide text-gray-400">CHAT</span>
              <Button
                className="h-6 px-2 text-[10px]"
                title="New chat"
                onClick={createConversation}
              >
                +
              </Button>
            </div>
          </div>

          <div
            ref={messagesContainerRef}
            className="flex-1 space-y-2 overflow-y-auto bg-[#0f1421] px-2.5 py-2.5"
          >
            {hasConversation ? (
              activeMessages.map((message) => <ChatMessage key={message.id} message={message} />)
            ) : (
              <EmptyState
                title="No conversation selected"
                description="Create a new chat and start working with your Freedom AI agent."
                actionLabel="New chat"
                onAction={createConversation}
              />
            )}
            {isResponding ? (
              <p className="text-[11px] font-medium text-indigo-200/80">Generating response...</p>
            ) : null}
          </div>

          <div className="border-t border-border/80 bg-[#111722] p-2">
            <div className="mb-1.5 flex flex-col gap-1">
              <AgentSelector
                value={activeConversation?.agentId ?? "dev-agent"}
                onChange={setConversationAgent}
                mode="ide"
              />
              <ModelSelector
                value={activeConversation?.modelId ?? defaultChatModelId}
                onChange={setConversationModel}
              />
            </div>
            <ChatInput
              onSend={sendMessage}
              isSending={isResponding}
              mode="ide"
              ideInputRef={composerInputRef}
            />
          </div>
        </aside>
      </div>

      {bottomPanelOpen ? (
        <>
          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize bottom panel"
            onMouseDown={() => {
              isBottomResizingRef.current = true;
              document.body.style.cursor = "row-resize";
              document.body.style.userSelect = "none";
            }}
            className="mt-2 h-1.5 cursor-row-resize rounded bg-[#0f1421] hover:bg-indigo-500/20"
          />

          <div
            className="mt-2 flex min-h-0 flex-col overflow-hidden rounded-md border border-border/80 bg-[#0f1421]"
            style={{ height: bottomPanelHeight }}
          >
            <div className="flex h-8 shrink-0 items-center gap-3 border-b border-border/80 px-3 text-[11px] text-gray-400">
              <button
                type="button"
                onClick={() => setActiveBottomTab("terminal")}
                className={activeBottomTab === "terminal" ? "text-gray-200" : "hover:text-gray-200"}
              >
                Terminal
              </button>
              <button
                type="button"
                onClick={() => setActiveBottomTab("output")}
                className={activeBottomTab === "output" ? "text-gray-200" : "hover:text-gray-200"}
              >
                Output
              </button>
              <button
                type="button"
                onClick={() => setActiveBottomTab("problems")}
                className={activeBottomTab === "problems" ? "text-gray-200" : "hover:text-gray-200"}
              >
                Problems
              </button>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-[10px] text-gray-500">PORTS</span>
                <button
                  type="button"
                  className="rounded px-1.5 py-0.5 text-[10px] text-gray-500 hover:bg-white/5 hover:text-gray-300"
                  title="Hide panel (Ctrl/Cmd+J)"
                  onClick={() => setBottomPanelOpen(false)}
                >
                  Hide
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 font-mono text-[11px] leading-relaxed text-gray-400">
              {activeBottomTab === "terminal" ? (
                <>
                  <p>PS E:\freedomia&gt; npm run dev</p>
                  <p className="text-gray-500">ready - started server on http://localhost:3000</p>
                </>
              ) : null}
              {activeBottomTab === "output" ? (
                <>
                  <p>[chat-engine] provider=anthropic fallback=false</p>
                  <p>[chat-store] messages persisted successfully</p>
                </>
              ) : null}
              {activeBottomTab === "problems" ? (
                <>
                  <p>0 Errors</p>
                  <p>0 Warnings</p>
                </>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        <button
          type="button"
          className="mt-2 flex h-7 w-full items-center justify-center gap-2 rounded border border-border/60 bg-[#0f1421] text-[11px] text-gray-500 hover:bg-white/5 hover:text-gray-300"
          onClick={() => setBottomPanelOpen(true)}
        >
          <span>Terminal / Output / Problems</span>
          <span className="text-[10px] text-gray-600">Ctrl+J</span>
        </button>
      )}

      <IdeCommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        commands={[
          { id: "focus-chat", label: "Chat: Focus composer", keywords: ["ai", "message", "input"] },
          { id: "focus-editor", label: "Editor: Focus code", keywords: ["monaco", "editor"] },
          {
            id: "toggle-panel",
            label: "View: Toggle bottom panel",
            keywords: ["terminal", "output", "panel"],
          },
          { id: "reveal-file", label: "Explorer: Reveal active file", keywords: ["tree", "file"] },
          { id: "new-chat", label: "Chat: New conversation", keywords: ["conversation", "thread"] },
        ]}
        onRun={(id) => {
          if (id === "focus-chat") composerInputRef.current?.focus();
          if (id === "focus-editor") monacoEditorRef.current?.focus();
          if (id === "toggle-panel") setBottomPanelOpen((open) => !open);
          if (id === "reveal-file") revealInExplorer(activeFile);
          if (id === "new-chat") createConversation();
        }}
      />
    </section>
  );
}
