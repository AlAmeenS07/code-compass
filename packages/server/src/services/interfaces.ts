import type { AddRepoRequest, AddRepoResponse, JobResponse } from "@codecompass/shared";

export interface IJobService {
  create(repoId: string): Promise<string>;
  getById(id: string): Promise<JobResponse>;
  failUnfinished(): Promise<void>;
}

export interface IRepoService {
  add(request: AddRepoRequest): Promise<AddRepoResponse>;
}
