"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";

export type IdeTerminalHandle = {
  appendLine: (line: string) => void;
  clear: () => void;
  /** Runs a command via /api/terminal/exec. Pass AbortSignal to support Stop (debug). */
  runCommand: (command: string, signal?: AbortSignal) => Promise<void>;
  isBusy: () => boolean;
};

type IdeTerminalPanelProps = {
  /** Seed lines when panel mounts (optional). */
  initialLines?: string[];
};

export const IdeTerminalPanel = forwardRef<IdeTerminalHandle, IdeTerminalPanelProps>(
  function IdeTerminalPanel({ initialLines }, ref) {
    const [lines, setLines] = useState<string[]>(
      initialLines ?? [
        "Freedom terminal bridge — one-shot commands (not a full PTY).",
        "Set TERMINAL_EXEC_ENABLED=true in .env.local to run commands in the project folder.",
      ],
    );
    const [cmd, setCmd] = useState("");
    const [running, setRunning] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    const runCommandImpl = useCallback(async (command: string, signal?: AbortSignal) => {
      const c = command.trim();
      if (!c) return;
      setRunning(true);
      setLines((prev) => [...prev, `> ${c}`]);
      try {
        const response = await fetch("/api/terminal/exec", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ command: c }),
          signal,
        });
        const payload = (await response.json()) as {
          ok: boolean;
          stdout?: string;
          stderr?: string;
          error?: string;
        };
        if (!response.ok || !payload.ok) {
          setLines((prev) => [...prev, payload.error ?? "Command blocked or failed."]);
          return;
        }
        const out = [payload.stdout, payload.stderr].filter(Boolean).join("\n");
        setLines((prev) => [...prev, out || "(no output)"]);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") {
          setLines((prev) => [...prev, "[aborted]"]);
        } else {
          setLines((prev) => [...prev, "Network error calling terminal API."]);
        }
      } finally {
        setRunning(false);
      }
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        appendLine: (line: string) => setLines((prev) => [...prev, line]),
        clear: () => setLines([]),
        runCommand: runCommandImpl,
        isBusy: () => running,
      }),
      [runCommandImpl, running],
    );

    useEffect(() => {
      bottomRef.current?.scrollIntoView({ block: "end" });
    }, [lines]);

    async function runCommand() {
      const c = cmd.trim();
      if (!c || running) return;
      setCmd("");
      await runCommandImpl(c);
    }

    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 font-mono text-[11px] leading-relaxed text-gray-400">
          {lines.map((line, i) => (
            <p key={`${i}-${line.slice(0, 24)}`} className="whitespace-pre-wrap break-all">
              {line}
            </p>
          ))}
          <div ref={bottomRef} />
        </div>
        <div className="flex shrink-0 gap-1 border-t border-border/60 bg-[#0c1018] px-2 py-1.5">
          <span className="pt-1.5 font-mono text-[10px] text-gray-600">$</span>
          <input
            type="text"
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void runCommand();
              }
            }}
            disabled={running}
            placeholder="npm run lint"
            className="min-w-0 flex-1 rounded border border-border/50 bg-[#0f1421] px-2 py-1 font-mono text-[11px] text-gray-200 outline-none placeholder:text-gray-600"
            autoComplete="off"
            spellCheck={false}
            aria-label="Terminal command"
          />
          <Button
            className="h-7 shrink-0 px-2 text-[10px]"
            onClick={() => void runCommand()}
            disabled={running || !cmd.trim()}
          >
            Run
          </Button>
        </div>
      </div>
    );
  },
);
