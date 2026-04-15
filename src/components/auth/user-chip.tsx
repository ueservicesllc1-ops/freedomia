"use client";

import { useAuth } from "@/store/auth-store";

export function UserChip() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs">
      <p className="text-gray-300">{user.name}</p>
      <p className="text-[11px] text-gray-500">{user.plan.toUpperCase()}</p>
    </div>
  );
}
