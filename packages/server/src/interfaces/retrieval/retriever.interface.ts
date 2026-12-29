import type { ChunkKind } from "../models/chunk.interface.js";
import type { ScoredChunk } from "./vector-store.interface.js";

export interface IRetrieverFilter {
  repoId: string;
  kind?: ChunkKind;
  module?: string;
  pathGlob?: string;
}

export interface IRetriever {
  retrieve(
    query: string,
    k: number,
    filter: IRetrieverFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]>;
}
