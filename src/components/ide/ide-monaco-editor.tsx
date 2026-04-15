"use client";

import { useMemo } from "react";
import Editor from "@monaco-editor/react";
import type { Monaco, OnMount } from "@monaco-editor/react";
import type { StoredEditorPreferences } from "@/lib/ide/editor-preferences";
import { mergeOptionsWithEditorPreferences } from "@/lib/ide/editor-preferences";
import { FULL_MONACO_EDITOR_OPTIONS } from "@/lib/ide/monaco-full-options";
import { bootstrapIdeMonacoWorkspace } from "@/lib/ide/monaco-workspace-bootstrap";

export type IdeMonacoEditorProps = {
  /** Virtual path / tab id — drives model URI and view-state persistence. */
  path: string;
  language: string;
  value: string;
  theme?: string;
  height?: string | number;
  /** Per-tab cursor + scroll restore when switching files (Monaco default: true). */
  saveViewState?: boolean;
  /** Persisted modifier / column selection from localStorage (see editor-preferences). */
  editorPreferences?: StoredEditorPreferences;
  onChange?: (value: string | undefined) => void;
  onMount?: OnMount;
  /** Optional extra bootstrap (runs after workspace defaults). */
  beforeMountExtra?: (monaco: Monaco) => void;
};

/**
 * Full Monaco standalone editor: native VS Code–class keybindings, multi-cursor, find/replace,
 * suggestions, minimap, folding, bracket coloring, sticky scroll. State is controlled via `value` / `onChange`.
 */
export function IdeMonacoEditor({
  path,
  language,
  value,
  theme = "vs-dark",
  height = "100%",
  saveViewState = true,
  editorPreferences,
  onChange,
  onMount,
  beforeMountExtra,
}: IdeMonacoEditorProps) {
  const mergedOptions = useMemo(
    () => mergeOptionsWithEditorPreferences(FULL_MONACO_EDITOR_OPTIONS, editorPreferences ?? {}),
    [editorPreferences],
  );

  const beforeMount = (monaco: Monaco) => {
    bootstrapIdeMonacoWorkspace(monaco);
    beforeMountExtra?.(monaco);
  };

  const handleMount: OnMount = (ed, monaco) => {
    ed.updateOptions({
      readOnly: false,
      domReadOnly: false,
      wordWrap: "off",
    });
    onMount?.(ed, monaco);
  };

  return (
    <Editor
      theme={theme}
      path={path}
      language={language}
      value={value}
      height={height}
      width="100%"
      saveViewState={saveViewState}
      options={mergedOptions}
      beforeMount={beforeMount}
      onMount={handleMount}
      onChange={onChange}
    />
  );
}
