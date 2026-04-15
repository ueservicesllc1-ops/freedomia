"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import type { editor } from "monaco-editor";
import { IdeCommandPalette } from "@/components/ide/ide-command-palette";
import { IdeChatComposer, type IdeChatComposerHandle } from "@/components/ide/ide-chat-composer";
import { IdeQuickOpen } from "@/components/ide/ide-quick-open";
import { IdeFindInFilesPanel } from "@/components/ide/ide-find-in-files-panel";
import { IdeInlineEditModal } from "@/components/ide/ide-inline-edit-modal";
import { IdeMonacoEditor } from "@/components/ide/ide-monaco-editor";
import { IdeTerminalPanel, type IdeTerminalHandle } from "@/components/ide/ide-terminal-panel";
import { AgentSelector } from "@/components/chat/agent-selector";
import { ChatMessage } from "@/components/chat/chat-message";
import { ModelSelector } from "@/components/chat/model-selector";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { defaultChatModelId } from "@/lib/chat/provider-config";
import { useActiveChat } from "@/hooks/use-active-chat";
import { useHydrated } from "@/hooks/use-hydrated";
import { IdeApplyCodeProvider, type IdeApplyCodeActions } from "@/contexts/ide-apply-code-context";
import { useIdeEditor, type IdeEditorActions } from "@/contexts/ide-editor-context";
import { useIdeGo, type IdeGoActions } from "@/contexts/ide-go-context";
import { useIdeRun, type IdeRunActions } from "@/contexts/ide-run-context";
import { useIdeView, type IdeViewActions } from "@/contexts/ide-view-context";
import { useIdeWorkspace, type IdeWorkspaceActions } from "@/contexts/ide-workspace-context";
import {
  collectFilePathsFromIdeTree,
  filterIdeTree,
  languageLabelFromPath,
  monacoLanguageIdFromPath,
} from "@/lib/ide/explorer-utils";
import { loadEditorPreferences, type StoredEditorPreferences } from "@/lib/ide/editor-preferences";
import { fenceLanguageToFileExtension } from "@/lib/ide/fence-language";
import { searchAcrossFiles, type FindInFilesMatch } from "@/lib/ide/find-in-files";
import {
  appendConfigurationToLaunchJson,
  DEFAULT_LAUNCH_JSON,
  extractDebugCommandFromLaunchJson,
  LAUNCH_JSON_PATH,
} from "@/lib/ide/launch-config";
import { MonacoGoCommands } from "@/lib/ide/monaco-go-commands";
import { MonacoEditorCommands, runMonacoEditorAction } from "@/lib/ide/monaco-editor-actions";
import { runSelectionMenuAction } from "@/lib/ide/monaco-selection-actions";
import { indexWorkspaceSymbols } from "@/lib/ide/workspace-symbols";
import { pushRecentWorkspace } from "@/lib/ide/recent-workspaces";
import {
  loadWorkspaceSnapshot,
  pickVirtualFileContents,
  saveWorkspaceSnapshot,
} from "@/lib/ide/workspace-snapshot";
import { IDE_DEMO_TREE } from "@/mocks/ide-demo-tree";
import type { IdeNode } from "@/types/ide";

type IdeNavLocation = { file: string; line: number; column: number };

type IdeLineBp = { line: number; enabled: boolean; condition?: string; logMessage?: string };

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

type InitialIdeState = {
  explorerWidth: number;
  chatPanelWidth: number;
  bottomPanelHeight: number;
  bottomPanelOpen: boolean;
  expandedFolders: Record<string, boolean>;
  openFiles: string[];
  activeFile: string;
  treeSource: "live" | "mock-demo";
  treeData: IdeNode[];
  fileContentMap: Record<string, string>;
};

/** Prefer last File → Save snapshot; otherwise granular IDE keys / defaults. */
function loadInitialIdeState(): InitialIdeState {
  const snap = loadWorkspaceSnapshot();
  if (snap) {
    return {
      explorerWidth: snap.explorerWidth,
      chatPanelWidth: snap.chatPanelWidth,
      bottomPanelHeight: snap.bottomPanelHeight,
      bottomPanelOpen: snap.bottomPanelOpen,
      expandedFolders: snap.expandedFolders,
      openFiles: snap.openFiles,
      activeFile: snap.activeFile,
      treeSource: snap.treeSource,
      treeData: snap.treeSource === "mock-demo" ? IDE_DEMO_TREE : [],
      fileContentMap: snap.virtualFileContents ?? {},
    };
  }
  const layout = loadInitialLayout();
  const editor = loadInitialEditor();
  return {
    explorerWidth: layout.explorerWidth,
    chatPanelWidth: layout.chatPanelWidth,
    bottomPanelHeight: layout.bottomPanelHeight,
    bottomPanelOpen: layout.bottomPanelOpen,
    expandedFolders: loadInitialExpandedFolders(),
    openFiles: editor.openFiles,
    activeFile: editor.activeFile,
    treeSource: "live",
    treeData: [],
    fileContentMap: {},
  };
}

