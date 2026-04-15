"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type IdeWorkspaceActions = {
  newUntitledFile: () => void;
  openLocalFileDialog: () => void;
  openDemoFolder: () => void;
  applyRecentWorkspace: (id: string) => void;
  saveWorkspace: () => void;
  saveWorkspaceAs: () => void;
  closeActiveEditorTab: () => void;
  exitSession: () => void;
};

type IdeWorkspaceContextValue = {
  register: (actions: IdeWorkspaceActions | null) => void;
  actions: IdeWorkspaceActions | null;
};

const IdeWorkspaceContext = createContext<IdeWorkspaceContextValue | undefined>(undefined);

export function IdeWorkspaceProvider({ children }: { children: ReactNode }) {
  const [actions, setActions] = useState<IdeWorkspaceActions | null>(null);
  const register = useCallback((next: IdeWorkspaceActions | null) => {
    setActions(next);
  }, []);

  const value = useMemo(() => ({ register, actions }), [register, actions]);

  return (
    <IdeWorkspaceContext.Provider value={value}>{children}</IdeWorkspaceContext.Provider>
  );
}

export function useIdeWorkspace() {
  const ctx = useContext(IdeWorkspaceContext);
  if (!ctx) {
    throw new Error("useIdeWorkspace must be used within IdeWorkspaceProvider");
  }
  return ctx;
}
