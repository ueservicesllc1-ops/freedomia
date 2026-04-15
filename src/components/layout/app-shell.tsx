export function AppShell({ children }: { children: React.ReactNode }) {
  const menuItems = [
    "File",
    "Edit",
    "Selection",
    "View",
    "Go",
    "Run",
    "Terminal",
    "Help",
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background lg:h-screen lg:overflow-hidden">
      <header className="flex h-9 items-center border-b border-border/80 bg-[#0b1019] px-3">
        <div className="flex items-center gap-4 text-[11px] text-gray-300">
          <span className="font-semibold tracking-wide text-gray-100">Freedom AI</span>
          {menuItems.map((item) => (
            <button key={item} type="button" className="hover:text-white">
              {item}
            </button>
          ))}
        </div>
      </header>
      <main className="flex-1 overflow-hidden">{children}</main>
    </div>
  );
}
