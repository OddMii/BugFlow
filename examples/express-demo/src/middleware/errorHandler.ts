import type { ErrorRequestHandler, RequestHandler } from "express";
import { HttpError } from "../errors.js";
import { reportError } from "../services/bugflowReporter.js";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" });
};

// Express calls this for every error thrown in a route (async ones too, in Express 5).
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const statusCode = err instanceof HttpError ? err.statusCode : 500;
  void reportError(err, { endpoint: req.originalUrl, method: req.method, statusCode });
  res.status(statusCode).json({ error: statusCode === 504 ? "Gateway timeout" : "Internal server error" });
};
