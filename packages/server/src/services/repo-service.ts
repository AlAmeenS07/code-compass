import { basename, isAbsolute, resolve } from "node:path";
import type { AddRepoRequest, AddRepoResponse, JobType, RepoSource } from "@codecompass/shared";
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
    try {
      if (!existing) await repos.insertOne(repo);
      const jobId = await this.startJob(repo, "index");
      return { repoId: repo._id, jobId };
    } catch (error) {
      throw this.isDuplicate(error) ? this.alreadyAdded() : error;
    }
  }

  async sync(repoId: string): Promise<AddRepoResponse> {
    const repo = await repos.findOne({ _id: repoId });
    if (!repo)
      throw new AppError(HttpStatus.NotFound, "REPO_NOT_FOUND", "No repository with this ID");
    if (repo.status === "pending" || repo.status === "indexing") throw this.busy();
    if (!repo.lastIndexedSha)
      throw new AppError(
        HttpStatus.Conflict,
        "REPO_NOT_INDEXED",
        "This repository was never indexed. Please add it again",
      );

    // Vectors from two different models cannot be compared, so a new model needs a full index.
    const sameModel = repo.embedding.model === this.embedding.model;
    try {
      const jobId = await this.startJob(repo, sameModel ? "sync" : "index");
      return { repoId, jobId };
    } catch (error) {
      throw this.isDuplicate(error) ? this.busy() : error;
    }
  }

  private async startJob(repo: IRepoDoc, type: JobType): Promise<string> {
    const jobId = await this.jobService.create(repo._id, type);
    const { embedding } = this;
    await repos.updateOne({ _id: repo._id }, { $set: { status: "pending", embedding } });
    this.oneAtATime(() => this.indexer.run(repo, jobId, type)).catch((error: unknown) =>
      console.error(`Job ${jobId} stopped unexpectedly:`, error),
    );
    return jobId;
  }

  private isDuplicate(error: unknown): boolean {
    return error instanceof MongoServerError && error.code === DUPLICATE_KEY;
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

  private busy(): AppError {
    return new AppError(
      HttpStatus.Conflict,
      "REPO_BUSY",
      "This repository is already being indexed",
    );
  }

  private alreadyAdded(): AppError {
    return new AppError(HttpStatus.Conflict, "REPO_EXISTS", "This repository was already added");
  }
}
