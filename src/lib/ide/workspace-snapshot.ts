/** Manual snapshot written on File → Save (in addition to granular IDE keys). */

export const workspaceSnapshotKey = "freedom_ide_workspace_snapshot_v1";

export type WorkspaceSnapshot = {
  savedAt: string;
  openFiles: string[];
  activeFile: string;
  explorerWidth: number;
  chatPanelWidth: number;
  bottomPanelHeight: number;
  bottomPanelOpen: boolean;
  expandedFolders: Record<string, boolean>;
  treeSource: "live" | "mock-demo";
  /** Buffers for paths not served by /api/ide/file (untitled-*, local/*). */
  virtualFileContents?: Record<string, string>;
};

function clampExplorerWidth(n: number) {
  return Math.min(420, Math.max(210, Number.isFinite(n) ? n : 250));
}

function clampChatWidth(n: number) {
  return Math.min(620, Math.max(300, Number.isFinite(n) ? n : 390));
}

function clampBottomHeight(n: number) {
  return Math.min(260, Math.max(96, Number.isFinite(n) ? n : 124));
}

export function pickVirtualFileContents(map: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [path, text] of Object.entries(map)) {
    if (path.startsWith("untitled-") || path.startsWith("local/")) {
      out[path] = text;
    }
  }
  return out;
}

function parseVirtualFileContents(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Record<string, string> = {};
  for (const [path, text] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof text !== "string") continue;
    if (path.startsWith("untitled-") || path.startsWith("local/")) {
      out[path] = text;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Returns the last File → Save snapshot, validated; `null` if missing or invalid. */
export function loadWorkspaceSnapshot(): WorkspaceSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(workspaceSnapshotKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkspaceSnapshot>;
    if (!parsed || typeof parsed !== "object") return null;
    if (!Array.isArray(parsed.openFiles) || parsed.openFiles.length === 0) return null;
    if (typeof parsed.activeFile !== "string" || !parsed.openFiles.includes(parsed.activeFile)) {
      return null;
    }
    if (parsed.treeSource !== "live" && parsed.treeSource !== "mock-demo") return null;

    let expandedFolders: Record<string, boolean> = {};
    if (parsed.expandedFolders && typeof parsed.expandedFolders === "object") {
      expandedFolders = { ...parsed.expandedFolders };
      for (const key of Object.keys(expandedFolders)) {
        if (typeof expandedFolders[key] !== "boolean") {
          delete expandedFolders[key];
        }
      }
    }

    const virtualFileContents = parseVirtualFileContents(parsed.virtualFileContents);

    return {
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : new Date(0).toISOString(),
      openFiles: parsed.openFiles,
      activeFile: parsed.activeFile,
      explorerWidth: clampExplorerWidth(parsed.explorerWidth ?? 250),
      chatPanelWidth: clampChatWidth(parsed.chatPanelWidth ?? 390),
      bottomPanelHeight: clampBottomHeight(parsed.bottomPanelHeight ?? 124),
      bottomPanelOpen: typeof parsed.bottomPanelOpen === "boolean" ? parsed.bottomPanelOpen : true,
      expandedFolders,
      treeSource: parsed.treeSource,
      virtualFileContents,
    };
  } catch {
    return null;
  }
}

export function saveWorkspaceSnapshot(data: Omit<WorkspaceSnapshot, "savedAt">) {
  if (typeof window === "undefined") return;
  const snap: WorkspaceSnapshot = {
    ...data,
    savedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(workspaceSnapshotKey, JSON.stringify(snap));
}
