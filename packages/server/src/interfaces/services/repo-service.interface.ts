import type { AddRepoRequest, AddRepoResponse, RepoResponse } from "@codecompass/shared";

export interface IRepoService {
  add(request: AddRepoRequest): Promise<AddRepoResponse>;
  list(): Promise<RepoResponse[]>;
  remove(repoId: string): Promise<void>;
  sync(repoId: string): Promise<AddRepoResponse>;
}
