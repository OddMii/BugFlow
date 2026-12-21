import type { RequestHandler } from "express";
import type { z } from "zod";
import type { ErrorDetail } from "./AppError";
import { ValidationError } from "./httpErrors";

const SOURCES = ["params", "body", "query"] as const;
type Source = (typeof SOURCES)[number];

interface Schemas<TParams, TBody, TQuery> {
  params?: z.ZodType<TParams>;
  body?: z.ZodType<TBody>;
  query?: z.ZodType<TQuery>;
}

// "body.name", "query.page": the source is part of the name, because params and body may share a key.
const toDetails = (source: Source, error: z.ZodError): ErrorDetail[] =>
  error.issues.map((issue) => ({
    field: [source, ...issue.path.map(String)].join("."),
    message: issue.message,
  }));

// Checks params, body and query with Zod before the handler; all problems become one 400, else req holds the parsed values.
export const validate =
  <TParams = Record<string, string>, TBody = unknown, TQuery = Record<string, unknown>>(
    schemas: Schemas<TParams, TBody, TQuery>,
  ): RequestHandler<TParams, unknown, TBody, TQuery> =>
  async (req, res, next) => {
    const details: ErrorDetail[] = [];
    const parsed: Partial<Record<Source, unknown>> = {};

    for (const source of SOURCES) {
      const schema = schemas[source];
      if (!schema) continue;

      const result = await schema.safeParseAsync(req[source]);
      if (result.success) {
        parsed[source] = result.data;
      } else {
        details.push(...toDetails(source, result.error));
      }
    }

    if (details.length > 0) {
      next(new ValidationError(details));
      return;
    }

    if ("params" in parsed) req.params = parsed.params as TParams;
    if ("body" in parsed) req.body = parsed.body as TBody;
    // Express 5's req.query is a getter that re-parses the URL, so the parsed value is set as a property.
    if ("query" in parsed) {
      Object.defineProperty(req, "query", { value: parsed.query, configurable: true, enumerable: true, writable: true });
    }
    next();
  };
