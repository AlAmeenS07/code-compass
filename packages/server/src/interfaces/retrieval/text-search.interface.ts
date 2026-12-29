import type { IChunkFilter, ScoredChunk } from "./vector-store.interface.js";

export interface ITextSearch {
  search(
    query: string,
    k: number,
    filter: IChunkFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]>;
}
