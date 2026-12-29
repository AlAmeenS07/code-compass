import type { JobPhase, JobStatus, JobType } from "@codecompass/shared";
import { db } from "../db/mongo.js";

export interface IJobDoc {
  _id: string;
  repoId: string;
  type: JobType;
  status: JobStatus;
  phase: JobPhase | null;
  progress: {
    totalFiles: number;
    processedFiles: number;
    totalChunks: number;
    embeddedChunks: number;
  };
  result: { added: number; updated: number; deleted: number; skipped: number } | null;
  fileErrors: { file: string; message: string }[];
  error: string | null;
  createdAt: Date;
  startedAt: Date | null;
  finishedAt: Date | null;
}

export const jobs = db.collection<IJobDoc>("jobs");
