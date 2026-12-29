import type { AddRepoRequest, AddRepoResponse } from "@codecompass/shared";

export interface IRepoService {
  add(request: AddRepoRequest): Promise<AddRepoResponse>;
  sync(repoId: string): Promise<AddRepoResponse>;
}
