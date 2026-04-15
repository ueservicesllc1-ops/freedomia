"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/** View menubar actions — wired from /chat (panels, palette, explorer, Monaco toggles). */
export type IdeViewActions = {
  openCommandPalette: () => void;
  openView: () => void;
  focusExplorer: () => void;
  openSearchPanel: () => void;
  openProblems: () => void;
  openOutput: () => void;
  openTerminal: () => void;
  /** No dedicated debug UI yet — opens Output. */
  openDebugConsole: () => void;
  toggleWordWrap: () => void;
  toggleMinimap: () => void;
};

type IdeViewContextValue = {
  register: (actions: IdeViewActions | null) => void;
  actions: IdeViewActions | null;
};

const IdeViewContext = createContext<IdeViewContextValue | undefined>(undefined);

export function IdeViewProvider({ children }: { children: ReactNode }) {
  const [actions, setActions] = useState<IdeViewActions | null>(null);
  const register = useCallback((next: IdeViewActions | null) => {
    setActions(next);
  }, []);

  const value = useMemo(() => ({ register, actions }), [register, actions]);

  return <IdeViewContext.Provider value={value}>{children}</IdeViewContext.Provider>;
}

export function useIdeView() {
  const ctx = useContext(IdeViewContext);
  if (!ctx) {
    throw new Error("useIdeView must be used within IdeViewProvider");
  }
  return ctx;
}
