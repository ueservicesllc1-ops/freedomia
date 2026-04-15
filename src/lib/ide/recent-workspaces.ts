const key = "freedom_ide_recent_workspaces_v1";

export type RecentWorkspaceEntry = {
  id: string;
  name: string;
  openedAt: number;
  /** mock-demo uses bundled tree; default uses live API tree */
  source: "mock-demo" | "live";
};

const MAX = 8;

export function loadRecentWorkspaces(): RecentWorkspaceEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentWorkspaceEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushRecentWorkspace(entry: Omit<RecentWorkspaceEntry, "openedAt">) {
  if (typeof window === "undefined") return;
  const list = loadRecentWorkspaces().filter((item) => item.id !== entry.id);
  list.unshift({ ...entry, openedAt: Date.now() });
  window.localStorage.setItem(key, JSON.stringify(list.slice(0, MAX)));
}
