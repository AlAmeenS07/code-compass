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

export const askEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("tool"), data: toolTraceSchema }),
  z.object({ type: z.literal("token"), data: z.object({ text: z.string() }) }),
  z.object({ type: z.literal("done"), data: askResponseSchema }),
  z.object({
    type: z.literal("error"),
    data: z.object({ code: z.string(), message: z.string() }),
  }),
]);
export type AskEvent = z.infer<typeof askEventSchema>;
export type AskProgressEvent = Extract<AskEvent, { type: "tool" | "token" }>;
