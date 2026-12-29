import type { IRepoDoc } from "../models/repo.interface.js";

export interface IIndexer {
  run(repo: IRepoDoc, jobId: string): Promise<void>;
}
