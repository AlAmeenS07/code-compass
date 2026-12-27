import type { ChunkDoc } from "../models/chunk.js";
import type { SymbolDoc } from "../models/symbol.js";

export type SymbolDraft = Omit<SymbolDoc, "_id" | "repoId" | "file" | "chunkId">;

export interface ChunkDraft
  extends Pick<
    ChunkDoc,
    "symbol" | "kind" | "parent" | "part" | "startLine" | "endLine" | "content" | "imports"
  > {
  symbols: SymbolDraft[];
}

export interface Chunker {
  chunk(path: string, text: string): Promise<ChunkDraft[]>;
}
