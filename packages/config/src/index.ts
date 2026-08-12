import { z } from "zod";

export const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_TTL: z.string().default("900s"),
  JWT_REFRESH_TTL: z.string().default("7d")
});

export type EnvConfig = z.infer<typeof envSchema>;
