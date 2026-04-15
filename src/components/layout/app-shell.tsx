"use client";

import { IdeEditMenu } from "@/components/layout/ide-edit-menu";
import { IdeFileMenu } from "@/components/layout/ide-file-menu";
import { IdeGoMenu } from "@/components/layout/ide-go-menu";
import { IdeRunMenu } from "@/components/layout/ide-run-menu";
import { IdeSelectionMenu } from "@/components/layout/ide-selection-menu";
import { IdeViewMenu } from "@/components/layout/ide-view-menu";

export function AppShell({ children }: { children: React.ReactNode }) {
  const otherMenus = ["Terminal", "Help"];

  return (
    <div className="flex min-h-screen flex-col bg-background lg:h-screen lg:overflow-hidden">
      <header className="flex h-9 shrink-0 items-center border-b border-border/80 bg-[#0b1019] px-2">
        <div className="flex min-w-0 flex-1 items-center gap-1 text-[11px] text-gray-300">
          <span className="shrink-0 px-1.5 font-semibold tracking-wide text-gray-100">
            Freedom AI
          </span>
          <div className="flex min-w-0 items-center gap-0.5">
            <IdeFileMenu />
            <IdeEditMenu />
            <IdeSelectionMenu />
            <IdeViewMenu />
            <IdeGoMenu />
            <IdeRunMenu />
            {otherMenus.map((item) => (
              <button
                key={item}
                type="button"
                className="shrink-0 rounded px-1.5 py-0.5 text-gray-300 hover:bg-white/5 hover:text-white"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
    </div>
  );
}
