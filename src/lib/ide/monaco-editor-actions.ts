import type { editor } from "monaco-editor";

/** Monaco / VS Code command ids bound to the standalone editor. */
export const MonacoEditorCommands = {
  undo: "undo",
  redo: "redo",
  cut: "editor.action.clipboardCutAction",
  copy: "editor.action.clipboardCopyAction",
  paste: "editor.action.clipboardPasteAction",
  find: "actions.find",
  replace: "editor.action.startFindReplaceAction",
  lineComment: "editor.action.commentLine",
  blockComment: "editor.action.blockComment",
} as const;

export type RunMonacoEditorActionOptions = {
  /**
   * Defer execution so a parent menu can close and release focus first
   * (needed for Find/Replace widget to capture keyboard reliably).
   */
  afterMenuDismiss?: boolean;
};

/**
 * Runs a Monaco editor command on the **current** editor instance (active tab model).
 * Uses `IEditorAction.run()` when registered; falls back to `editor.trigger`.
 */
export function runMonacoEditorAction(
  ed: editor.IStandaloneCodeEditor | null,
  actionId: string,
  options?: RunMonacoEditorActionOptions,
): void {
  if (!ed) return;
  if (!ed.getModel()) return;

  const execute = () => {
    ed.layout();
    ed.focus();
    const action = ed.getAction(actionId);
    if (action) {
      void action.run();
      return;
    }
    ed.trigger("menu", actionId, null);
  };

  if (options?.afterMenuDismiss) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(execute);
    });
  } else {
    execute();
  }
}
