import type { Document } from "mongodb";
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
        filter: this.toSearchFilter(filter),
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

  private toSearchFilter({ repoId, kind, module, files }: IChunkFilter): Document[] {
    return [
      { equals: { path: "repoId", value: repoId } },
      ...(kind ? [{ equals: { path: "kind", value: kind } }] : []),
      ...(module ? [{ equals: { path: "module", value: module } }] : []),
      ...(files ? [{ in: { path: "file", value: files } }] : []),
    ];
  }
}
