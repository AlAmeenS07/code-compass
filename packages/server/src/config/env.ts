import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.url({ protocol: /^mongodb(\+srv)?$/ }),
});

export type Env = z.infer<typeof envSchema>;

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment variables:\n" + z.prettifyError(result.error));
  process.exit(1);
}

export const env: Env = result.data;
