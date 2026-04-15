"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { SelectionMenuActionId } from "@/lib/ide/monaco-selection-actions";

/** Actions wired to the active Monaco editor on /chat. */
export type IdeEditorActions = {
  undo: () => void;
  redo: () => void;
  cut: () => void;
  copy: () => void;
  paste: () => void;
  find: () => void;
  replace: () => void;
  findInFiles: () => void;
  toggleLineComment: () => void;
  toggleBlockComment: () => void;
  /** Selection menu — native Monaco / VS Code commands + editor option toggles. */
  selectionRun: (id: SelectionMenuActionId) => void;
};

type IdeEditorContextValue = {
  register: (actions: IdeEditorActions | null) => void;
  actions: IdeEditorActions | null;
};

const IdeEditorContext = createContext<IdeEditorContextValue | undefined>(undefined);

export function IdeEditorProvider({ children }: { children: ReactNode }) {
  const [actions, setActions] = useState<IdeEditorActions | null>(null);
  const register = useCallback((next: IdeEditorActions | null) => {
    setActions(next);
  }, []);

  const value = useMemo(() => ({ register, actions }), [register, actions]);

  return <IdeEditorContext.Provider value={value}>{children}</IdeEditorContext.Provider>;
}

export function useIdeEditor() {
  const ctx = useContext(IdeEditorContext);
  if (!ctx) {
    throw new Error("useIdeEditor must be used within IdeEditorProvider");
  }
  return ctx;
}
