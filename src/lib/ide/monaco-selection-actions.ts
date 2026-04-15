import * as monaco from "monaco-editor";
import type { editor } from "monaco-editor";
import { saveEditorPreferencesFromEditor } from "@/lib/ide/editor-preferences";
import { runMonacoEditorAction } from "@/lib/ide/monaco-editor-actions";

/** IDs used by the Selection menubar and `IdeEditorActions.selectionRun`. */
export type SelectionMenuActionId =
  | "selectAll"
  | "expandSelection"
  | "shrinkSelection"
  | "copyLineUp"
  | "copyLineDown"
  | "moveLineUp"
  | "moveLineDown"
  | "duplicateSelection"
  | "addCursorAbove"
  | "addCursorBelow"
  | "addCursorsToLineEnds"
  | "addNextOccurrence"
  | "addPreviousOccurrence"
  | "selectAllOccurrences"
  | "toggleMultiCursorModifier"
  | "toggleColumnSelection";

/** Native Monaco command ids (same as VS Code core where applicable). */
const MONACO_SELECTION_COMMANDS: Partial<Record<SelectionMenuActionId, string>> = {
  selectAll: "editor.action.selectAll",
  expandSelection: "editor.action.smartSelect.expand",
  shrinkSelection: "editor.action.smartSelect.shrink",
  copyLineUp: "editor.action.copyLinesUpAction",
  copyLineDown: "editor.action.copyLinesDownAction",
  moveLineUp: "editor.action.moveLinesUpAction",
  moveLineDown: "editor.action.moveLinesDownAction",
  duplicateSelection: "editor.action.duplicateSelection",
  addCursorAbove: "editor.action.insertCursorAbove",
  addCursorBelow: "editor.action.insertCursorBelow",
  addCursorsToLineEnds: "editor.action.insertCursorAtEndOfEachLineSelected",
  addNextOccurrence: "editor.action.addSelectionToNextFindMatch",
  addPreviousOccurrence: "editor.action.addSelectionToPreviousFindMatch",
  selectAllOccurrences: "editor.action.selectHighlights",
};

/**
 * Runs Selection menu actions on the active editor: Monaco commands or `updateOptions` toggles.
 */
export function runSelectionMenuAction(
  ed: editor.IStandaloneCodeEditor | null,
  id: SelectionMenuActionId,
): void {
  if (!ed || !ed.getModel()) return;

  if (id === "toggleMultiCursorModifier") {
    ed.focus();
    const current = ed.getOption(monaco.editor.EditorOption.multiCursorModifier) as
      | "alt"
      | "ctrlCmd";
    const next: "alt" | "ctrlCmd" = current === "ctrlCmd" ? "alt" : "ctrlCmd";
    ed.updateOptions({ multiCursorModifier: next });
    saveEditorPreferencesFromEditor(ed);
    return;
  }

  if (id === "toggleColumnSelection") {
    ed.focus();
    const on = ed.getOption(monaco.editor.EditorOption.columnSelection);
    ed.updateOptions({ columnSelection: !on });
    saveEditorPreferencesFromEditor(ed);
    return;
  }

  const commandId = MONACO_SELECTION_COMMANDS[id];
  if (commandId) {
    runMonacoEditorAction(ed, commandId);
  }
}
