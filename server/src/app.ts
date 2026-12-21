import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { healthRouter } from "./modules/health";
import { projectsRouter } from "./modules/projects";
import { createCorsOptions } from "./shared/http/corsOptions";
import { errorHandler, notFoundHandler } from "./shared/http/errorHandler";

// No listen() here, so the app can be imported without opening a port.
const app = express();
app.use(cors(createCorsOptions(env.CLIENT_URL)));
app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api/projects", projectsRouter);

// These two must stay last.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
