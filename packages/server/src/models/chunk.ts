import { db } from "../db/mongo.js";
import type { SymbolKind } from "./symbol.js";

export type ChunkKind = SymbolKind | "module" | "markdown" | "json";

export interface IChunkDoc {
  _id: string;
  repoId: string;
  file: string;
  module: string;
  pathPrefixes: string[];
  symbol: string | null;
  kind: ChunkKind;
  parent: string | null;
  part: { index: number; total: number } | null;
  startLine: number;
  endLine: number;
  commitSha: string;
  imports: string[];
  content: string;
  header: string;
  searchText: string;
  contentHash: string;
  embedding: number[];
}

export const chunks = db.collection<IChunkDoc>("chunks");
