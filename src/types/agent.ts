export type Agent = {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  type: "development" | "design" | "business" | "research";
  status: "stable" | "beta";
};
