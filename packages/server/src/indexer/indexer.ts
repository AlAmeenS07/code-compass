import type { RepoDoc } from "../models/repo.js";

export interface Indexer {
  run(repo: RepoDoc, jobId: string): Promise<void>;
}
