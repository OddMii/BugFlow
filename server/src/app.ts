import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { apiKeysRouter, deleteApiKeysOfProject, projectApiKeysRouter } from "./modules/apiKeys";
import {
  clearEventEnvironments,
  deleteEventsOfProject,
  eventsRouter,
  findIncidentEvent,
  incidentEventsRouter,
  projectEventsRouter,
  unlinkEventsOfIncident,
} from "./modules/events";
import { healthRouter } from "./modules/health";
import {
  clearDeletedEnvironments,
  deleteIncidentsOfProject,
  incidentsRouter,
  onIncidentDeleted,
  setLatestEventFinder,
} from "./modules/incidents";
import { onEnvironmentsDeleted, onProjectDeleted, projectsRouter } from "./modules/projects";
import { createCorsOptions } from "./shared/http/corsOptions";
import { errorHandler, notFoundHandler } from "./shared/http/errorHandler";

// No listen() here, so the app can be imported without opening a port.
const app = express();
app.use(cors(createCorsOptions(env.CLIENT_URL)));
app.use("/api/events", eventsRouter);
app.use(express.json());

onProjectDeleted(deleteIncidentsOfProject);
onProjectDeleted(deleteApiKeysOfProject);
onProjectDeleted(deleteEventsOfProject);
onIncidentDeleted(unlinkEventsOfIncident);
setLatestEventFinder(findIncidentEvent);
onEnvironmentsDeleted(clearDeletedEnvironments);
onEnvironmentsDeleted(clearEventEnvironments);

app.use("/api/health", healthRouter);
app.use("/api/projects/:projectId/events", projectEventsRouter);
app.use("/api/projects/:projectId/api-keys", projectApiKeysRouter);
app.use("/api/projects", projectsRouter);
app.use("/api/incidents/:incidentId/events", incidentEventsRouter);
app.use("/api/incidents", incidentsRouter);
app.use("/api/api-keys", apiKeysRouter);

// These two must stay last.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
