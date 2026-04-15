"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { appNavigation, siteConfig } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <aside className="w-full border-r border-border/90 bg-surface lg:flex lg:h-screen lg:w-58 lg:min-w-58 lg:flex-col">
      <div className="border-b border-border/80 px-4 py-3">
        <p className="text-sm font-semibold tracking-tight text-white">{siteConfig.name}</p>
        <p className="mt-0.5 text-[11px] text-gray-400">Productivity Workspace</p>
      </div>

      <nav className="space-y-1 px-3 py-3 lg:flex-1">
        {appNavigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex h-9 items-center rounded-lg px-3 text-sm font-medium transition-[background-color,border-color,color,box-shadow] duration-150",
                isActive
                  ? "border border-indigo-400/25 bg-indigo-500/10 text-indigo-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                  : "text-gray-300 hover:border hover:border-border hover:bg-surface-muted hover:text-white",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border/80 px-3 py-3">
        <div className="rounded-lg border border-border bg-surface-muted/60 px-3 py-2">
          <p className="text-[11px] text-gray-400">Mode</p>
          <p className="text-xs font-medium text-gray-200">Focused Work</p>
        </div>
      </div>
    </aside>
  );
}
