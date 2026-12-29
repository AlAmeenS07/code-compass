import { z } from "zod";

export const jobTypeSchema = z.enum(["index", "sync"]);
export type JobType = z.infer<typeof jobTypeSchema>;

export const jobStatusSchema = z.enum(["queued", "running", "succeeded", "failed"]);
export type JobStatus = z.infer<typeof jobStatusSchema>;

export const jobPhaseSchema = z.enum(["cloning", "parsing", "embedding", "saving", "done"]);
export type JobPhase = z.infer<typeof jobPhaseSchema>;

export const jobResponseSchema = z.object({
  id: z.string(),
  repoId: z.string(),
  type: jobTypeSchema,
  status: jobStatusSchema,
  phase: jobPhaseSchema.nullable(),
  progress: z.object({
    totalFiles: z.number(),
    processedFiles: z.number(),
    totalChunks: z.number(),
    embeddedChunks: z.number(),
  }),
  result: z
    .object({
      added: z.number(),
      updated: z.number(),
      deleted: z.number(),
      skipped: z.number(),
    })
    .nullable(),
  fileErrors: z.array(z.object({ file: z.string(), message: z.string() })),
  error: z.string().nullable(),
  createdAt: z.iso.datetime(),
  startedAt: z.iso.datetime().nullable(),
  finishedAt: z.iso.datetime().nullable(),
});
export type JobResponse = z.infer<typeof jobResponseSchema>;
