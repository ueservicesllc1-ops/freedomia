export type FindInFilesMatch = {
  path: string;
  line: number;
  column: number;
  preview: string;
};

const DEFAULT_MAX = 400;

/**
 * Search a plain string across many files (line-based, case-insensitive optional).
 * `loadText` returns file body or null if unreadable.
 */
export async function searchAcrossFiles(
  query: string,
  paths: string[],
  loadText: (path: string) => Promise<string | null>,
  options?: { caseSensitive?: boolean; maxResults?: number },
): Promise<FindInFilesMatch[]> {
  const q = query.trim();
  if (!q) return [];

  const caseSensitive = options?.caseSensitive ?? false;
  const maxResults = options?.maxResults ?? DEFAULT_MAX;
  const needle = caseSensitive ? q : q.toLowerCase();

  const results: FindInFilesMatch[] = [];

  for (const path of paths) {
    if (results.length >= maxResults) break;
    const raw = await loadText(path);
    if (raw == null) continue;

    const lines = raw.split(/\r?\n/);

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
      if (results.length >= maxResults) break;
      const line = lines[lineIndex]!;
      const segment = caseSensitive ? line : line.toLowerCase();
      let col = 0;
      let found = segment.indexOf(needle, col);
      while (found !== -1) {
        results.push({
          path,
          line: lineIndex + 1,
          column: found + 1,
          preview: line.length > 200 ? `${line.slice(0, 197)}…` : line,
        });
        if (results.length >= maxResults) break;
        col = found + needle.length;
        found = segment.indexOf(needle, col);
      }
    }
  }

  return results;
}
