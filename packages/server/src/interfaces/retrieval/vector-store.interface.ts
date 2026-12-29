import type { IChunkDoc } from "../models/chunk.interface.js";

export type Chunk = Omit<IChunkDoc, "embedding">;

export type ScoredChunk = Chunk & { score: number };

export interface IChunkFilter {
  repoId: string;
}

export interface IVectorStore {
  addChunks(chunks: Chunk[], signal?: AbortSignal): Promise<void>;
  search(
    query: string,
    k: number,
    filter: IChunkFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]>;
  deleteByRepo(repoId: string): Promise<void>;
  deleteByFile(repoId: string, file: string): Promise<void>;
}
