import { z } from "zod";

export const repoStatusSchema = z.enum(["pending", "indexing", "ready", "failed"]);
export type RepoStatus = z.infer<typeof repoStatusSchema>;

export const repoSourceSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("url"), url: z.string() }),
  z.object({ type: z.literal("path"), path: z.string() }),
]);
export type RepoSource = z.infer<typeof repoSourceSchema>;

const repoUrlSchema = z
  .url({ protocol: /^https$/, error: "Must be a valid https:// URL" })
  .refine((url) => !/^https:\/\/[^/]*@/i.test(url), "Must not contain a username or password");

export const addRepoRequestSchema = z
  .strictObject({ url: repoUrlSchema.optional(), path: z.string().min(1).optional() })
  .refine((body) => (body.url === undefined) !== (body.path === undefined), {
    message: "Send either url or path",
  });
export type AddRepoRequest = z.infer<typeof addRepoRequestSchema>;

export const repoResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  source: repoSourceSchema,
  branch: z.string().nullable(),
  status: repoStatusSchema,
  lastIndexedSha: z.string().nullable(),
  stats: z.object({ files: z.number(), chunks: z.number(), symbols: z.number() }),
  lastError: z.string().nullable(),
  createdAt: z.iso.datetime(),
  lastIndexedAt: z.iso.datetime().nullable(),
});
export type RepoResponse = z.infer<typeof repoResponseSchema>;

export const repoParamsSchema = z.object({ id: z.uuid() });

export const fileQuerySchema = z.object({ path: z.string().min(1) });

export const fileResponseSchema = z.object({
  path: z.string(),
  language: z.enum(["ts", "tsx", "js", "jsx", "md", "json"]),
  content: z.string(),
});
export type FileResponse = z.infer<typeof fileResponseSchema>;

export const addRepoResponseSchema = z.object({ repoId: z.string(), jobId: z.string() });
export type AddRepoResponse = z.infer<typeof addRepoResponseSchema>;
