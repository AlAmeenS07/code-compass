import type { ChunkDoc } from "../models/chunk.js";

export type Chunk = Omit<ChunkDoc, "embedding">;
export type ScoredChunk = Chunk & { score: number };

export interface ChunkFilter {
  repoId: string;
}

export interface VectorStore {
  addChunks(chunks: Chunk[], signal?: AbortSignal): Promise<void>;
  search(
    query: string,
    k: number,
    filter: ChunkFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]>;
  deleteByRepo(repoId: string): Promise<void>;
  deleteByFile(repoId: string, file: string): Promise<void>;
}
