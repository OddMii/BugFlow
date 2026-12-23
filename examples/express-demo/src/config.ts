import "dotenv/config";

// The only place that reads process.env.
export const config = {
  port: Number(process.env.PORT ?? 5001),
  environment: process.env.NODE_ENV ?? "development",
  bugflowUrl: process.env.BUGFLOW_URL ?? "http://localhost:5000",
  bugflowApiKey: process.env.BUGFLOW_API_KEY ?? "",
  serviceName: "express-demo",
  appVersion: "1.0.0",
};
