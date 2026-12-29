import type { IRetriever } from "../interfaces/retrieval/retriever.interface.js";
import type { ITextSearch } from "../interfaces/retrieval/text-search.interface.js";
import type {
  IChunkFilter,
  IVectorStore,
  ScoredChunk,
} from "../interfaces/retrieval/vector-store.interface.js";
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
    filter: IChunkFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]> {
    const [byMeaning, byWords] = await Promise.all([
      this.vectorStore.search(query, RESULTS_PER_SEARCH, filter, signal),
      this.textSearch.search(query, RESULTS_PER_SEARCH, filter, signal),
    ]);
    const merged = mergeByRank([byMeaning, byWords]);
    return merged.slice(0, k);
  }
}
