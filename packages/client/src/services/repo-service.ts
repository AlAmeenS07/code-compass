import {
  type AddRepoRequest,
  type AddRepoResponse,
  addRepoResponseSchema,
  type FileResponse,
  fileResponseSchema,
  type JobResponse,
  jobResponseSchema,
  type RepoResponse,
  repoResponseSchema,
} from "@codecompass/shared";
import { api } from "./api";

export async function listRepos(): Promise<RepoResponse[]> {
  const { data } = await api.get("/repos");
  return repoResponseSchema.array().parse(data);
}

export async function addRepo(request: AddRepoRequest): Promise<AddRepoResponse> {
  const { data } = await api.post("/repos", request);
  return addRepoResponseSchema.parse(data);
}

export async function syncRepo(repoId: string): Promise<AddRepoResponse> {
  const { data } = await api.post(`/repos/${repoId}/sync`);
  return addRepoResponseSchema.parse(data);
}

export async function deleteRepo(repoId: string): Promise<void> {
  await api.delete(`/repos/${repoId}`);
}

export async function getFile(repoId: string, path: string): Promise<FileResponse> {
  const { data } = await api.get(`/repos/${repoId}/files`, { params: { path } });
  return fileResponseSchema.parse(data);
}

export async function getJob(jobId: string): Promise<JobResponse> {
  const { data } = await api.get(`/jobs/${jobId}`);
  return jobResponseSchema.parse(data);
}
