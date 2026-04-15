"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/** Run / debug menubar — wired from /chat (terminal, breakpoints, launch.json). */
export type IdeRunActions = {
  startDebugging: () => void;
  runWithoutDebugging: () => void;
  stopDebugging: () => void;
  restartDebugging: () => void;
  openConfigurations: () => void;
  addConfiguration: () => void;
  stepOver: () => void;
  stepInto: () => void;
  stepOut: () => void;
  continueDebug: () => void;
  toggleBreakpoint: () => void;
  newBreakpointConditional: () => void;
  newBreakpointLogpoint: () => void;
  enableAllBreakpoints: () => void;
  disableAllBreakpoints: () => void;
  removeAllBreakpoints: () => void;
  installAdditionalDebuggers: () => void;
  isRunning: boolean;
  canStop: boolean;
  canRestart: boolean;
  /** True only when a real debug adapter reports paused (not used yet). */
  canStep: boolean;
  openConfigurationsAvailable: boolean;
};

type IdeRunContextValue = {
  register: (actions: IdeRunActions | null) => void;
  actions: IdeRunActions | null;
};

const IdeRunContext = createContext<IdeRunContextValue | undefined>(undefined);

export function IdeRunProvider({ children }: { children: ReactNode }) {
  const [actions, setActions] = useState<IdeRunActions | null>(null);
  const register = useCallback((next: IdeRunActions | null) => {
    setActions(next);
  }, []);

  const value = useMemo(() => ({ register, actions }), [register, actions]);

  return <IdeRunContext.Provider value={value}>{children}</IdeRunContext.Provider>;
}

export function useIdeRun() {
  const ctx = useContext(IdeRunContext);
  if (!ctx) {
    throw new Error("useIdeRun must be used within IdeRunProvider");
  }
  return ctx;
}
