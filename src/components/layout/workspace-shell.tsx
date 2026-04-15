"use client";

import type { ReactNode } from "react";
import { IdeEditorProvider } from "@/contexts/ide-editor-context";
import { IdeGoProvider } from "@/contexts/ide-go-context";
import { IdeRunProvider } from "@/contexts/ide-run-context";
import { IdeViewProvider } from "@/contexts/ide-view-context";
import { IdeWorkspaceProvider } from "@/contexts/ide-workspace-context";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <IdeWorkspaceProvider>
      <IdeEditorProvider>
        <IdeViewProvider>
          <IdeGoProvider>
            <IdeRunProvider>{children}</IdeRunProvider>
          </IdeGoProvider>
        </IdeViewProvider>
      </IdeEditorProvider>
    </IdeWorkspaceProvider>
  );
}
