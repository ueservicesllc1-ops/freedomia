import "server-only";

import { getIdeTree, readIdeFile } from "@/lib/server/ide/filesystem";
import type { ChatProviderRequest } from "@/types/chat";
import type { IdeNode } from "@/types/ide";

const MAX_PER_FILE = 24_000;
const MAX_TREE_CHARS = 14_000;

function stringifyTree(nodes: IdeNode[], depth = 0): string {
  const pad = "  ".repeat(depth);
  let out = "";
  for (const node of nodes) {
    const label = node.type === "directory" ? `${node.name}/` : node.name;
    out += `${pad}${label}\n`;
    if (node.children?.length) {
      out += stringifyTree(node.children, depth + 1);
    }
  }
  return out;
}

export async function buildAugmentedUserPrompt(
  request: ChatProviderRequest,
): Promise<string> {
  const ctx = request.context;
  if (!ctx?.attachedFilePaths?.length && !ctx?.includeCodebase) {
    return request.prompt;
  }

  const blocks: string[] = [request.prompt.trimEnd()];

  if (ctx.includeCodebase) {
    try {
      const tree = await getIdeTree();
      const outline = stringifyTree(tree).slice(0, MAX_TREE_CHARS);
      blocks.push(
        "\n\n---\n[Project structure — use this to reason about the codebase]\n" + outline,
      );
    } catch {
      blocks.push("\n\n---\n[Project structure]\n(unable to load tree)");
    }
  }

  const paths = ctx.attachedFilePaths ?? [];
  for (const filePath of paths.slice(0, 16)) {
    try {
      const normalized = filePath.replace(/\\/g, "/").replace(/^\//, "");
      const content = await readIdeFile(normalized);
      const clipped = content.slice(0, MAX_PER_FILE);
      blocks.push(`\n\n---\n[File: ${normalized}]\n${clipped}`);
      if (content.length > MAX_PER_FILE) {
        blocks.push(`\n… (truncated, file was ${content.length} chars)`);
      }
    } catch {
      blocks.push(`\n\n---\n[File: ${filePath}]\n(unable to read file)`);
    }
  }

  return blocks.join("\n");
}
