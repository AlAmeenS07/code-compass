import { db } from "../db/mongo.js";

export interface IFileDoc {
  _id: string;
  repoId: string;
  path: string;
  language: "ts" | "tsx" | "js" | "jsx" | "md" | "json";
  module: string;
  blobSha: string;
  content: string;
  lineCount: number;
  commitSha: string;
  status: "indexed" | "skipped" | "error";
  skipReason: string | null;
}

export const files = db.collection<IFileDoc>("files");
