import { Router } from "express";
import { requireApiKey } from "../apiKeys";
import { validate } from "../../shared/http/validate";
import { createEventBody } from "./events.schemas";
import { createEvent } from "./events.service";

const eventsRouter = Router();

eventsRouter.post("/", requireApiKey, validate({ body: createEventBody }), async (req, res) => {
  if (!req.integration) throw new Error("Missing integration");
  res.status(201).json(await createEvent(req.integration, req.body));
});

export default eventsRouter;
