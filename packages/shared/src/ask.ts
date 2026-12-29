import { z } from "zod";

export const askRequestSchema = z.strictObject({
  repoId: z.uuid(),
  question: z.string().trim().min(1).max(2000),
});
export type AskRequest = z.infer<typeof askRequestSchema>;

export const askResponseSchema = z.object({
  answer: z.string(),
  citations: z.array(z.object({ file: z.string(), startLine: z.number(), endLine: z.number() })),
  trace: z.array(
    z.object({
      tool: z.string(),
      input: z.unknown(),
      summary: z.string(),
      durationMs: z.number(),
    }),
  ),
});
export type AskResponse = z.infer<typeof askResponseSchema>;
