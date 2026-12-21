import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { healthRouter } from "./modules/health";
import { errorHandler, notFoundHandler } from "./shared/http/errorHandler";

// No listen() here, so the app can be imported without opening a port.
const app = express();
app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json());

// Each module is mounted here, and only here.
app.use("/api/health", healthRouter);

// These two must stay last.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
