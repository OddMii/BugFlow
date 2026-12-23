import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { apiKeysRouter, deleteApiKeysOfProject } from "./modules/apiKeys";
import { clearEventEnvironments, deleteEventsOfProject, eventsRouter, projectEventsRouter } from "./modules/events";
import { healthRouter } from "./modules/health";
import { clearDeletedEnvironments, deleteIncidentsOfProject, incidentsRouter } from "./modules/incidents";
import { onEnvironmentsDeleted, onProjectDeleted, projectsRouter } from "./modules/projects";
import { createCorsOptions } from "./shared/http/corsOptions";
import { errorHandler, notFoundHandler } from "./shared/http/errorHandler";

// No listen() here, so the app can be imported without opening a port.
const app = express();
app.use(cors(createCorsOptions(env.CLIENT_URL)));
app.use("/api/events", eventsRouter);
app.use(express.json());

// Modules do not import each other here, so this is where deleting a project or an environment is connected to its incidents, API keys and events.
onProjectDeleted(deleteIncidentsOfProject);
onProjectDeleted(deleteApiKeysOfProject);
onProjectDeleted(deleteEventsOfProject);
onEnvironmentsDeleted(clearDeletedEnvironments);
onEnvironmentsDeleted(clearEventEnvironments);

app.use("/api/health", healthRouter);
app.use("/api/projects/:projectId/events", projectEventsRouter);
app.use("/api/projects", projectsRouter);
app.use("/api/incidents", incidentsRouter);
app.use("/api/api-keys", apiKeysRouter);

// These two must stay last.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
