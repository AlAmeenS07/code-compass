import type { Document } from "mongodb";
import { VECTOR_INDEX } from "../db/indexes.js";
import type { IEmbedder } from "../interfaces/indexer/embedder.interface.js";
import type { IChunkDoc } from "../interfaces/models/chunk.interface.js";
import type {
  Chunk,
  IChunkFilter,
  IVectorStore,
  ScoredChunk,
} from "../interfaces/retrieval/vector-store.interface.js";
import { chunks as collection } from "../models/chunk.js";

const CANDIDATES_PER_RESULT = 20;

export class MongoVectorStore implements IVectorStore {
  constructor(private readonly embedder: IEmbedder) {}

  async addChunks(chunks: Chunk[], signal?: AbortSignal): Promise<void> {
    if (chunks.length === 0) return;
    const texts = chunks.map((chunk) => `${chunk.header}\n${chunk.content}`);
    const vectors = await this.embedder.embedDocuments(texts);
    signal?.throwIfAborted();
    const docs = chunks.map((chunk, i) => this.toDoc(chunk, vectors[i]));
    await collection.insertMany(docs);
  }

  async search(
    query: string,
    k: number,
    filter: IChunkFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]> {
    const queryVector = await this.embedder.embedQuery(query);
    const vectorSearch = {
      index: VECTOR_INDEX,
      path: "embedding",
      queryVector,
      numCandidates: k * CANDIDATES_PER_RESULT,
      limit: k,
      filter: this.toMongoFilter(filter),
    };
    const results = await collection
      .aggregate<ScoredChunk>(
        [
          { $vectorSearch: vectorSearch },
          { $set: { score: { $meta: "vectorSearchScore" } } },
          { $unset: "embedding" },
        ],
        { signal },
      )
      .toArray();
    return results;
  }

  async deleteByRepo(repoId: string): Promise<void> {
    await collection.deleteMany({ repoId });
  }

  async deleteByFile(repoId: string, file: string): Promise<void> {
    await collection.deleteMany({ repoId, file });
  }

  private toMongoFilter({ repoId, kind, module, files }: IChunkFilter): Document {
    return {
      repoId,
      ...(kind && { kind }),
      ...(module && { module }),
      ...(files && { file: { $in: files } }),
    };
  }

  private toDoc(chunk: Chunk, embedding: number[] | undefined): IChunkDoc {
    if (!embedding) throw new Error(`No vector for ${chunk.file}:L${chunk.startLine}`);
    return { ...chunk, embedding };
  }
}
