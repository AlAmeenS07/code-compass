import { chunks } from "../models/chunk.js";
import { files } from "../models/file.js";
import { jobs } from "../models/job.js";
import { references } from "../models/reference.js";
import { repos } from "../models/repo.js";
import { symbols } from "../models/symbol.js";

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
}
