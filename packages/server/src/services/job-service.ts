import type { JobResponse, JobType } from "@codecompass/shared";
import type { IJobDoc } from "../interfaces/models/job.interface.js";
import type { IJobService } from "../interfaces/services/job-service.interface.js";
import { jobs } from "../models/job.js";
import { repos } from "../models/repo.js";
import { AppError } from "../utils/app-error.js";
import { HttpStatus } from "../utils/http-status.js";

const INTERRUPTED = "The server stopped before this job finished. Please try again.";

export class JobService implements IJobService {
  async create(repoId: string, type: JobType): Promise<string> {
    const job: IJobDoc = {
      _id: crypto.randomUUID(),
      repoId,
      type,
      status: "queued",
      phase: null,
      progress: { totalFiles: 0, processedFiles: 0, totalChunks: 0, embeddedChunks: 0 },
      result: null,
      fileErrors: [],
      error: null,
      createdAt: new Date(),
      startedAt: null,
      finishedAt: null,
    };
    await jobs.insertOne(job);
    return job._id;
  }

  async getById(id: string): Promise<JobResponse> {
    const job = await jobs.findOne({ _id: id });
    if (!job) throw new AppError(HttpStatus.NotFound, "JOB_NOT_FOUND", "No job with this ID");

    const { _id, createdAt, startedAt, finishedAt, ...rest } = job;
    return {
      id: _id,
      ...rest,
      createdAt: createdAt.toISOString(),
      startedAt: startedAt?.toISOString() ?? null,
      finishedAt: finishedAt?.toISOString() ?? null,
    };
  }

  async failUnfinished(): Promise<void> {
    const now = new Date();
    await repos.updateMany(
      { status: { $in: ["pending", "indexing"] } },
      { $set: { status: "failed", lastError: INTERRUPTED, updatedAt: now } },
    );
    await jobs.updateMany(
      { status: { $in: ["queued", "running"] } },
      { $set: { status: "failed", error: INTERRUPTED, finishedAt: now } },
    );
  }
}
