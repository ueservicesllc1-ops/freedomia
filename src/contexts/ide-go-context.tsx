"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/** Go menubar actions — wired from /chat (Monaco, navigation, quick open, git). */
export type IdeGoActions = {
  canNavigateBack: boolean;
  canNavigateForward: boolean;
  navigateBack: () => void;
  navigateForward: () => void;
  lastEditLocation: () => void;
  openGoToFile: () => void;
  openWorkspaceSymbols: () => void;
  goToSymbolInEditor: () => void;
  goToDefinition: () => void;
  goToDeclaration: () => void;
  goToTypeDefinition: () => void;
  goToImplementations: () => void;
  goToReferences: () => void;
  addSymbolToCurrentChat: () => void;
  addSymbolToNewChat: () => void;
  goToLineColumn: () => void;
  goToBracket: () => void;
  nextProblem: () => void;
  previousProblem: () => void;
  nextChange: () => void;
  previousChange: () => void;
  canNavigateChange: boolean;
  switchEditorPick: (filePath: string) => void;
  /** Open editor tabs (left → right) for Switch Editor submenu */
  openEditorTabs: string[];
};

type IdeGoContextValue = {
  register: (actions: IdeGoActions | null) => void;
  actions: IdeGoActions | null;
};

const IdeGoContext = createContext<IdeGoContextValue | undefined>(undefined);

export function IdeGoProvider({ children }: { children: ReactNode }) {
  const [actions, setActions] = useState<IdeGoActions | null>(null);
  const register = useCallback((next: IdeGoActions | null) => {
    setActions(next);
  }, []);

  const value = useMemo(() => ({ register, actions }), [register, actions]);

  return <IdeGoContext.Provider value={value}>{children}</IdeGoContext.Provider>;
}

export function useIdeGo() {
  const ctx = useContext(IdeGoContext);
  if (!ctx) {
    throw new Error("useIdeGo must be used within IdeGoProvider");
  }
  return ctx;
}
