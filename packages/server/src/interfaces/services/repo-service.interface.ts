import type {
  AddRepoRequest,
  AddRepoResponse,
  FileResponse,
  RepoResponse,
} from "@codecompass/shared";

export interface IRepoService {
  add(request: AddRepoRequest): Promise<AddRepoResponse>;
  list(): Promise<RepoResponse[]>;
  remove(repoId: string): Promise<void>;
  sync(repoId: string): Promise<AddRepoResponse>;
  getFile(repoId: string, path: string): Promise<FileResponse>;
}
