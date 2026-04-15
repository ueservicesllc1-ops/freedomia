import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/components/auth/logout-button";
import { UserChip } from "@/components/auth/user-chip";

export function Topbar() {
  return (
    <header className="sticky top-0 z-20 flex h-11 items-center justify-between border-b border-border/80 bg-background/90 px-3 backdrop-blur lg:px-3">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.12em] text-gray-400">WORKSPACE</p>
      </div>
      <div className="flex items-center gap-1.5">
        <UserChip />
        <Button variant="ghost" className="h-8 px-2.5 text-xs">
          Docs
        </Button>
        <Button className="h-8 px-2.5 text-xs">New Chat</Button>
        <LogoutButton />
      </div>
    </header>
  );
}
