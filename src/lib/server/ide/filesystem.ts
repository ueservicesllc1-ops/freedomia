import "server-only";

import path from "node:path";
import { promises as fs } from "node:fs";
import type { IdeNode } from "@/types/ide";

const MAX_FILE_BYTES = 300_000;
const SKIP_DIRS = new Set(["node_modules", ".next", ".git"]);
const ROOT_FILES = new Set(["package.json", "tsconfig.json", ".env.local", "next.config.ts"]);
const ROOT_DIRS = new Set(["src", "public"]);

const workspaceRoot = process.cwd();

function ensureWorkspacePath(relativePath: string) {
  const normalized = relativePath.replace(/\\/g, "/");
  const absolute = path.resolve(workspaceRoot, normalized);
  if (!absolute.startsWith(workspaceRoot)) {
    throw new Error("Invalid path outside workspace");
  }
  return absolute;
}

async function buildNode(absPath: string, relPath: string): Promise<IdeNode | null> {
  const stat = await fs.stat(absPath);
  const name = path.basename(absPath);

  if (stat.isDirectory()) {
    if (SKIP_DIRS.has(name)) return null;

    const entries = await fs.readdir(absPath, { withFileTypes: true });
    const children: IdeNode[] = [];

    for (const entry of entries) {
      const childRelPath = relPath ? `${relPath}/${entry.name}` : entry.name;
      const childAbsPath = path.join(absPath, entry.name);
      const childNode = await buildNode(childAbsPath, childRelPath);
      if (childNode) children.push(childNode);
    }

    children.sort((a, b) => {
      if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    return {
      name,
      path: relPath,
      type: "directory",
      children,
    };
  }

  return {
    name,
    path: relPath,
    type: "file",
  };
}

export async function getIdeTree() {
  const entries = await fs.readdir(workspaceRoot, { withFileTypes: true });
  const nodes: IdeNode[] = [];

  for (const entry of entries) {
    if (entry.isDirectory() && !ROOT_DIRS.has(entry.name)) continue;
    if (entry.isFile() && !ROOT_FILES.has(entry.name)) continue;

    const absPath = path.join(workspaceRoot, entry.name);
    const node = await buildNode(absPath, entry.name);
    if (node) nodes.push(node);
  }

  nodes.sort((a, b) => {
    if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return nodes;
}

export async function readIdeFile(relativePath: string) {
  const absPath = ensureWorkspacePath(relativePath);
  const stat = await fs.stat(absPath);

  if (!stat.isFile()) {
    throw new Error("Path is not a file");
  }

  if (stat.size > MAX_FILE_BYTES) {
    throw new Error("File too large for editor preview");
  }

  return fs.readFile(absPath, "utf8");
}

export async function writeIdeFile(relativePath: string, content: string) {
  const absPath = ensureWorkspacePath(relativePath);
  const parent = path.dirname(absPath);
  if (!parent.startsWith(workspaceRoot)) {
    throw new Error("Invalid path outside workspace");
  }
  await fs.mkdir(parent, { recursive: true });
  await fs.writeFile(absPath, content, "utf8");
}
