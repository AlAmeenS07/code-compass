import type { IChunkFilter, ScoredChunk } from "./vector-store.interface.js";

export interface IRetriever {
  retrieve(
    query: string,
    k: number,
    filter: IChunkFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]>;
}
