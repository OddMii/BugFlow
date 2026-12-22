import { STATUS_CODES } from "node:http";
import { ZodError } from "zod";
import AppError from "./AppError";
import type { ErrorCode, ErrorDetail } from "./AppError";

export interface ApiError {
  status: number;
  code: ErrorCode;
  message: string;
  details?: ErrorDetail[];
}

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord => typeof value === "object" && value !== null;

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


const VALIDATOR_MESSAGES: Record<string, string> = {
  required: "Is required",
  minlength: "Is too short",
  maxlength: "Is too long",
  min: "Is too small",
  max: "Is too large",
  enum: "Is not an allowed value",
  regexp: "Has an invalid format",
};
const INVALID_VALUE = "Is invalid";

const validation = (details: ErrorDetail[]): ApiError => ({
  status: 400,
  code: "VALIDATION_ERROR",
  message: "Invalid request data",
  details,
});

const fromZod = (error: ZodError) =>
  validation(error.issues.map((issue) => ({ field: issue.path.map(String).join("."), message: issue.message })));

const fromMongooseValidation = (errors: UnknownRecord) =>
  validation(
    Object.entries(errors).map(([field, problem]) => {
      const kind = isRecord(problem) && typeof problem.kind === "string" ? problem.kind : "";
      const isCast = isRecord(problem) && problem.name === "CastError";
      return { field, message: (!isCast && VALIDATOR_MESSAGES[kind]) || INVALID_VALUE };
    }),
  );

// Only the names of the fields are sent. The values may belong to another user.
const fromDuplicateKey = (keyPattern: unknown): ApiError => ({
  status: 409,
  code: "CONFLICT",
  message: "Resource already exists",
  details: isRecord(keyPattern) ? Object.keys(keyPattern).map((field) => ({ field, message: "Is already in use" })) : undefined,
});

export const normalizeError = (error: unknown): ApiError => {
  if (error instanceof AppError) {
    return { status: error.status, code: error.code, message: error.message, details: error.details };
  }
  if (error instanceof ZodError) return fromZod(error);

  if (isRecord(error)) {
    if (error.name === "ValidationError" && isRecord(error.errors)) return fromMongooseValidation(error.errors);
    if (error.name === "CastError" && typeof error.path === "string") {
      return validation([{ field: error.path, message: INVALID_VALUE }]);
    }
    if (error.name === "MongoServerError" && error.code === 11000) return fromDuplicateKey(error.keyPattern);

    if (error.type === "entity.parse.failed") {
      return { status: 400, code: "BAD_REQUEST", message: "Invalid JSON body" };
    }
    if (error.type === "entity.too.large") {
      return { status: 413, code: "PAYLOAD_TOO_LARGE", message: "Request body too large" };
    }
  }

  if (isDatabaseUnavailable(error)) {
    return { status: 503, code: "DATABASE_UNAVAILABLE", message: "Database unavailable" };
  }

  if (isRecord(error) && typeof error.status === "number" && error.status >= 400 && error.status < 500) {
    return { status: error.status, code: "BAD_REQUEST", message: STATUS_CODES[error.status] ?? "Bad request" };
  }

  return { status: 500, code: "INTERNAL_ERROR", message: "Internal server error" };
};
