import type { ErrorRequestHandler, RequestHandler } from "express";
import { NotFoundError } from "./httpErrors";
import { normalizeError } from "./normalizeError";

export const notFoundHandler: RequestHandler = (req, res, next) => {
  next(new NotFoundError("Route"));
};

// The one place that answers errors. Express 5 passes errors thrown (or rejected) in async handlers here too.
// Every answer is { error: { code, message, details? } }, and never holds a stack trace.
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const { status, code, message, details } = normalizeError(error);

  // Client mistakes are not worth a log line. Server problems are, with what the client must not see.
  // Only the path is logged: the query string may hold tokens.
  if (code === "DATABASE_UNAVAILABLE") {
    console.error(`${code} on ${req.method} ${req.path}:`, error instanceof Error ? error.message : error);
  } else if (status >= 500) {
    console.error(`${code} on ${req.method} ${req.path}:`, error);
  }

  res.status(status).json({ error: { code, message, ...(details && { details }) } });
};
