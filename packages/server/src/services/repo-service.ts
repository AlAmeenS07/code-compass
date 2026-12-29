import { basename, isAbsolute, resolve } from "node:path";
import type { AddRepoRequest, AddRepoResponse, RepoSource } from "@codecompass/shared";
import { MongoServerError } from "mongodb";
import pLimit from "p-limit";
import { env } from "../config/env.js";
import type { IIndexer } from "../interfaces/indexer/indexer.interface.js";
import type { IRepoDoc } from "../interfaces/models/repo.interface.js";
import type { IJobService } from "../interfaces/services/job-service.interface.js";
import type { IRepoService } from "../interfaces/services/repo-service.interface.js";
import { repos } from "../models/repo.js";
import { AppError } from "../utils/app-error.js";
import { HttpStatus } from "../utils/http-status.js";

const DUPLICATE_KEY = 11000;

export class RepoService implements IRepoService {
  private readonly oneAtATime = pLimit(1);

  constructor(
    private readonly jobService: IJobService,
    private readonly indexer: IIndexer,
    private readonly embedding: IRepoDoc["embedding"],
  ) {}

  async add(request: AddRepoRequest): Promise<AddRepoResponse> {
    const source = this.toSource(request);
    const sourceKey = this.keyOf(source);
    const existing = await repos.findOne({ sourceKey });
    if (existing && existing.status !== "failed") throw this.alreadyAdded();

    const repo = existing ?? this.createRepo(source, sourceKey);
    const jobId = await this.save(repo, existing === null);
    this.startIndexing(repo, jobId);
    return { repoId: repo._id, jobId };
  }

  private async save(repo: IRepoDoc, isNew: boolean): Promise<string> {
    try {
      if (isNew) await repos.insertOne(repo);
      const jobId = await this.jobService.create(repo._id);
      const { embedding } = this;
      await repos.updateOne({ _id: repo._id }, { $set: { status: "pending", embedding } });
      return jobId;
    } catch (error) {
      if (error instanceof MongoServerError && error.code === DUPLICATE_KEY)
        throw this.alreadyAdded();
      throw error;
    }
  }

  private startIndexing(repo: IRepoDoc, jobId: string): void {
    this.oneAtATime(() => this.indexer.run(repo, jobId)).catch((error: unknown) =>
      console.error(`Job ${jobId} stopped unexpectedly:`, error),
    );
  }

  private toSource({ url, path = "" }: AddRepoRequest): RepoSource {
    if (url) return { type: "url", url };
    if (!isAbsolute(path))
      throw new AppError(HttpStatus.BadRequest, "INVALID_REQUEST", "path must be a full path");
    return { type: "path", path: resolve(path) };
  }

  private keyOf(source: RepoSource): string {
    if (source.type === "path") return source.path;
    const { host, pathname } = new URL(source.url);
    return host + pathname.replace(/\/+$/, "").replace(/\.git$/, "");
  }

  private createRepo(source: RepoSource, sourceKey: string): IRepoDoc {
    const _id = crypto.randomUUID();
    const now = new Date();
    return {
      _id,
      name: basename(sourceKey),
      source,
      sourceKey,
      localPath: resolve(env.DATA_DIR, "repos", _id),
      branch: null,
      status: "pending",
      lastIndexedSha: null,
      embedding: this.embedding,
      stats: { files: 0, chunks: 0, symbols: 0 },
      lastError: null,
      createdAt: now,
      updatedAt: now,
      lastIndexedAt: null,
    };
  }

  private alreadyAdded(): AppError {
    return new AppError(HttpStatus.Conflict, "REPO_EXISTS", "This repository was already added");
  }
}
