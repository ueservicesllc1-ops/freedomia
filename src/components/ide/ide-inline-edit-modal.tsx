"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { defaultChatModelId } from "@/lib/chat/provider-config";

type IdeInlineEditModalProps = {
  open: boolean;
  onClose: () => void;
  filePath: string;
  currentContent: string;
  modelId: string;
  onApplied: (newContent: string) => void;
};

function simpleDiffLines(before: string, after: string) {
  const a = before.split("\n");
  const b = after.split("\n");
  const max = Math.max(a.length, b.length);
  const rows: { n: number; old?: string; neu?: string; type: "same" | "chg" | "add" | "del" }[] = [];
  for (let i = 0; i < max; i += 1) {
    const o = a[i];
    const n = b[i];
    if (o === n) {
      rows.push({ n: i + 1, old: o, neu: n, type: "same" });
    } else if (o === undefined) {
      rows.push({ n: i + 1, neu: n, type: "add" });
    } else if (n === undefined) {
      rows.push({ n: i + 1, old: o, type: "del" });
    } else {
      rows.push({ n: i + 1, old: o, neu: n, type: "chg" });
    }
  }
  return rows.slice(0, 400);
}

export function IdeInlineEditModal({
  open,
  onClose,
  filePath,
  currentContent,
  modelId,
  onApplied,
}: IdeInlineEditModalProps) {
  const [instruction, setInstruction] = useState("");
  const [suggested, setSuggested] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [applyLoading, setApplyLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setInstruction("");
      setSuggested(null);
      setError(null);
      setLoading(false);
      setApplyLoading(false);
    }
  }, [open]);

  const diffRows = useMemo(() => {
    if (!suggested) return [];
    return simpleDiffLines(currentContent, suggested);
  }, [currentContent, suggested]);

  if (!open) return null;

  async function runSuggest() {
    const ins = instruction.trim();
    if (!ins) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ide/suggest-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: filePath,
          instruction: ins,
          content: currentContent,
          modelId: modelId || defaultChatModelId,
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        suggestedContent?: string;
        error?: string;
      };
      if (!response.ok || !payload.ok || !payload.suggestedContent) {
        setError(payload.error ?? "Suggest failed");
        setSuggested(null);
        return;
      }
      setSuggested(payload.suggestedContent);
    } catch {
      setError("Network error");
      setSuggested(null);
    } finally {
      setLoading(false);
    }
  }

  async function runApply() {
    if (!suggested) return;
    setApplyLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ide/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: filePath, content: suggested }),
      });
      const payload = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        setError(payload.error ?? "Write failed");
        return;
      }
      onApplied(suggested);
      onClose();
    } catch {
      setError("Write request failed");
    } finally {
      setApplyLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Inline edit"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-border/80 bg-[#121826] shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="border-b border-border/70 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-100">Inline edit (Ctrl+Alt+K)</h2>
          <p className="mt-1 truncate font-mono text-[11px] text-gray-500">{filePath}</p>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <label className="block text-[11px] text-gray-400">
            Instruction
            <textarea
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              rows={3}
              placeholder="Describe the change you want in this file…"
              className="mt-1 w-full rounded-md border border-border bg-[#0f1421] px-3 py-2 text-[12px] text-gray-100 outline-none placeholder:text-gray-600"
            />
          </label>

          <div className="flex gap-2">
            <Button
              className="h-8 px-3 text-[11px]"
              onClick={() => void runSuggest()}
              disabled={loading || !instruction.trim()}
            >
              {loading ? "Generating…" : "Generate"}
            </Button>
            <span className="self-center text-[10px] text-gray-500">
              Apply requires IDE_FILE_WRITE_ENABLED=true
            </span>
          </div>

          {error ? <p className="text-[11px] text-red-300">{error}</p> : null}

          {suggested ? (
            <div className="space-y-2">
              <p className="text-[11px] font-medium text-gray-400">Preview diff (truncated)</p>
              <div className="max-h-48 overflow-auto rounded border border-border/60 bg-[#0a0e14] font-mono text-[10px] leading-snug">
                {diffRows.map((row) => (
                  <div
                    key={row.n}
                    className={
                      row.type === "same"
                        ? "text-gray-500"
                        : row.type === "add"
                          ? "bg-emerald-500/15 text-emerald-100"
                          : row.type === "del"
                            ? "bg-red-500/15 text-red-200"
                            : "bg-amber-500/10 text-amber-100"
                    }
                  >
                    {row.type === "del" || row.type === "chg" ? (
                      <span className="block whitespace-pre-wrap pl-2">- {row.old ?? ""}</span>
                    ) : null}
                    {row.type === "add" || row.type === "chg" ? (
                      <span className="block whitespace-pre-wrap pl-2">+ {row.neu ?? ""}</span>
                    ) : null}
                    {row.type === "same" ? (
                      <span className="block whitespace-pre-wrap pl-2"> {row.old}</span>
                    ) : null}
                  </div>
                ))}
              </div>
              <Button
                className="h-8 px-3 text-[11px]"
                onClick={() => void runApply()}
                disabled={applyLoading}
              >
                {applyLoading ? "Writing…" : "Apply to file"}
              </Button>
            </div>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-border/70 px-4 py-2">
          <Button variant="ghost" className="h-8 px-3 text-[11px]" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
