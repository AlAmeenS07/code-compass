import { TEXT_INDEX } from "../db/indexes.js";
import type { ITextSearch } from "../interfaces/retrieval/text-search.interface.js";
import type { IChunkFilter, ScoredChunk } from "../interfaces/retrieval/vector-store.interface.js";
import { chunks as collection } from "../models/chunk.js";

export class MongoTextSearch implements ITextSearch {
  async search(
    query: string,
    k: number,
    filter: IChunkFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]> {
    const textSearch = {
      index: TEXT_INDEX,
      compound: {
        must: [{ text: { query, path: "searchText" } }],
        filter: [{ equals: { path: "repoId", value: filter.repoId } }],
      },
    };
    const results = await collection
      .aggregate<ScoredChunk>(
        [
          { $search: textSearch },
          { $limit: k },
          { $set: { score: { $meta: "searchScore" } } },
          { $unset: "embedding" },
        ],
        { signal },
      )
      .toArray();
    return results;
  }
}
