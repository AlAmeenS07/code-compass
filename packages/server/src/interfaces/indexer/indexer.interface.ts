import type { JobType } from "@codecompass/shared";
import type { IRepoDoc } from "../models/repo.interface.js";

export interface IIndexer {
  run(repo: IRepoDoc, jobId: string, type: JobType): Promise<void>;
  remove(repo: IRepoDoc): Promise<void>;
}
