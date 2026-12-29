import { z } from "zod";

export const askRequestSchema = z.strictObject({
  repoId: z.uuid(),
  question: z.string().trim().min(1).max(2000),
  stream: z.boolean().default(false),
});
export type AskRequest = z.infer<typeof askRequestSchema>;

const toolTraceSchema = z.object({
  tool: z.string(),
  input: z.unknown(),
  summary: z.string(),
  durationMs: z.number(),
});

export const askResponseSchema = z.object({
  answer: z.string(),
  citations: z.array(z.object({ file: z.string(), startLine: z.number(), endLine: z.number() })),
  trace: z.array(toolTraceSchema),
});
export type AskResponse = z.infer<typeof askResponseSchema>;

export type AskProgressEvent =
  | { type: "tool"; data: z.infer<typeof toolTraceSchema> }
  | { type: "token"; data: { text: string } };

export type AskEvent =
  | AskProgressEvent
  | { type: "done"; data: AskResponse }
  | { type: "error"; data: { code: string; message: string } };
