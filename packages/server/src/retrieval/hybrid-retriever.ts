import picomatch from "picomatch";
import type { IRetriever, IRetrieverFilter } from "../interfaces/retrieval/retriever.interface.js";
import type { ITextSearch } from "../interfaces/retrieval/text-search.interface.js";
import type { IVectorStore, ScoredChunk } from "../interfaces/retrieval/vector-store.interface.js";
import { files as fileCollection } from "../models/file.js";
import { mergeByRank } from "./rrf.js";

const RESULTS_PER_SEARCH = 20;

export class HybridRetriever implements IRetriever {
  constructor(
    private readonly vectorStore: IVectorStore,
    private readonly textSearch: ITextSearch,
  ) {}

  async retrieve(
    query: string,
    k: number,
    { pathGlob, ...filter }: IRetrieverFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]> {
    const files = pathGlob ? await this.filesMatching(filter.repoId, pathGlob) : undefined;
    if (files?.length === 0) return [];
    const chunkFilter = files ? { ...filter, files } : filter;

    const [byMeaning, byWords] = await Promise.all([
      this.vectorStore.search(query, RESULTS_PER_SEARCH, chunkFilter, signal),
      this.textSearch.search(query, RESULTS_PER_SEARCH, chunkFilter, signal),
    ]);
    const merged = mergeByRank([byMeaning, byWords]);
    return merged.slice(0, k);
  }

  private async filesMatching(repoId: string, pathGlob: string): Promise<string[]> {
    const matches = picomatch(pathGlob, { dot: true });
    const paths = await fileCollection.distinct("path", { repoId });
    return paths.filter((path) => matches(path));
  }
}