export default function ChatPage() {
  const hydrated = useHydrated();
  const [initialIde] = useState(() => loadInitialIdeState());
  const [explorerWidth, setExplorerWidth] = useState(initialIde.explorerWidth);
  const [chatPanelWidth, setChatPanelWidth] = useState(initialIde.chatPanelWidth);
  const [bottomPanelHeight, setBottomPanelHeight] = useState(initialIde.bottomPanelHeight);
  const [bottomPanelOpen, setBottomPanelOpen] = useState(initialIde.bottomPanelOpen);
  const [explorerFilter, setExplorerFilter] = useState("");
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [inlineEditOpen, setInlineEditOpen] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 });
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>(
    initialIde.expandedFolders,
  );
  const [openFiles, setOpenFiles] = useState(initialIde.openFiles);
  const [activeFile, setActiveFile] = useState(initialIde.activeFile);
  const [treeData, setTreeData] = useState<IdeNode[]>(initialIde.treeData);
  const [treeSource, setTreeSource] = useState<"live" | "mock-demo">(initialIde.treeSource);
  const [fileContentMap, setFileContentMap] = useState<Record<string, string>>(
    initialIde.fileContentMap,
  );
  const [activeBottomTab, setActiveBottomTab] = useState<
    "terminal" | "output" | "problems" | "search"
  >("terminal");
  const [findInFilesResults, setFindInFilesResults] = useState<FindInFilesMatch[]>([]);
  const [findInFilesSearching, setFindInFilesSearching] = useState(false);
  const [findInFilesPanelKey, setFindInFilesPanelKey] = useState(0);
  const [findInFilesInitialQuery, setFindInFilesInitialQuery] = useState("");
  const [editorPrefs, setEditorPrefs] = useState<StoredEditorPreferences>({});
  const isChatResizingRef = useRef(false);
  const isExplorerResizingRef = useRef(false);
  const isBottomResizingRef = useRef(false);
  const liveRecentPushedRef = useRef(false);
  const openFileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { register: registerIdeWorkspace } = useIdeWorkspace();
  const { register: registerIdeEditor } = useIdeEditor();
  const { register: registerIdeView } = useIdeView();
  const { register: registerIdeGo } = useIdeGo();
  const { register: registerIdeRun } = useIdeRun();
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
  const activeFileRef = useRef(activeFile);
  activeFileRef.current = activeFile;
  const lastEditRef = useRef<IdeNavLocation | null>(null);
  const composerHandleRef = useRef<IdeChatComposerHandle | null>(null);
  const [backStack, setBackStack] = useState<IdeNavLocation[]>([]);
  const [forwardStack, setForwardStack] = useState<IdeNavLocation[]>([]);
  const [quickOpen, setQuickOpen] = useState<null | "file" | "symbol">(null);
  const [gitHunks, setGitHunks] = useState<{ path: string; line: number }[]>([]);
  const changeNavIdxRef = useRef(-1);
  const chordGoRef = useRef<null | "m">(null);
  const terminalRef = useRef<IdeTerminalHandle | null>(null);
  const monacoNsRef = useRef<typeof import("monaco-editor") | null>(null);
  const bpDecoIdsRef = useRef<string[]>([]);
  const debugAbortRef = useRef<AbortController | null>(null);
  const lastDebugCommandRef = useRef("npm run lint");
  const [debugSessionRunning, setDebugSessionRunning] = useState(false);
  const [lineBreakpoints, setLineBreakpoints] = useState<Record<string, IdeLineBp[]>>({});
  const fileContentMapRef = useRef(fileContentMap);
  fileContentMapRef.current = fileContentMap;

  const activeEditorContent = useMemo(() => {
    if (Object.prototype.hasOwnProperty.call(fileContentMap, activeFile)) {
      return fileContentMap[activeFile];
    }
    return [`// ${activeFile}`, "", "export const note = \"Loading file preview...\";"].join("\n");
  }, [fileContentMap, activeFile]);

  const filteredTreeData = useMemo(
    () => filterIdeTree(treeData, explorerFilter),
    [treeData, explorerFilter],
  );

  const mentionablePaths = useMemo(
    () => collectFilePathsFromIdeTree(treeData),
    [treeData],
  );

  const languageLabel = useMemo(() => languageLabelFromPath(activeFile), [activeFile]);

  const searchPaths = useMemo(() => {
    const fromTree = collectFilePathsFromIdeTree(treeData);
    const set = new Set<string>([...fromTree, ...openFiles]);
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [treeData, openFiles]);

  const workspaceSymbols = useMemo(
    () => indexWorkspaceSymbols(searchPaths, (p) => fileContentMap[p]),
    [searchPaths, fileContentMap],
  );

  const filteredGitHunks = useMemo(() => {
    const set = new Set(searchPaths);
    return gitHunks.filter((h) => set.has(h.path));
  }, [gitHunks, searchPaths]);

  const loadTextForSearch = useCallback(
    async (path: string): Promise<string | null> => {
      const cached = fileContentMap[path];
      if (cached !== undefined) return cached;
      if (path.startsWith("untitled-") || path.startsWith("local/")) return null;
      try {
        const response = await fetch(`/api/ide/file?path=${encodeURIComponent(path)}`);
        const payload = (await response.json()) as {
          ok?: boolean;
          data?: { content?: string };
        };
        if (response.ok && payload.ok && payload.data?.content != null) {
          return payload.data.content;
        }
      } catch {
        return null;
      }
      return null;
    },
    [fileContentMap],
  );

  const runFindInFilesSearch = useCallback(
    async (query: string, caseSensitive: boolean) => {
      const q = query.trim();
      if (!q) {
        setFindInFilesResults([]);
        return;
      }
      setFindInFilesSearching(true);
      try {
        const matches = await searchAcrossFiles(q, searchPaths, loadTextForSearch, {
          caseSensitive,
        });
        setFindInFilesResults(matches);
      } finally {
        setFindInFilesSearching(false);
      }
    },
    [searchPaths, loadTextForSearch],
  );

  const getCurrentLoc = useCallback((): IdeNavLocation => {
    const ed = monacoEditorRef.current;
    const pos = ed?.getPosition();
    return {
      file: activeFile,
      line: pos?.lineNumber ?? 1,
      column: pos?.column ?? 1,
    };
  }, [activeFile]);

  const navigateToLocation = useCallback((loc: IdeNavLocation) => {
    setOpenFiles((prev) => (prev.includes(loc.file) ? prev : [...prev, loc.file]));
    setActiveFile(loc.file);
    window.setTimeout(() => {
      const ed = monacoEditorRef.current;
      if (!ed) return;
      ed.setPosition({ lineNumber: loc.line, column: loc.column });
      ed.revealLineInCenter(loc.line);
      ed.focus();
    }, 80);
  }, []);

  const pushBeforeNavigate = useCallback(() => {
    const cur = getCurrentLoc();
    setBackStack((b) => [...b, cur]);
    setForwardStack([]);
  }, [getCurrentLoc]);

  const navigateBack = useCallback(() => {
    setBackStack((b) => {
      if (b.length === 0) return b;
      const prev = b[b.length - 1]!;
      const cur = getCurrentLoc();
      setForwardStack((f) => [...f, cur]);
      queueMicrotask(() => navigateToLocation(prev));
      return b.slice(0, -1);
    });
  }, [getCurrentLoc, navigateToLocation]);

  const navigateForward = useCallback(() => {
    setForwardStack((f) => {
      if (f.length === 0) return f;
      const next = f[f.length - 1]!;
      const cur = getCurrentLoc();
      setBackStack((b) => [...b, cur]);
      queueMicrotask(() => navigateToLocation(next));
      return f.slice(0, -1);
    });
  }, [getCurrentLoc, navigateToLocation]);

  const lastEditLocation = useCallback(() => {
    const loc = lastEditRef.current;
    if (!loc) return;
    pushBeforeNavigate();
    navigateToLocation(loc);
  }, [pushBeforeNavigate, navigateToLocation]);

  const navigateToMatch = useCallback(
    (match: FindInFilesMatch) => {
      pushBeforeNavigate();
      navigateToLocation({
        file: match.path,
        line: match.line,
        column: Math.max(1, match.column),
      });
    },
    [pushBeforeNavigate, navigateToLocation],
  );

  const toggleFolder = (path: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [path]: !prev[path],
    }));
  };

  const openFileInEditor = useCallback(
    (filePath: string) => {
      if (filePath === activeFile) return;
      pushBeforeNavigate();
      setOpenFiles((prev) => (prev.includes(filePath) ? prev : [...prev, filePath]));
      setActiveFile(filePath);
    },
    [activeFile, pushBeforeNavigate],
  );

  const nextGitChange = useCallback(() => {
    if (filteredGitHunks.length === 0) return;
    pushBeforeNavigate();
    const n = filteredGitHunks.length;
    const i =
      changeNavIdxRef.current < 0 ? 0 : (changeNavIdxRef.current + 1) % n;
    changeNavIdxRef.current = i;
    const h = filteredGitHunks[i]!;
    navigateToLocation({ file: h.path, line: h.line, column: 1 });
  }, [filteredGitHunks, navigateToLocation, pushBeforeNavigate]);

  const prevGitChange = useCallback(() => {
    if (filteredGitHunks.length === 0) return;
    pushBeforeNavigate();
    const n = filteredGitHunks.length;
    const i =
      changeNavIdxRef.current <= 0 ? n - 1 : changeNavIdxRef.current - 1;
    changeNavIdxRef.current = i;
    const h = filteredGitHunks[i]!;
    navigateToLocation({ file: h.path, line: h.line, column: 1 });
  }, [filteredGitHunks, navigateToLocation, pushBeforeNavigate]);

  const toggleBreakpointLine = useCallback((file: string, line: number) => {
    setLineBreakpoints((prev) => {
      const arr = [...(prev[file] ?? [])];
      const idx = arr.findIndex((b) => b.line === line);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push({ line, enabled: true });
      arr.sort((a, b) => a.line - b.line);
      return { ...prev, [file]: arr };
    });
  }, []);

  const toggleBreakpointAtCursor = useCallback(() => {
    const ed = monacoEditorRef.current;
    const pos = ed?.getPosition();
    if (!pos) return;
    toggleBreakpointLine(activeFile, pos.lineNumber);
  }, [activeFile, toggleBreakpointLine]);

  const resolveLaunchCommand = useCallback(async (): Promise<string> => {
    const path = LAUNCH_JSON_PATH;
    let text: string | undefined = fileContentMap[path];
    if (text === undefined) {
      try {
        const r = await fetch(`/api/ide/file?path=${encodeURIComponent(path)}`);
        const j = (await r.json()) as { ok?: boolean; data?: { content?: string } };
        if (r.ok && j.ok && j.data?.content) text = j.data.content;
      } catch {
        /* skip */
      }
    }
    const cmd = extractDebugCommandFromLaunchJson(text ?? DEFAULT_LAUNCH_JSON);
    lastDebugCommandRef.current = cmd;
    return cmd;
  }, [fileContentMap]);

  const stopDebuggingSession = useCallback(() => {
    debugAbortRef.current?.abort();
  }, []);

  const startDebuggingSession = useCallback(async () => {
    if (debugSessionRunning) return;
    const cmd = await resolveLaunchCommand();
    setBottomPanelOpen(true);
    setActiveBottomTab("terminal");
    setDebugSessionRunning(true);
    const ac = new AbortController();
    debugAbortRef.current = ac;
    terminalRef.current?.appendLine(`[debug] ${cmd}`);
    try {
      await terminalRef.current?.runCommand(cmd, ac.signal);
    } finally {
      setDebugSessionRunning(false);
      debugAbortRef.current = null;
    }
  }, [debugSessionRunning, resolveLaunchCommand]);

  const restartDebuggingSession = useCallback(async () => {
    stopDebuggingSession();
    await new Promise((r) => window.setTimeout(r, 120));
    await startDebuggingSession();
  }, [stopDebuggingSession, startDebuggingSession]);

  const revealInExplorer = useCallback((filePath: string) => {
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
  }, []);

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

  const closeFileTab = useCallback((filePath: string) => {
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
  }, [activeFile]);

  const ideWorkspaceActions = useMemo<IdeWorkspaceActions>(
    () => ({
      newUntitledFile: () => {
        const path = `untitled-${Date.now()}.ts`;
        setOpenFiles((prev) => (prev.includes(path) ? prev : [...prev, path]));
        setActiveFile(path);
        setFileContentMap((prev) => ({
          ...prev,
          [path]: "// New file\nexport {};\n",
        }));
      },
      openLocalFileDialog: () => {
        openFileInputRef.current?.click();
      },
      openDemoFolder: () => {
        setTreeSource("mock-demo");
        setTreeData(IDE_DEMO_TREE);
        setExpandedFolders({ "demo-workspace": true, "demo-workspace/src": true });
        setExplorerFilter("");
        pushRecentWorkspace({ id: "mock-demo", name: "Demo workspace", source: "mock-demo" });
      },
      applyRecentWorkspace: (id: string) => {
        if (id === "mock-demo") {
          setTreeSource("mock-demo");
          setTreeData(IDE_DEMO_TREE);
          setExpandedFolders({ "demo-workspace": true, "demo-workspace/src": true });
          return;
        }
        if (id === "live-repo") {
          setTreeSource("live");
        }
      },
      saveWorkspace: () => {
        saveWorkspaceSnapshot({
          openFiles,
          activeFile,
          explorerWidth,
          chatPanelWidth,
          bottomPanelHeight,
          bottomPanelOpen,
          expandedFolders,
          treeSource,
          virtualFileContents: pickVirtualFileContents(fileContentMap),
        });
      },
      saveWorkspaceAs: () => {
        const label = window.prompt("Name this saved workspace layout", "My workspace");
        if (!label?.trim()) return;
        saveWorkspaceSnapshot({
          openFiles,
          activeFile,
          explorerWidth,
          chatPanelWidth,
          bottomPanelHeight,
          bottomPanelOpen,
          expandedFolders,
          treeSource,
          virtualFileContents: pickVirtualFileContents(fileContentMap),
        });
        window.localStorage.setItem("freedom_ide_last_save_label", label.trim());
        window.alert(`Layout "${label.trim()}" saved in this browser (snapshot + tabs + panels).`);
      },
      closeActiveEditorTab: () => {
        closeFileTab(activeFile);
      },
      exitSession: async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
      },
    }),
    [
      activeFile,
      bottomPanelHeight,
      bottomPanelOpen,
      chatPanelWidth,
      explorerWidth,
      expandedFolders,
      openFiles,
      router,
      treeSource,
      closeFileTab,
      fileContentMap,
    ],
  );

  useEffect(() => {
    registerIdeWorkspace(ideWorkspaceActions);
    return () => registerIdeWorkspace(null);
  }, [ideWorkspaceActions, registerIdeWorkspace]);

  const ideEditorActions = useMemo<IdeEditorActions>(
    () => ({
      undo: () => runMonacoEditorAction(monacoEditorRef.current, MonacoEditorCommands.undo),
      redo: () => runMonacoEditorAction(monacoEditorRef.current, MonacoEditorCommands.redo),
      cut: () => runMonacoEditorAction(monacoEditorRef.current, MonacoEditorCommands.cut),
      copy: () => runMonacoEditorAction(monacoEditorRef.current, MonacoEditorCommands.copy),
      paste: () => runMonacoEditorAction(monacoEditorRef.current, MonacoEditorCommands.paste),
      find: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoEditorCommands.find, {
          afterMenuDismiss: true,
        }),
      replace: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoEditorCommands.replace, {
          afterMenuDismiss: true,
        }),
      findInFiles: () => {
        const ed = monacoEditorRef.current;
        let seed = "";
        if (ed) {
          const model = ed.getModel();
          const sel = ed.getSelection();
          if (model && sel && !sel.isEmpty()) {
            const raw = model.getValueInRange(sel);
            const firstLine = raw.split(/\r?\n/)[0] ?? raw;
            seed = firstLine.slice(0, 256);
          }
        }
        setFindInFilesInitialQuery(seed);
        setFindInFilesPanelKey((k) => k + 1);
        setBottomPanelOpen(true);
        setActiveBottomTab("search");
      },
      toggleLineComment: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoEditorCommands.lineComment),
      toggleBlockComment: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoEditorCommands.blockComment),
      selectionRun: (id) => {
        runSelectionMenuAction(monacoEditorRef.current, id);
        if (id === "toggleMultiCursorModifier" || id === "toggleColumnSelection") {
          setEditorPrefs(loadEditorPreferences());
        }
      },
    }),
    [],
  );

  useEffect(() => {
    registerIdeEditor(ideEditorActions);
    return () => registerIdeEditor(null);
  }, [ideEditorActions, registerIdeEditor]);

  const ideViewActions = useMemo<IdeViewActions>(
    () => ({
      openCommandPalette: () => setCommandPaletteOpen(true),
      openView: () => setCommandPaletteOpen(true),
      focusExplorer: () => {
        revealInExplorer(activeFile);
      },
      openSearchPanel: () => {
        const ed = monacoEditorRef.current;
        let seed = "";
        if (ed) {
          const model = ed.getModel();
          const sel = ed.getSelection();
          if (model && sel && !sel.isEmpty()) {
            const raw = model.getValueInRange(sel);
            const firstLine = raw.split(/\r?\n/)[0] ?? raw;
            seed = firstLine.slice(0, 256);
          }
        }
        setFindInFilesInitialQuery(seed);
        setFindInFilesPanelKey((k) => k + 1);
        setBottomPanelOpen(true);
        setActiveBottomTab("search");
      },
      openProblems: () => {
        setBottomPanelOpen(true);
        setActiveBottomTab("problems");
      },
      openOutput: () => {
        setBottomPanelOpen(true);
        setActiveBottomTab("output");
      },
      openTerminal: () => {
        setBottomPanelOpen(true);
        setActiveBottomTab("terminal");
      },
      openDebugConsole: () => {
        setBottomPanelOpen(true);
        setActiveBottomTab("output");
      },
      toggleWordWrap: () => {
        const ed = monacoEditorRef.current;
        if (!ed) return;
        const opts = ed.getRawOptions();
        ed.updateOptions({
          wordWrap: opts.wordWrap === "on" ? "off" : "on",
        });
      },
      toggleMinimap: () => {
        const ed = monacoEditorRef.current;
        if (!ed) return;
        const opts = ed.getRawOptions();
        const wasOn = opts.minimap?.enabled ?? true;
        ed.updateOptions({
          minimap: { enabled: !wasOn },
        });
      },
    }),
    [activeFile, revealInExplorer],
  );

  useEffect(() => {
    registerIdeView(ideViewActions);
    return () => registerIdeView(null);
  }, [ideViewActions, registerIdeView]);

  const ideGoActions = useMemo<IdeGoActions>(
    () => ({
      canNavigateBack: backStack.length > 0,
      canNavigateForward: forwardStack.length > 0,
      navigateBack,
      navigateForward,
      lastEditLocation,
      openGoToFile: () => setQuickOpen("file"),
      openWorkspaceSymbols: () => setQuickOpen("symbol"),
      goToSymbolInEditor: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.quickOutline, {
          afterMenuDismiss: true,
        }),
      goToDefinition: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.revealDefinition, {
          afterMenuDismiss: true,
        }),
      goToDeclaration: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.revealDeclaration, {
          afterMenuDismiss: true,
        }),
      goToTypeDefinition: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.goToTypeDefinition, {
          afterMenuDismiss: true,
        }),
      goToImplementations: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.goToImplementation, {
          afterMenuDismiss: true,
        }),
      goToReferences: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.goToReferences, {
          afterMenuDismiss: true,
        }),
      addSymbolToCurrentChat: () => {
        const ed = monacoEditorRef.current;
        const model = ed?.getModel();
        const pos = ed?.getPosition();
        if (!ed || !model || !pos) return;
        const sel = ed.getSelection();
        let snippet = "";
        if (sel && !sel.isEmpty()) {
          snippet = model.getValueInRange(sel).trim();
        } else {
          snippet = model.getWordAtPosition(pos)?.word ?? "";
        }
        composerHandleRef.current?.attachFile(activeFile);
        if (snippet) composerHandleRef.current?.appendToInput(` ${snippet} `);
        composerHandleRef.current?.focus();
      },
      addSymbolToNewChat: () => {
        createConversation();
        window.requestAnimationFrame(() => {
          const ed = monacoEditorRef.current;
          const model = ed?.getModel();
          const pos = ed?.getPosition();
          if (!ed || !model || !pos) return;
          const sel = ed.getSelection();
          let snippet = "";
          if (sel && !sel.isEmpty()) {
            snippet = model.getValueInRange(sel).trim();
          } else {
            snippet = model.getWordAtPosition(pos)?.word ?? "";
          }
          composerHandleRef.current?.attachFile(activeFile);
          if (snippet) composerHandleRef.current?.appendToInput(` ${snippet} `);
          composerHandleRef.current?.focus();
        });
      },
      goToLineColumn: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.gotoLine, {
          afterMenuDismiss: true,
        }),
      goToBracket: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.jumpToBracket, {
          afterMenuDismiss: true,
        }),
      nextProblem: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.markerNextInFiles, {
          afterMenuDismiss: true,
        }),
      previousProblem: () =>
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.markerPrevInFiles, {
          afterMenuDismiss: true,
        }),
      nextChange: nextGitChange,
      previousChange: prevGitChange,
      canNavigateChange: filteredGitHunks.length > 0,
      switchEditorPick: (filePath: string) => {
        if (filePath === activeFile) return;
        pushBeforeNavigate();
        setActiveFile(filePath);
      },
      openEditorTabs: openFiles,
    }),
    [
      backStack.length,
      forwardStack.length,
      navigateBack,
      navigateForward,
      lastEditLocation,
      activeFile,
      createConversation,
      nextGitChange,
      prevGitChange,
      filteredGitHunks.length,
      openFiles,
      pushBeforeNavigate,
    ],
  );

  useEffect(() => {
    registerIdeGo(ideGoActions);
    return () => registerIdeGo(null);
  }, [ideGoActions, registerIdeGo]);

  const ideRunActions = useMemo<IdeRunActions>(
    () => ({
      startDebugging: () => void startDebuggingSession(),
      runWithoutDebugging: () => void startDebuggingSession(),
      stopDebugging: stopDebuggingSession,
      restartDebugging: () => void restartDebuggingSession(),
      openConfigurations: () => {
        const path = LAUNCH_JSON_PATH;
        void (async () => {
          try {
            const r = await fetch(`/api/ide/file?path=${encodeURIComponent(path)}`);
            const j = (await r.json()) as { ok?: boolean; data?: { content?: string } };
            if (r.ok && j.ok && j.data?.content != null) {
              setFileContentMap((prev) => ({ ...prev, [path]: j.data!.content! }));
            } else {
              setFileContentMap((prev) => ({ ...prev, [path]: DEFAULT_LAUNCH_JSON }));
            }
          } catch {
            setFileContentMap((prev) => ({ ...prev, [path]: DEFAULT_LAUNCH_JSON }));
          }
          openFileInEditor(path);
        })();
      },
      addConfiguration: () => {
        const path = LAUNCH_JSON_PATH;
        void (async () => {
          let text: string | undefined = fileContentMap[path];
          if (typeof text !== "string") {
            try {
              const r = await fetch(`/api/ide/file?path=${encodeURIComponent(path)}`);
              const j = (await r.json()) as { ok?: boolean; data?: { content?: string } };
              if (r.ok && j.ok && j.data?.content) text = j.data.content;
            } catch {
              /* skip */
            }
          }
          const next = appendConfigurationToLaunchJson(typeof text === "string" ? text : "");
          try {
            const wr = await fetch("/api/ide/write", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ path, content: next }),
            });
            const pj = (await wr.json()) as { ok?: boolean; error?: string };
            if (!wr.ok || !pj.ok) {
              window.alert(
                pj.error ??
                  "Could not write launch.json. Set IDE_FILE_WRITE_ENABLED=true in .env.local.",
              );
              return;
            }
          } catch {
            window.alert("Write failed.");
            return;
          }
          setFileContentMap((prev) => ({ ...prev, [path]: next }));
          openFileInEditor(path);
        })();
      },
      stepOver: () => {},
      stepInto: () => {},
      stepOut: () => {},
      continueDebug: () => {},
      toggleBreakpoint: toggleBreakpointAtCursor,
      newBreakpointConditional: () => {
        const ed = monacoEditorRef.current;
        const pos = ed?.getPosition();
        if (!pos) return;
        const cond = window.prompt("Breakpoint condition", "");
        if (cond === null) return;
        setLineBreakpoints((prev) => {
          const arr = [...(prev[activeFile] ?? [])];
          const idx = arr.findIndex((b) => b.line === pos.lineNumber);
          const entry: IdeLineBp = {
            line: pos.lineNumber,
            enabled: true,
            condition: cond || undefined,
          };
          if (idx >= 0) arr[idx] = entry;
          else arr.push(entry);
          arr.sort((a, b) => a.line - b.line);
          return { ...prev, [activeFile]: arr };
        });
      },
      newBreakpointLogpoint: () => {
        const ed = monacoEditorRef.current;
        const pos = ed?.getPosition();
        if (!pos) return;
        const msg = window.prompt("Log message", "");
        if (msg === null) return;
        setLineBreakpoints((prev) => {
          const arr = [...(prev[activeFile] ?? [])];
          const idx = arr.findIndex((b) => b.line === pos.lineNumber);
          const entry: IdeLineBp = {
            line: pos.lineNumber,
            enabled: true,
            logMessage: msg || undefined,
          };
          if (idx >= 0) arr[idx] = entry;
          else arr.push(entry);
          arr.sort((a, b) => a.line - b.line);
          return { ...prev, [activeFile]: arr };
        });
      },
      enableAllBreakpoints: () => {
        setLineBreakpoints((prev) => {
          const next: Record<string, IdeLineBp[]> = {};
          for (const [k, v] of Object.entries(prev)) {
            next[k] = v.map((b) => ({ ...b, enabled: true }));
          }
          return next;
        });
      },
      disableAllBreakpoints: () => {
        setLineBreakpoints((prev) => {
          const next: Record<string, IdeLineBp[]> = {};
          for (const [k, v] of Object.entries(prev)) {
            next[k] = v.map((b) => ({ ...b, enabled: false }));
          }
          return next;
        });
      },
      removeAllBreakpoints: () => setLineBreakpoints({}),
      installAdditionalDebuggers: () => {
        window.open(
          "https://marketplace.visualstudio.com/search?term=tag%3Adebuggers&target=VSCode",
          "_blank",
          "noopener,noreferrer",
        );
      },
      isRunning: debugSessionRunning,
      canStop: debugSessionRunning,
      canRestart: debugSessionRunning,
      canStep: false,
      openConfigurationsAvailable: true,
    }),
    [
      activeFile,
      debugSessionRunning,
      fileContentMap,
      openFileInEditor,
      restartDebuggingSession,
      startDebuggingSession,
      stopDebuggingSession,
      toggleBreakpointAtCursor,
    ],
  );

  useEffect(() => {
    registerIdeRun(ideRunActions);
    return () => registerIdeRun(null);
  }, [ideRunActions, registerIdeRun]);

  useEffect(() => {
    const ed = monacoEditorRef.current;
    const monaco = monacoNsRef.current;
    if (!ed || !monaco) return;
    const list = lineBreakpoints[activeFile] ?? [];
    const decs = list.map((bp) => ({
      range: new monaco.Range(bp.line, 1, bp.line, 1),
      options: {
        isWholeLine: true,
        glyphMarginClassName: bp.enabled ? "ide-bp-active" : "ide-bp-disabled",
        glyphMarginHoverMessage: {
          value: bp.logMessage
            ? `Logpoint: ${bp.logMessage}`
            : bp.condition
              ? `Condition: ${bp.condition}`
              : "Breakpoint",
        },
      },
    }));
    bpDecoIdsRef.current = ed.deltaDecorations(bpDecoIdsRef.current, decs);
  }, [activeFile, lineBreakpoints]);

  const ideApplyCodeActions = useMemo<IdeApplyCodeActions>(
    () => ({
      focusEditor: () => {
        monacoEditorRef.current?.focus();
      },
      insertAtCursor: (text: string) => {
        const ed = monacoEditorRef.current;
        if (!ed) return;
        const model = ed.getModel();
        if (!model) return;
        const selections = ed.getSelections();
        if (!selections?.length) return;
        ed.executeEdits(
          "chat-apply",
          selections.map((sel) => ({
            range: sel,
            text,
            forceMoveMarkers: true,
          })),
        );
        ed.pushUndoStop();
      },
      replaceActiveFile: (text: string) => {
        setFileContentMap((prev) => ({ ...prev, [activeFile]: text }));
        window.requestAnimationFrame(() => {
          monacoEditorRef.current?.focus();
        });
      },
      openInNewTab: (text: string, languageHint?: string) => {
        pushBeforeNavigate();
        const ext = fenceLanguageToFileExtension(languageHint ?? "");
        const path = `untitled-chat-${Date.now()}.${ext}`;
        setOpenFiles((prev) => (prev.includes(path) ? prev : [...prev, path]));
        setActiveFile(path);
        setFileContentMap((prev) => ({ ...prev, [path]: text }));
        window.requestAnimationFrame(() => {
          monacoEditorRef.current?.focus();
        });
      },
    }),
    [activeFile, pushBeforeNavigate],
  );

  const onPickLocalFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const path = `local/${file.name}`;
      const text = String(reader.result ?? "");
      pushBeforeNavigate();
      setFileContentMap((prev) => ({ ...prev, [path]: text }));
      setOpenFiles((prev) => (prev.includes(path) ? prev : [...prev, path]));
      setActiveFile(path);
    };
    reader.readAsText(file);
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
    if (!hydrated || treeSource !== "live") return;

    const fetchTree = async () => {
      try {
        const response = await fetch("/api/ide/tree");
        const payload = (await response.json()) as { ok: boolean; data?: IdeNode[] };
        if (response.ok && payload.ok && payload.data) {
          setTreeData(payload.data);
          if (!liveRecentPushedRef.current) {
            liveRecentPushedRef.current = true;
            pushRecentWorkspace({
              id: "live-repo",
              name: "Repository workspace",
              source: "live",
            });
          }
        }
      } catch {
        // Keep current state when tree loading fails.
      }
    };

    void fetchTree();
  }, [hydrated, treeSource]);

  useEffect(() => {
    if (!hydrated) return;
    void fetch("/api/ide/git/hunks")
      .then((r) => r.json() as Promise<{ ok?: boolean; hunks?: { path: string; line: number }[] }>)
      .then((d) => {
        if (d.ok && Array.isArray(d.hunks)) {
          setGitHunks(d.hunks);
          changeNavIdxRef.current = -1;
        }
      })
      .catch(() => {});
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || !activeFile) return;
    if (activeFile.startsWith("local/") || activeFile.startsWith("untitled-")) return;
    if (Object.prototype.hasOwnProperty.call(fileContentMapRef.current, activeFile)) return;

    const path = activeFile;
    const fetchFile = async () => {
      try {
        const response = await fetch(`/api/ide/file?path=${encodeURIComponent(path)}`);
        const payload = (await response.json()) as {
          ok: boolean;
          data?: { path: string; content: string };
        };
        if (response.ok && payload.ok && payload.data) {
          const filePath = payload.data.path;
          const content = payload.data.content;
          setFileContentMap((prev) => {
            if (Object.prototype.hasOwnProperty.call(prev, filePath)) return prev;
            return { ...prev, [filePath]: content };
          });
        }
      } catch {
        // Keep fallback preview when file loading fails.
      }
    };

    void fetchFile();
  }, [activeFile, hydrated]);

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
    setEditorPrefs(loadEditorPreferences());
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (quickOpen) return;
      const mod = event.metaKey || event.ctrlKey;
      const composerEl = composerInputRef.current;
      const inComposer =
        composerEl &&
        (document.activeElement === composerEl ||
          composerEl.contains(document.activeElement as Node));

      const edFocused = monacoEditorRef.current?.hasTextFocus?.();

      if (!event.repeat && event.altKey && !mod && event.key === "ArrowLeft") {
        event.preventDefault();
        navigateBack();
        return;
      }
      if (!event.repeat && event.altKey && !mod && event.key === "ArrowRight") {
        event.preventDefault();
        navigateForward();
        return;
      }

      if (!inComposer && mod && event.key.toLowerCase() === "m") {
        chordGoRef.current = "m";
        window.setTimeout(() => {
          chordGoRef.current = null;
        }, 900);
        return;
      }
      if (!inComposer && chordGoRef.current === "m" && event.key.toLowerCase() === "q") {
        event.preventDefault();
        chordGoRef.current = null;
        lastEditLocation();
        return;
      }

      if (edFocused && event.key === "F12") {
        event.preventDefault();
        if (event.shiftKey) {
          runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.goToReferences, {
            afterMenuDismiss: true,
          });
        } else {
          runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.revealDefinition, {
            afterMenuDismiss: true,
          });
        }
        return;
      }
      if (edFocused && mod && event.key === "F12") {
        event.preventDefault();
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.goToImplementation, {
          afterMenuDismiss: true,
        });
        return;
      }
      if (edFocused && event.key === "F8") {
        event.preventDefault();
        runMonacoEditorAction(
          monacoEditorRef.current,
          event.shiftKey ? MonacoGoCommands.markerPrevInFiles : MonacoGoCommands.markerNextInFiles,
          { afterMenuDismiss: true },
        );
        return;
      }
      if (edFocused && event.altKey && event.key === "F3") {
        event.preventDefault();
        if (event.shiftKey) prevGitChange();
        else nextGitChange();
        return;
      }

      if (!inComposer && mod && !event.shiftKey && event.key.toLowerCase() === "p") {
        event.preventDefault();
        setQuickOpen("file");
        return;
      }
      if (!inComposer && mod && !event.shiftKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        setQuickOpen("symbol");
        return;
      }
      if (!inComposer && mod && !event.shiftKey && event.key.toLowerCase() === "g") {
        event.preventDefault();
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.gotoLine, {
          afterMenuDismiss: true,
        });
        return;
      }
      if (!inComposer && mod && event.shiftKey && event.key.toLowerCase() === "o") {
        event.preventDefault();
        runMonacoEditorAction(monacoEditorRef.current, MonacoGoCommands.quickOutline, {
          afterMenuDismiss: true,
        });
        return;
      }

      if (mod && event.shiftKey && event.key.toLowerCase() === "p") {
        event.preventDefault();
        setCommandPaletteOpen((open) => !open);
        return;
      }
      // Ctrl+Alt+K: inline AI edit (Ctrl+K left to Monaco chord / multi-cursor flows)
      if (mod && event.altKey && event.key.toLowerCase() === "k" && !event.shiftKey) {
        if (commandPaletteOpen || inlineEditOpen) return;
        if (document.activeElement === composerInputRef.current) return;
        event.preventDefault();
        setInlineEditOpen(true);
        return;
      }
      if (mod && event.key.toLowerCase() === "j" && !event.shiftKey) {
        event.preventDefault();
        setBottomPanelOpen((open) => !open);
        return;
      }
      // Ctrl+L = select line in Monaco; only swap focus when editor is not typing
      if (mod && event.key.toLowerCase() === "l" && !event.shiftKey) {
        if (monacoEditorRef.current?.hasTextFocus?.()) return;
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
  }, [
    hydrated,
    commandPaletteOpen,
    inlineEditOpen,
    quickOpen,
    navigateBack,
    navigateForward,
    lastEditLocation,
    nextGitChange,
    prevGitChange,
  ]);

  useEffect(() => {
    if (!hydrated) return;
    const onFileShortcuts = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;
      const target = event.target as HTMLElement | null;
      const composerEl = composerInputRef.current;
      const inComposer =
        composerEl &&
        target &&
        (composerEl === target || composerEl.contains(target));
      if (inComposer) return;

      const key = event.key.toLowerCase();
      if (monacoEditorRef.current?.hasTextFocus?.() && (key === "n" || key === "o") && !event.shiftKey) {
        return;
      }

      if (key === "n" && !event.shiftKey) {
        event.preventDefault();
        ideWorkspaceActions.newUntitledFile();
        return;
      }
      if (key === "o" && !event.shiftKey) {
        event.preventDefault();
        ideWorkspaceActions.openLocalFileDialog();
        return;
      }
      if (key === "s" && !event.shiftKey) {
        event.preventDefault();
        ideWorkspaceActions.saveWorkspace();
        return;
      }
      if (key === "s" && event.shiftKey) {
        event.preventDefault();
        ideWorkspaceActions.saveWorkspaceAs();
        return;
      }
      if (key === "w" && !event.shiftKey) {
        event.preventDefault();
        ideWorkspaceActions.closeActiveEditorTab();
      }
    };
    window.addEventListener("keydown", onFileShortcuts);
    return () => window.removeEventListener("keydown", onFileShortcuts);
  }, [hydrated, ideWorkspaceActions]);

  useEffect(() => {
    if (!hydrated) return;
    const onFindInFilesShortcut = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      if (!mod || !event.shiftKey) return;
      if (event.key.toLowerCase() !== "f") return;
      const composerEl = composerInputRef.current;
      const target = event.target as HTMLElement | null;
      const inComposer =
        composerEl && target && (composerEl === target || composerEl.contains(target));
      if (inComposer) return;
      event.preventDefault();
      ideEditorActions.findInFiles();
    };
    window.addEventListener("keydown", onFindInFilesShortcut);
    return () => window.removeEventListener("keydown", onFindInFilesShortcut);
  }, [hydrated, ideEditorActions]);

  useEffect(() => {
    if (!hydrated) return;
    const onRunKeys = (event: KeyboardEvent) => {
      if (quickOpen || commandPaletteOpen || inlineEditOpen) return;
      const composerEl = composerInputRef.current;
      const inComposer =
        composerEl &&
        (document.activeElement === composerEl ||
          composerEl.contains(document.activeElement as Node));
      if (inComposer) return;

      const mod = event.ctrlKey || event.metaKey;

      if (event.key === "F9" && !mod && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        toggleBreakpointAtCursor();
        return;
      }

      if (event.key !== "F5") return;

      if (!mod && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        if (!debugSessionRunning) void startDebuggingSession();
        return;
      }
      if (event.shiftKey && !mod && !event.altKey) {
        event.preventDefault();
        stopDebuggingSession();
        return;
      }
      if (mod && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        if (!debugSessionRunning) void startDebuggingSession();
        return;
      }
      if (mod && event.shiftKey && !event.altKey) {
        event.preventDefault();
        if (debugSessionRunning) void restartDebuggingSession();
      }
    };
    window.addEventListener("keydown", onRunKeys);
    return () => window.removeEventListener("keydown", onRunKeys);
  }, [
    hydrated,
    quickOpen,
    commandPaletteOpen,
    inlineEditOpen,
    toggleBreakpointAtCursor,
    debugSessionRunning,
    startDebuggingSession,
    stopDebuggingSession,
    restartDebuggingSession,
  ]);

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
      <input
        ref={openFileInputRef}
        type="file"
        className="sr-only"
        accept=".ts,.tsx,.js,.jsx,.json,.md,.css,.html,.env,.txt"
        aria-hidden
        tabIndex={-1}
        onChange={onPickLocalFile}
      />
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
                onClick={() => {
                  if (tab === activeFile) return;
                  pushBeforeNavigate();
                  setActiveFile(tab);
                }}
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
              <IdeMonacoEditor
                path={activeFile}
                language={monacoLanguageIdFromPath(activeFile)}
                value={activeEditorContent}
                editorPreferences={editorPrefs}
                onChange={(value) => {
                  if (value === undefined) return;
                  setFileContentMap((prev) => ({ ...prev, [activeFile]: value }));
                }}
                onMount={(ed, monaco) => {
                  monacoNsRef.current = monaco;
                  monacoEditorRef.current = ed;
                  ed.onDidChangeCursorPosition((ev) => {
                    setCursorPos({
                      line: ev.position.lineNumber,
                      column: ev.position.column,
                    });
                  });
                  ed.onDidChangeModelContent((e) => {
                    for (const change of e.changes) {
                      lastEditRef.current = {
                        file: activeFileRef.current,
                        line: change.range.startLineNumber,
                        column: change.range.startColumn,
                      };
                    }
                  });
                  ed.onMouseDown((e) => {
                    if (e.target.type !== monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN) {
                      return;
                    }
                    const line = e.target.position?.lineNumber;
                    if (!line) return;
                    e.event.preventDefault();
                    e.event.stopPropagation();
                    toggleBreakpointLine(activeFileRef.current, line);
                  });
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
              <span className="ml-auto text-emerald-200/80">Editable</span>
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

          <IdeApplyCodeProvider value={ideApplyCodeActions}>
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
          </IdeApplyCodeProvider>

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
            <IdeChatComposer
              ref={composerHandleRef}
              onSend={sendMessage}
              isSending={isResponding}
              ideInputRef={composerInputRef}
              mentionablePaths={mentionablePaths}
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
                onClick={() => setActiveBottomTab("search")}
                className={activeBottomTab === "search" ? "text-gray-200" : "hover:text-gray-200"}
              >
                Search
              </button>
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
            <div className="min-h-0 flex-1 overflow-hidden font-mono text-[11px] leading-relaxed text-gray-400">
              {activeBottomTab === "search" ? (
                <IdeFindInFilesPanel
                  key={findInFilesPanelKey}
                  initialQuery={findInFilesInitialQuery}
                  onSearch={runFindInFilesSearch}
                  results={findInFilesResults}
                  searching={findInFilesSearching}
                  onPick={navigateToMatch}
                />
              ) : null}
              {activeBottomTab === "terminal" ? (
                <IdeTerminalPanel ref={terminalRef} />
              ) : null}
              {activeBottomTab === "output" ? (
                <div className="overflow-y-auto px-3 py-2">
                  <p>[chat-engine] provider=anthropic fallback=false</p>
                  <p>[chat-store] messages persisted successfully</p>
                </div>
              ) : null}
              {activeBottomTab === "problems" ? (
                <div className="overflow-y-auto px-3 py-2">
                  <p>0 Errors</p>
                  <p>0 Warnings</p>
                </div>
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

      <IdeQuickOpen
        open={quickOpen !== null}
        mode={quickOpen ?? "file"}
        onClose={() => setQuickOpen(null)}
        files={searchPaths}
        symbols={workspaceSymbols}
        onPickFile={(path) => {
          openFileInEditor(path);
        }}
        onPickSymbol={(sym) => {
          pushBeforeNavigate();
          navigateToLocation({
            file: sym.filePath,
            line: sym.line,
            column: sym.column,
          });
        }}
      />

      <IdeInlineEditModal
        open={inlineEditOpen}
        onClose={() => setInlineEditOpen(false)}
        filePath={activeFile}
        currentContent={activeEditorContent}
        modelId={activeConversation?.modelId ?? defaultChatModelId}
        onApplied={(newContent) => {
          setFileContentMap((prev) => ({ ...prev, [activeFile]: newContent }));
        }}
      />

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
          {
            id: "inline-edit",
            label: "Editor: Inline edit (Ctrl+Alt+K)",
            keywords: ["inline", "diff", "ai"],
          },
        ]}
        onRun={(id) => {
          if (id === "focus-chat") composerInputRef.current?.focus();
          if (id === "focus-editor") monacoEditorRef.current?.focus();
          if (id === "toggle-panel") setBottomPanelOpen((open) => !open);
          if (id === "reveal-file") revealInExplorer(activeFile);
          if (id === "new-chat") createConversation();
          if (id === "inline-edit") setInlineEditOpen(true);
        }}
      />
    </section>
  );
}
