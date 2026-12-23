import "dotenv/config";
import { z } from "zod";

// Empty or unset counts as "not set", so defaults apply.
const emptyAsUnset = (value: unknown) => (value === "" ? undefined : value);

const envSchema = z.object({
  PORT: z.preprocess(emptyAsUnset, z.coerce.number().int().min(1).max(65535).default(5001)),
  NODE_ENV: z.preprocess(emptyAsUnset, z.string().default("development")),
  BUGFLOW_URL: z.url({ protocol: /^https?$/ }),
  // The placeholder from .env.example is not a real key.
  BUGFLOW_API_KEY: z.string().min(1).refine((value) => value !== "YOUR_API_KEY", "set your real API key"),
});

// Fail at startup, so a missing setting is not found only when the first error happens.
export const parseEnv = (source: NodeJS.ProcessEnv) => {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}\nSee .env.example`);
  }
  return result.data;
};

// The only place that reads process.env.
const env = parseEnv(process.env);

export const config = {
  port: env.PORT,
  environment: env.NODE_ENV,
  bugflowUrl: env.BUGFLOW_URL,
  bugflowApiKey: env.BUGFLOW_API_KEY,
  serviceName: "express-demo",
};
