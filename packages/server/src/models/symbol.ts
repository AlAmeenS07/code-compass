import { db } from "../db/mongo.js";

export type SymbolKind = "function" | "class" | "method" | "interface" | "type" | "enum" | "const";

export interface ISymbolDoc {
  _id: string;
  repoId: string;
  name: string;
  qualifiedName: string;
  kind: SymbolKind;
  file: string;
  startLine: number;
  endLine: number;
  parent: string | null;
  exported: boolean;
  signature: string;
  chunkId: string;
}

export const symbols = db.collection<ISymbolDoc>("symbols");
