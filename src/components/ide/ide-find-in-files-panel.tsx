"use client";

import { useCallback, useState } from "react";
import type { FindInFilesMatch } from "@/lib/ide/find-in-files";

type Props = {
  initialQuery?: string;
  onSearch: (query: string, caseSensitive: boolean) => void;
  results: FindInFilesMatch[];
  searching: boolean;
  onPick: (match: FindInFilesMatch) => void;
};

export function IdeFindInFilesPanel({
  initialQuery = "",
  onSearch,
  results,
  searching,
  onPick,
}: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [caseSensitive, setCaseSensitive] = useState(false);

  const run = useCallback(() => {
    onSearch(query, caseSensitive);
  }, [onSearch, query, caseSensitive]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0f1421]">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/60 px-3 py-2">
        <input
          type="search"
          value={query}
          autoFocus
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") run();
          }}
          placeholder="Search in workspace…"
          className="min-w-[180px] flex-1 rounded border border-border/50 bg-[#0c1018] px-2 py-1 text-[11px] text-gray-200 outline-none placeholder:text-gray-600 focus:border-indigo-400/40"
          aria-label="Find in files query"
        />
        <label className="flex items-center gap-1.5 text-[10px] text-gray-500">
          <input
            type="checkbox"
            checked={caseSensitive}
            onChange={(e) => setCaseSensitive(e.target.checked)}
            className="rounded border-border/60"
          />
          Match case
        </label>
        <button
          type="button"
          onClick={run}
          disabled={searching || !query.trim()}
          className="rounded bg-indigo-600/80 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
        >
          {searching ? "Searching…" : "Search"}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {results.length === 0 && !searching ? (
          <p className="px-3 py-3 text-[11px] text-gray-600">
            Enter text and press Search to find matches across explorer files (cached + loaded content).
          </p>
        ) : null}
        <ul className="divide-y divide-border/40 font-mono text-[11px]">
          {results.map((m, i) => (
            <li key={`${m.path}:${m.line}:${m.column}:${i}`}>
              <button
                type="button"
                onClick={() => onPick(m)}
                className="flex w-full flex-col items-start gap-0.5 px-3 py-1.5 text-left hover:bg-white/5"
              >
                <span className="text-indigo-300/90">
                  {m.path}
                  <span className="text-gray-500">
                    {" "}
                    :{m.line}:{m.column}
                  </span>
                </span>
                <span className="truncate text-gray-400">{m.preview}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
