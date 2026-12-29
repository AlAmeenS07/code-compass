import type { RepoSource, RepoStatus } from "@codecompass/shared";

export interface IRepoDoc {
  _id: string;
  name: string;
  source: RepoSource;
  sourceKey: string;
  localPath: string;
  branch: string | null;
  status: RepoStatus;
  lastIndexedSha: string | null;
  embedding: { provider: string; model: string; dims: number };
  stats: { files: number; chunks: number; symbols: number };
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
  lastIndexedAt: Date | null;
}
