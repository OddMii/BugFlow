import type { ErrorRequestHandler, RequestHandler } from "express";
import { reportError } from "../services/bugflow.js";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" });
};

// Express calls this for every error thrown in a route (async ones too, in Express 5).
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  void reportError(err, { endpoint: req.originalUrl, method: req.method, statusCode: 500 });
  res.status(500).json({ error: "Internal server error" });
};
