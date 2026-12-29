import type { IChunkDoc } from "../models/chunk.js";
import type { ISymbolDoc } from "../models/symbol.js";

export type SymbolDraft = Omit<ISymbolDoc, "_id" | "repoId" | "file" | "chunkId">;

export interface IChunkDraft
  extends Pick<
    IChunkDoc,
    "symbol" | "kind" | "parent" | "part" | "startLine" | "endLine" | "content" | "imports"
  > {
  symbols: SymbolDraft[];
}

export interface IChunker {
  chunk(path: string, text: string): Promise<IChunkDraft[]>;
}

export type EnrichedChunk = IChunkDraft & Pick<IChunkDoc, "header" | "searchText" | "contentHash">;

export interface IChunkEnricher {
  enrich(file: string, chunk: IChunkDraft): EnrichedChunk;
}
