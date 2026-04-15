import type { Monaco } from "@monaco-editor/react";

/**
 * One-time Monaco workspace defaults (TS/JS language services) before the editor mounts.
 * Improves IntelliSense and JSX handling without replacing Monaco’s native keybindings or commands.
 */
export function bootstrapIdeMonacoWorkspace(monaco: Monaco): void {
  const ts = monaco.languages.typescript;

  const shared = {
    target: ts.ScriptTarget.ESNext,
    allowNonTsExtensions: true,
    allowJs: true,
    allowSyntheticDefaultImports: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    jsx: ts.JsxEmit.React,
    reactNamespace: "React",
    strict: false,
    noEmit: true,
    esModuleInterop: true,
    skipLibCheck: true,
    resolveJsonModule: true,
    isolatedModules: true,
  } satisfies Parameters<typeof ts.typescriptDefaults.setCompilerOptions>[0];

  ts.typescriptDefaults.setCompilerOptions(shared);
  ts.javascriptDefaults.setCompilerOptions({
    ...shared,
    allowJs: true,
  });

  const diagnostics = {
    noSemanticValidation: false,
    noSyntaxValidation: false,
    diagnosticCodesToIgnore: [] as number[],
  };
  ts.javascriptDefaults.setDiagnosticsOptions(diagnostics);
  ts.typescriptDefaults.setDiagnosticsOptions(diagnostics);
}
