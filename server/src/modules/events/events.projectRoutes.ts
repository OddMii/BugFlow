import { Router } from "express";
import { validate } from "../../shared/http/validate";
import { listEventsQuery, projectEventsParams } from "./events.schemas";
import { getEventStats, listRecentEvents } from "./events.service";

// Mounted under /api/projects/:projectId/events, so these routes read events of one project.
const projectEventsRouter = Router({ mergeParams: true });

projectEventsRouter.get("/", validate({ params: projectEventsParams, query: listEventsQuery }), async (req, res) => {
  res.json(await listRecentEvents(req.params.projectId, req.query.limit));
});

projectEventsRouter.get("/stats", validate({ params: projectEventsParams }), async (req, res) => {
  res.json(await getEventStats(req.params.projectId));
});

export default projectEventsRouter;
