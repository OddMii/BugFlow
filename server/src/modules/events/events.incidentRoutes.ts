import { Router } from "express";
import { validate } from "../../shared/http/validate";
import { getIncidentEvents } from "./events.incidentController";
import { incidentEventsParams, listIncidentEventsQuery } from "./events.schemas";

const incidentEventsRouter = Router({ mergeParams: true });

incidentEventsRouter.get("/", validate({ params: incidentEventsParams, query: listIncidentEventsQuery }), getIncidentEvents);

export default incidentEventsRouter;
