/** Map markdown fence language tag → file extension for new tabs. */
export function fenceLanguageToFileExtension(lang: string): string {
  const raw = lang.trim().toLowerCase();
  if (!raw) return "txt";
  const token = raw.split(/[\s:]+/)[0] ?? raw;

  if (token === "typescriptreact" || token === "tsx") return "tsx";
  if (token === "typescript" || token === "ts") return "ts";
  if (token === "javascriptreact" || token === "jsx") return "jsx";
  if (token === "javascript" || token === "js" || token === "mjs" || token === "cjs") return "js";
  if (token === "json" || token === "jsonc") return "json";
  if (token === "css" || token === "scss" || token === "sass" || token === "less") return "css";
  if (token === "html" || token === "htm") return "html";
  if (token === "markdown" || token === "md" || token === "mdx") return "md";
  if (token === "python" || token === "py") return "py";
  if (token === "rust" || token === "rs") return "rs";
  if (token === "go") return "go";
  if (token === "env" || token === "dotenv") return "env";
  if (token === "shell" || token === "bash" || token === "sh" || token === "zsh") return "sh";

  return "txt";
}
