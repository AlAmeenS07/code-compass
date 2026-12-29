import type { JobResponse, JobType } from "@codecompass/shared";

export interface IJobService {
  create(repoId: string, type: JobType): Promise<string>;
  getById(id: string): Promise<JobResponse>;
  failUnfinished(): Promise<void>;
}
