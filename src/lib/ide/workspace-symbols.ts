/** Lightweight symbol index from file text (export/function/class/…) — no TS server required. */

export type WorkspaceSymbol = {
  name: string;
  filePath: string;
  line: number;
  column: number;
  kind: "function" | "class" | "interface" | "type" | "const" | "enum" | "other";
};

const LINE_PATTERNS: { kind: WorkspaceSymbol["kind"]; re: RegExp }[] = [
  { kind: "function", re: /^\s*export\s+async\s+function\s+([A-Za-z0-9_$]+)/ },
  { kind: "function", re: /^\s*export\s+function\s+([A-Za-z0-9_$]+)/ },
  { kind: "function", re: /^\s*function\s+([A-Za-z0-9_$]+)/ },
  { kind: "class", re: /^\s*export\s+class\s+([A-Za-z0-9_$]+)/ },
  { kind: "class", re: /^\s*class\s+([A-Za-z0-9_$]+)/ },
  { kind: "interface", re: /^\s*export\s+interface\s+([A-Za-z0-9_$]+)/ },
  { kind: "interface", re: /^\s*interface\s+([A-Za-z0-9_$]+)/ },
  { kind: "type", re: /^\s*export\s+type\s+([A-Za-z0-9_$]+)/ },
  { kind: "type", re: /^\s*type\s+([A-Za-z0-9_$]+)\s*=/ },
  { kind: "const", re: /^\s*export\s+const\s+([A-Za-z0-9_$]+)/ },
  { kind: "const", re: /^\s*const\s+([A-Za-z0-9_$]+)\s*=/ },
  { kind: "enum", re: /^\s*export\s+enum\s+([A-Za-z0-9_$]+)/ },
  { kind: "enum", re: /^\s*enum\s+([A-Za-z0-9_$]+)/ },
];

export function extractSymbolsFromFile(filePath: string, content: string): WorkspaceSymbol[] {
  const lines = content.split(/\r?\n/);
  const out: WorkspaceSymbol[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    for (const { kind, re } of LINE_PATTERNS) {
      const m = re.exec(line);
      if (m?.[1]) {
        const name = m[1];
        const column = line.indexOf(name) + 1;
        out.push({
          name,
          filePath,
          line: i + 1,
          column: column > 0 ? column : 1,
          kind,
        });
        break;
      }
    }
  }
  return out;
}

export function indexWorkspaceSymbols(
  files: string[],
  getContent: (path: string) => string | undefined,
): WorkspaceSymbol[] {
  const all: WorkspaceSymbol[] = [];
  for (const path of files) {
    const content = getContent(path);
    if (content === undefined) continue;
    if (content.length > 500_000) continue;
    all.push(...extractSymbolsFromFile(path, content));
  }
  return all.sort((a, b) => a.name.localeCompare(b.name));
}
