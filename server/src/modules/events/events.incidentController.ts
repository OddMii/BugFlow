import type { Request, Response } from "express";
import type { z } from "zod";
import type { incidentEventsParams, listIncidentEventsQuery } from "./events.schemas";
import { listIncidentEvents } from "./events.service";

type Params = z.infer<typeof incidentEventsParams>;
type Query = z.infer<typeof listIncidentEventsQuery>;

// Takes the checked request and sends the answer; the work is in the service.
export const getIncidentEvents = async (req: Request<Params, unknown, unknown, Query>, res: Response) => {
  const { page, limit, sort } = req.query;
  res.json(await listIncidentEvents(req.params.incidentId, page, limit, sort));
};
