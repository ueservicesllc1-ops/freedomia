import type { IdeNode } from "@/types/ide";

/** Deterministic mock tree for File → Open Folder (simulated project). */
export const IDE_DEMO_TREE: IdeNode[] = [
  {
    name: "demo-workspace",
    path: "demo-workspace",
    type: "directory",
    children: [
      {
        name: "src",
        path: "demo-workspace/src",
        type: "directory",
        children: [
          {
            name: "main.ts",
            path: "demo-workspace/src/main.ts",
            type: "file",
          },
          {
            name: "utils.ts",
            path: "demo-workspace/src/utils.ts",
            type: "file",
          },
        ],
      },
      {
        name: "README.md",
        path: "demo-workspace/README.md",
        type: "file",
      },
    ],
  },
];
