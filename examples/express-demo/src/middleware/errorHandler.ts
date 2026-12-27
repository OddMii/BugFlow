import type { ErrorRequestHandler, RequestHandler } from "express";
import { HttpError } from "../errors.js";
import { reportError } from "../services/bugflowReporter.js";
import { getEndpoint } from "./routeTemplate.js";

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" });
};

const getClientMessage = (err: unknown, statusCode: number) => {
  if (statusCode === 504) return "Gateway timeout";
  // Only the message of a 4xx error is safe to show.
  if (err instanceof HttpError && statusCode < 500) return err.message;
  return "Internal server error";
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const statusCode = err instanceof HttpError ? err.statusCode : 500;
  void reportError(err, { endpoint: getEndpoint(req, res), method: req.method, statusCode });
  res.status(statusCode).json({ error: getClientMessage(err, statusCode) });
};
