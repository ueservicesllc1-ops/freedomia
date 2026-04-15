/** Monaco built-in command ids used by the Go menu (standalone editor). */
export const MonacoGoCommands = {
  quickOutline: "editor.action.quickOutline",
  gotoLine: "editor.action.gotoLine",
  jumpToBracket: "editor.action.jumpToBracket",
  revealDefinition: "editor.action.revealDefinition",
  revealDeclaration: "editor.action.revealDeclaration",
  goToTypeDefinition: "editor.action.goToTypeDefinition",
  goToImplementation: "editor.action.goToImplementation",
  goToReferences: "editor.action.goToReferences",
  markerNextInFiles: "editor.action.marker.nextInFiles",
  markerPrevInFiles: "editor.action.marker.prevInFiles",
  cursorUndo: "cursorUndo",
} as const;
