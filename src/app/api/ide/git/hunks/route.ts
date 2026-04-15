import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { NextResponse } from "next/server";

const execFileAsync = promisify(execFile);

export type GitHunk = {
  path: string;
  line: number;
};

/**
 * Returns changed line anchors from `git diff` (working tree vs HEAD).
 * Empty when not a git repo or git unavailable.
 */
export async function GET() {
  try {
    const { stdout } = await execFileAsync(
      "git",
      ["diff", "-U0", "--no-color", "HEAD"],
      {
        cwd: process.cwd(),
        maxBuffer: 10 * 1024 * 1024,
        windowsHide: true,
      },
    );
    const hunks = parseGitDiffUnified(stdout);
    return NextResponse.json({ ok: true, hunks });
  } catch {
    return NextResponse.json({ ok: true, hunks: [] as GitHunk[] });
  }
}

function parseGitDiffUnified(diff: string): GitHunk[] {
  const hunks: GitHunk[] = [];
  let currentPath = "";
  for (const line of diff.split(/\r?\n/)) {
    if (line.startsWith("diff --git ")) {
      currentPath = "";
      continue;
    }
    const mPath = /^\+\+\+ b\/(.+)$/.exec(line);
    if (mPath) {
      currentPath = mPath[1] ?? "";
      continue;
    }
    const mHunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (mHunk && currentPath) {
      const start = Number.parseInt(mHunk[1] ?? "1", 10);
      if (!Number.isNaN(start)) {
        hunks.push({ path: currentPath.replace(/\\/g, "/"), line: start });
      }
    }
  }
  return dedupeSort(hunks);
}

function dedupeSort(hunks: GitHunk[]): GitHunk[] {
  const key = (h: GitHunk) => `${h.path}:${h.line}`;
  const seen = new Set<string>();
  const out: GitHunk[] = [];
  for (const h of hunks) {
    const k = key(h);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(h);
  }
  out.sort((a, b) => {
    const c = a.path.localeCompare(b.path);
    return c !== 0 ? c : a.line - b.line;
  });
  return out;
}
