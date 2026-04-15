import type { IdeNode } from "@/types/ide";

export function collectFilePathsFromIdeTree(nodes: IdeNode[]): string[] {
  const out: string[] = [];
  function walk(list: IdeNode[]) {
    for (const node of list) {
      if (node.type === "file") {
        out.push(node.path);
      } else if (node.children?.length) {
        walk(node.children);
      }
    }
  }
  walk(nodes);
  return out.sort((a, b) => a.localeCompare(b));
}

export function filterIdeTree(nodes: IdeNode[], query: string): IdeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;
  const out: IdeNode[] = [];
  for (const node of nodes) {
    if (node.type === "file") {
      if (node.name.toLowerCase().includes(q)) out.push(node);
    } else {
      const children = node.children ? filterIdeTree(node.children, q) : [];
      const selfMatch = node.name.toLowerCase().includes(q);
      if (selfMatch && node.children) {
        out.push({ ...node, children: node.children });
      } else if (children.length > 0) {
        out.push({ ...node, children });
      }
    }
  }
  return out;
}

export function languageLabelFromPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".tsx")) return "TypeScript React";
  if (lower.endsWith(".ts")) return "TypeScript";
  if (lower.endsWith(".jsx")) return "JavaScript React";
  if (lower.endsWith(".js")) return "JavaScript";
  if (lower.endsWith(".json")) return "JSON";
  if (lower.endsWith(".css")) return "CSS";
  if (lower.endsWith(".scss")) return "SCSS";
  if (lower.endsWith(".md")) return "Markdown";
  if (lower.endsWith(".env.local") || lower.endsWith(".env")) return "Environment";
  if (lower.endsWith(".html")) return "HTML";
  return "Plain Text";
}

/** Monaco `language` prop (rough mapping). */
export function monacoLanguageIdFromPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".tsx")) return "typescript";
  if (lower.endsWith(".ts")) return "typescript";
  if (lower.endsWith(".jsx")) return "javascript";
  if (lower.endsWith(".js")) return "javascript";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".css")) return "css";
  if (lower.endsWith(".scss")) return "scss";
  if (lower.endsWith(".html")) return "html";
  if (lower.endsWith(".md")) return "markdown";
  if (lower.endsWith(".env.local") || lower.endsWith(".env")) return "plaintext";
  return "plaintext";
}
