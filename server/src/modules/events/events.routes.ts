import express, { Router } from "express";
import { requireApiKey } from "../apiKeys";
import { validate } from "../../shared/http/validate";
import { EVENT_BODY_LIMIT, createEventBody } from "./events.schemas";
import { createEvent } from "./events.service";

const eventsRouter = Router();

// The key is checked first, so a body is read only for a valid key. A body over the limit is a 413.
eventsRouter.post("/", requireApiKey, express.json({ limit: EVENT_BODY_LIMIT }), validate({ body: createEventBody }), async (req, res) => {
  if (!req.integration) throw new Error("Missing integration");
  res.status(201).json(await createEvent(req.integration, req.body));
});

export default eventsRouter;
