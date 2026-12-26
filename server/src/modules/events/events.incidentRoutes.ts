import { Router } from "express";
import { validate } from "../../shared/http/validate";
import { incidentEventsParams, listIncidentEventsQuery } from "./events.schemas";
import { listIncidentEvents } from "./events.service";

const incidentEventsRouter = Router({ mergeParams: true });

incidentEventsRouter.get("/", validate({ params: incidentEventsParams, query: listIncidentEventsQuery }), async (req, res) => {
  res.json(await listIncidentEvents(req.params.incidentId, req.query.page, req.query.limit));
});

export default incidentEventsRouter;
