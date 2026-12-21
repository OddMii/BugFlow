import { existsSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

// MONGODB_URI gives an empty string for now, which means "not set".
const emptyAsUnset = (value: unknown) => (value === "" ? undefined : value);

const envSchema = z.object({
  PORT: z.preprocess(emptyAsUnset, z.coerce.number().int().min(1).max(65535).default(5000)),
  // Optional until the server connects to a database.
  MONGODB_URI: z.preprocess(
    emptyAsUnset,
    z.string().regex(/^mongodb(\+srv)?:\/\//, "must start with mongodb:// or mongodb+srv://").optional(),
  ),
  // One origin or a comma-separated list: the only browser origins CORS allows.
  CLIENT_URL: z.preprocess(
    emptyAsUnset,
    z
      .string()
      .transform((value) => value.split(",").map((item) => item.trim()).filter(Boolean))
      .pipe(
        z
          .array(
            // Reduced to the origin, because CORS fails on a trailing slash or a path.
            z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin),
          )
          .min(1),
      )
      .default(["http://localhost:3000"]),
  ),
  NODE_ENV: z.preprocess(emptyAsUnset, z.enum(["development", "production", "test"]).default("development")),
});

export const parseEnv = (source: NodeJS.ProcessEnv) => {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
};

const envFile = path.resolve(__dirname, "../../.env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const env = parseEnv(process.env);
