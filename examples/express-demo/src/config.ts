import "dotenv/config";

const required = ["BUGFLOW_URL", "BUGFLOW_API_KEY"] as const;

// Fail at startup, so a missing setting is not found only when the first error happens.
const missing = required.filter((name) => !process.env[name] || process.env[name] === "YOUR_API_KEY");
if (missing.length > 0) {
  throw new Error(`Missing environment variables: ${missing.join(", ")}. See .env.example`);
}

// The only place that reads process.env.
export const config = {
  port: Number(process.env.PORT ?? 5001),
  environment: process.env.NODE_ENV ?? "development",
  bugflowUrl: process.env.BUGFLOW_URL as string,
  bugflowApiKey: process.env.BUGFLOW_API_KEY as string,
  serviceName: "express-demo",
};
