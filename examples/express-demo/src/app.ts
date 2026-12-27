import express from "express";
import { config } from "./config.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import demoRouter from "./routes/demo.js";

// Does not listen, so a test can start it on any port.
export const app = express();

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: config.serviceName });
});
app.use("/api/demo", demoRouter);
app.use(notFound);
app.use(errorHandler);
