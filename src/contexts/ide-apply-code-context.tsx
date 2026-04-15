"use client";

import { createContext, useContext, type ReactNode } from "react";

/** Bridges chat code blocks → Monaco + tab state on /chat. */
export type IdeApplyCodeActions = {
  /** Insert at primary cursor / multi-cursor selections (real model edit + undo stack). */
  insertAtCursor: (text: string) => void;
  /** Replace full contents of the active tab. */
  replaceActiveFile: (text: string) => void;
  /** New untitled tab with inferred extension from fence language. */
  openInNewTab: (text: string, languageHint?: string) => void;
  focusEditor: () => void;
};

const IdeApplyCodeContext = createContext<IdeApplyCodeActions | null>(null);

export function IdeApplyCodeProvider({
  value,
  children,
}: {
  value: IdeApplyCodeActions | null;
  children: ReactNode;
}) {
  return <IdeApplyCodeContext.Provider value={value}>{children}</IdeApplyCodeContext.Provider>;
}

export function useIdeApplyCode(): IdeApplyCodeActions | null {
  return useContext(IdeApplyCodeContext);
}
