import type { editor } from "monaco-editor";

/**
 * Default construction options for the IDE code editor (VS Code–like editing).
 * Used by {@link IdeMonacoEditor}; keep in sync with product expectations.
 */
export const FULL_MONACO_EDITOR_OPTIONS: editor.IStandaloneEditorConstructionOptions = {
  readOnly: false,
  domReadOnly: false,
  automaticLayout: true,
  minimap: {
    enabled: true,
    scale: 0.85,
    showSlider: "mouseover",
    renderCharacters: true,
    maxColumn: 120,
  },
  fontSize: 13,
  lineHeight: 22,
  fontLigatures: true,
  smoothScrolling: true,
  cursorBlinking: "smooth",
  cursorSmoothCaretAnimation: "on",
  wordWrap: "off",
  scrollBeyondLastLine: false,
  lineNumbers: "on",
  renderLineHighlight: "line",
  selectOnLineNumbers: true,
  glyphMargin: true,
  folding: true,
  foldingHighlight: true,
  bracketPairColorization: { enabled: true },
  stickyScroll: { enabled: true },
  multiCursorModifier: "alt",
  multiCursorPaste: "spread",
  quickSuggestions: true,
  suggestOnTriggerCharacters: true,
  acceptSuggestionOnEnter: "on",
  parameterHints: { enabled: true },
  tabSize: 2,
  insertSpaces: true,
  detectIndentation: true,
  autoClosingBrackets: "always",
  autoClosingQuotes: "always",
  autoSurround: "languageDefined",
  formatOnPaste: false,
  formatOnType: false,
};
