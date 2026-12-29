import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    CLIENT_ORIGIN: z.url({ protocol: /^https?$/ }).default("http://localhost:5173"),
    MONGODB_URI: z.url({ protocol: /^mongodb(\+srv)?$/ }),
    DATA_DIR: z.string().min(1).default("../../data"),
    OLLAMA_URL: z.url({ protocol: /^https?$/ }).default("http://localhost:11434"),
    EMBEDDING_MODEL: z.string().min(1).default("nomic-embed-text"),
    EMBEDDING_DIMS: z.coerce.number().int().positive().default(768),
    CHAT_PROVIDER: z.enum(["gemini", "ollama"]).default("gemini"),
    CHAT_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
    GEMINI_API_KEY: z.string().optional(),
    RERANK: z.stringbool().default(false),
    AGENT_TIMEOUT_MS: z.coerce.number().int().positive().default(60_000),
  })
  .refine((env) => env.CHAT_PROVIDER !== "gemini" || env.GEMINI_API_KEY, {
    path: ["GEMINI_API_KEY"],
    error: "Required when CHAT_PROVIDER is gemini",
  });

export type Env = z.infer<typeof envSchema>;

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

export const env: Env = result.data;
