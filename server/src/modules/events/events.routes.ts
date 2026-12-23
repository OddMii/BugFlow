import express, { Router } from "express";
import { requireApiKey } from "../apiKeys";
import { createEventIpLimiter, createEventKeyLimiter } from "../../shared/http/rateLimiter";
import { validate } from "../../shared/http/validate";
import { EVENT_BODY_LIMIT, createEventBody } from "./events.schemas";
import { createEvent } from "./events.service";

const eventsRouter = Router();

// Counts live in memory: they reset on restart and are not shared between server instances.
const ipLimiter = createEventIpLimiter();
const keyLimiter = createEventKeyLimiter();

// The IP limit runs before the key check (so wrong keys count too); the key limit runs after it.
eventsRouter.post("/", ipLimiter, requireApiKey, keyLimiter, express.json({ limit: EVENT_BODY_LIMIT }), validate({ body: createEventBody }), async (req, res) => {
  if (!req.integration) throw new Error("Missing integration");
  res.status(201).json(await createEvent(req.integration, req.body));
});

export default eventsRouter;
