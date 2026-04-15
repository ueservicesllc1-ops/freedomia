/** Minimal VS Code launch.json helpers (Freedom AI Run menu). */

export const LAUNCH_JSON_PATH = ".vscode/launch.json";

export const DEFAULT_LAUNCH_JSON = `{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Freedom: npm run lint",
      "type": "node",
      "request": "launch",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "lint"],
      "cwd": "\${workspaceFolder}",
      "console": "integratedTerminal"
    }
  ]
}`;

export function extractDebugCommandFromLaunchJson(text: string): string {
  try {
    const j = JSON.parse(text) as { configurations?: Record<string, unknown>[] };
    const c = j.configurations?.[0];
    if (!c) return "npm run lint";
    if (typeof c.program === "string") {
      const prog = c.program as string;
      return prog.startsWith("node ") ? prog : `node ${prog}`;
    }
    if (typeof c.command === "string") {
      return c.command as string;
    }
    const exe = c.runtimeExecutable;
    const args = c.runtimeArgs;
    if (typeof exe === "string" && Array.isArray(args)) {
      return [exe, ...args.map(String)].join(" ");
    }
    return "npm run lint";
  } catch {
    return "npm run lint";
  }
}

export function appendConfigurationToLaunchJson(text: string): string {
  try {
    const j = JSON.parse(text) as { version?: string; configurations?: object[] };
    if (!Array.isArray(j.configurations)) j.configurations = [];
    const n = j.configurations.length + 1;
    j.configurations.push({
      name: `Freedom: configuration ${n}`,
      type: "node",
      request: "launch",
      runtimeExecutable: "npm",
      runtimeArgs: ["run", "lint"],
    });
    return JSON.stringify(j, null, 2);
  } catch {
    return DEFAULT_LAUNCH_JSON;
  }
}
