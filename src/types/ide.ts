export type IdeNode = {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: IdeNode[];
};

export type IdeTreeResponse = {
  ok: boolean;
  data: IdeNode[];
  rootPath: string;
};

export type IdeFileResponse = {
  ok: boolean;
  data: {
    path: string;
    content: string;
  };
};
