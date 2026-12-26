import { z } from "zod";

export const repoStatusSchema = z.enum(["pending", "indexing", "ready", "failed"]);
export type RepoStatus = z.infer<typeof repoStatusSchema>;

export const repoSourceSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("url"), url: z.string() }),
  z.object({ type: z.literal("path"), path: z.string() }),
]);
export type RepoSource = z.infer<typeof repoSourceSchema>;
