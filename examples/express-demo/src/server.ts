import { app } from "./app.js";
import { config } from "./config.js";
import { reportError } from "./services/bugflowReporter.js";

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
