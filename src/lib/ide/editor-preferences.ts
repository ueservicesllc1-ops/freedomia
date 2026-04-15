import * as monaco from "monaco-editor";
import type { editor } from "monaco-editor";

const STORAGE_KEY = "freedom_ide_editor_prefs_v1";

export type StoredEditorPreferences = {
  multiCursorModifier?: "alt" | "ctrlCmd";
  columnSelection?: boolean;
};

export function loadEditorPreferences(): StoredEditorPreferences {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StoredEditorPreferences;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed;
  } catch {
    return {};
  }
}

export function saveEditorPreferences(prefs: StoredEditorPreferences): void {
  if (typeof window === "undefined") return;
  try {
    const prev = loadEditorPreferences();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...prev, ...prefs }));
  } catch {
    // ignore quota / private mode
  }
}

/** Persist modifier + column mode after they change on the live editor instance. */
export function saveEditorPreferencesFromEditor(ed: editor.IStandaloneCodeEditor): void {
  saveEditorPreferences({
    multiCursorModifier: ed.getOption(monaco.editor.EditorOption.multiCursorModifier) as
      | "alt"
      | "ctrlCmd",
    columnSelection: ed.getOption(monaco.editor.EditorOption.columnSelection),
  });
}

export function mergeOptionsWithEditorPreferences(
  base: editor.IStandaloneEditorConstructionOptions,
  prefs: StoredEditorPreferences,
): editor.IStandaloneEditorConstructionOptions {
  return {
    ...base,
    ...(prefs.multiCursorModifier !== undefined && {
      multiCursorModifier: prefs.multiCursorModifier,
    }),
    ...(prefs.columnSelection !== undefined && { columnSelection: prefs.columnSelection }),
  };
}
