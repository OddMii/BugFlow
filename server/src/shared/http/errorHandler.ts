import type { ErrorRequestHandler, RequestHandler } from "express";
import AppError from "./AppError";

// Errors that mean the database cannot be reached right now, not that the request was wrong.
const DATABASE_ERROR_NAMES = new Set([
  "MongoNetworkError",
  "MongoNetworkTimeoutError",
  "MongoNotConnectedError",
  "MongoServerSelectionError",
  "MongoTopologyClosedError",
  "MongooseServerSelectionError",
]);

const isDatabaseUnavailable = (error: unknown) =>
  error instanceof Error &&
  (DATABASE_ERROR_NAMES.has(error.name) || error.message.includes("buffering timed out"));

// express.json() reports a malformed body with this type.
const isInvalidJson = (error: unknown) =>
  typeof error === "object" && error !== null && "type" in error && error.type === "entity.parse.failed";

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: "Not found" });
};

// Express 5 passes errors thrown (or rejected) in async handlers here as well.
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof AppError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (isInvalidJson(error)) {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }
  if (isDatabaseUnavailable(error)) {
    console.error("Database unavailable:", error instanceof Error ? error.message : error);
    res.status(503).json({ error: "Database unavailable" });
    return;
  }
  // The details go to the log only, so internals are not shown to the client.
  console.error("Unhandled error:", error);
  res.status(500).json({ error: "Internal server error" });
};
