import AppError from "./AppError";
import type { ErrorDetail } from "./AppError";

// What a module throws. Anything else a module throws is treated as an internal error.

export class NotFoundError extends AppError {
  constructor(resource = "Resource") {
    super(404, "NOT_FOUND", `${resource} not found`);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource already exists", details?: ErrorDetail[]) {
    super(409, "CONFLICT", message, details);
    this.name = "ConflictError";
  }
}

// One fixed answer for a missing, unknown and revoked key, so nobody learns which one it was.
export class InvalidApiKeyError extends AppError {
  constructor() {
    super(401, "INVALID_API_KEY", "Invalid or missing API key");
    this.name = "InvalidApiKeyError";
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = "Too many requests") {
    super(429, "RATE_LIMIT_EXCEEDED", message);
    this.name = "TooManyRequestsError";
  }
}

export class ValidationError extends AppError {
  constructor(details: ErrorDetail[]) {
    super(400, "VALIDATION_ERROR", "Invalid request data", details);
    this.name = "ValidationError";
  }
}
