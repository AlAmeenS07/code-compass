import type { IRepoDoc } from "../models/repo.js";

export interface IIndexer {
  run(repo: IRepoDoc, jobId: string): Promise<void>;
}
