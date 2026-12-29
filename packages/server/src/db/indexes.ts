import { env } from "../config/env.js";
import { chunks } from "../models/chunk.js";
import { files } from "../models/file.js";
import { jobs } from "../models/job.js";
import { references } from "../models/reference.js";
import { repos } from "../models/repo.js";
import { symbols } from "../models/symbol.js";

export const VECTOR_INDEX = "chunks_vector";
export const TEXT_INDEX = "chunks_text";

const searchIndexes = [
  {
    name: VECTOR_INDEX,
    type: "vectorSearch",
    definition: {
      fields: [
        {
          type: "vector",
          path: "embedding",
          numDimensions: env.EMBEDDING_DIMS,
          similarity: "cosine",
        },
        { type: "filter", path: "repoId" },
        { type: "filter", path: "kind" },
        { type: "filter", path: "module" },
        { type: "filter", path: "pathPrefixes" },
      ],
    },
  },
  {
    name: TEXT_INDEX,
    type: "search",
    definition: {
      mappings: {
        dynamic: false,
        fields: {
          searchText: { type: "string" },
          repoId: { type: "token" },
          kind: { type: "token" },
          module: { type: "token" },
          pathPrefixes: { type: "token" },
        },
      },
    },
  },
];

export async function ensureIndexes(): Promise<void> {
  await repos.createIndex({ sourceKey: 1 }, { unique: true });
  await jobs.createIndex({ repoId: 1, createdAt: -1 });
  await jobs.createIndex(
    { repoId: 1 },
    { unique: true, partialFilterExpression: { status: { $in: ["queued", "running"] } } },
  );
  await chunks.createIndex({ repoId: 1, file: 1 });
  await symbols.createIndex({ repoId: 1, name: 1 });
  await symbols.createIndex({ repoId: 1, qualifiedName: 1 });
  await symbols.createIndex({ repoId: 1, file: 1 });
  await files.createIndex({ repoId: 1, path: 1 }, { unique: true });
  await references.createIndex({ repoId: 1, name: 1 });
  await references.createIndex({ repoId: 1, file: 1 });
  await ensureSearchIndexes();
}

async function ensureSearchIndexes(): Promise<void> {
  const existing = await chunks.listSearchIndexes().toArray();
  const missing = searchIndexes.filter(({ name }) => !existing.some((e) => e.name === name));
  if (missing.length > 0) await chunks.createSearchIndexes(missing);
}
