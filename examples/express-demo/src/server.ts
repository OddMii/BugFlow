import express from "express";
import { config } from "./config.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import demoRouter from "./routes/demo.js";
import { reportError } from "./services/bugflowReporter.js";

const app = express();

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: config.serviceName });
});
app.use("/api/demo", demoRouter);
app.use(notFound);
app.use(errorHandler);

// Errors outside a request: report first, then stop, as the process is not safe any more.
process.on("uncaughtException", async (error) => {
  await reportError(error);
  process.exit(1);
});
process.on("unhandledRejection", async (reason) => {
  await reportError(reason);
  process.exit(1);
});

app.listen(config.port, () => {
  console.log(`${config.serviceName} on http://localhost:${config.port} (reports to ${config.bugflowUrl})`);
});
