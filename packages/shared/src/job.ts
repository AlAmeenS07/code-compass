import { z } from "zod";

export const jobTypeSchema = z.enum(["index", "sync"]);
export type JobType = z.infer<typeof jobTypeSchema>;

export const jobStatusSchema = z.enum(["queued", "running", "succeeded", "failed"]);
export type JobStatus = z.infer<typeof jobStatusSchema>;

export const jobPhaseSchema = z.enum(["cloning", "parsing", "embedding", "saving", "done"]);
export type JobPhase = z.infer<typeof jobPhaseSchema>;
