"use client";

import { createContext, useContext, useMemo, useState } from "react";

type AppState = {
  selectedAgentId: string;
  setSelectedAgentId: (agentId: string) => void;
};

const AppContext = createContext<AppState | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [selectedAgentId, setSelectedAgentId] = useState("dev-agent");

  const value = useMemo(
    () => ({ selectedAgentId, setSelectedAgentId }),
    [selectedAgentId],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppStore() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppStore must be used within AppProvider");
  }

  return context;
}
