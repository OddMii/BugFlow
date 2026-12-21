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

// Checks req.params, req.body and req.query against Zod schemas before the handler runs. Pass only the
// sources a route uses. Problems in all three are reported together, as a 400 through the central error handler.
// On success the handler gets the parsed values: coerced, with defaults applied and, unless the
// schema is .strict(), with unknown keys removed. The handler's req is typed from the schemas.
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
    // Express 5 defines req.query as a getter that parses the URL again on every read,
    // so the parsed value has to be set as a property of the request.
    if ("query" in parsed) {
      Object.defineProperty(req, "query", { value: parsed.query, configurable: true, enumerable: true, writable: true });
    }
    next();
  };
