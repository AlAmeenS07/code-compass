import { VECTOR_INDEX } from "../db/indexes.js";
import type { Embedder } from "../indexer/embedder.js";
import { type ChunkDoc, chunks as collection } from "../models/chunk.js";
import type { Chunk, ChunkFilter, ScoredChunk, VectorStore } from "./vector-store.js";

const CANDIDATES_PER_RESULT = 20;

export class MongoVectorStore implements VectorStore {
  constructor(private readonly embedder: Embedder) {}

  async addChunks(chunks: Chunk[], signal?: AbortSignal): Promise<void> {
    if (chunks.length === 0) return;
    const texts = chunks.map((chunk) => `${chunk.header}\n${chunk.content}`);
    const vectors = await this.embedder.embedDocuments(texts);
    signal?.throwIfAborted();
    await collection.insertMany(chunks.map((chunk, i) => this.toDoc(chunk, vectors[i])));
  }

  async search(
    query: string,
    k: number,
    filter: ChunkFilter,
    signal?: AbortSignal,
  ): Promise<ScoredChunk[]> {
    const queryVector = await this.embedder.embedQuery(query);
    const vectorSearch = {
      index: VECTOR_INDEX,
      path: "embedding",
      queryVector,
      numCandidates: k * CANDIDATES_PER_RESULT,
      limit: k,
      filter: { repoId: filter.repoId },
    };
    return collection
      .aggregate<ScoredChunk>(
        [
          { $vectorSearch: vectorSearch },
          { $set: { score: { $meta: "vectorSearchScore" } } },
          { $unset: "embedding" },
        ],
        { signal },
      )
      .toArray();
  }

  async deleteByRepo(repoId: string): Promise<void> {
    await collection.deleteMany({ repoId });
  }

  async deleteByFile(repoId: string, file: string): Promise<void> {
    await collection.deleteMany({ repoId, file });
  }

  private toDoc(chunk: Chunk, embedding: number[] | undefined): ChunkDoc {
    if (!embedding) throw new Error(`No vector for ${chunk.file}:L${chunk.startLine}`);
    return { ...chunk, embedding };
  }
}
