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

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super(401, "UNAUTHORIZED", message);
    this.name = "UnauthorizedError";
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
