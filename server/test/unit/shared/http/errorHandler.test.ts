import express from "express";
import request from "supertest";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import AppError from "../../../../src/shared/http/AppError";
import { errorHandler, notFoundHandler } from "../../../../src/shared/http/errorHandler";
import { ConflictError, NotFoundError } from "../../../../src/shared/http/httpErrors";

// A small app with routes that fail in different ways.
const buildApp = (fail: () => Promise<never> | never) => {
  const app = express();
  app.use(express.json());
  app.get("/fail", async () => fail());
  app.post("/fail", async () => fail());
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};

const namedError = (name: string, message: string) => Object.assign(new Error(message), { name });

let logError: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  logError = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

test("answers an error thrown in an async handler with the one error shape", async () => {
  const response = await request(buildApp(() => Promise.reject(new ConflictError("Name taken")))).get("/fail");

  expect(response.status).toBe(409);
  expect(response.type).toBe("application/json");
  expect(response.body).toEqual({ error: { code: "CONFLICT", message: "Name taken" } });
});

test("answers a missing resource with 404", async () => {
  const response = await request(buildApp(() => Promise.reject(new NotFoundError("Project")))).get("/fail");

  expect(response.status).toBe(404);
  expect(response.body).toEqual({ error: { code: "NOT_FOUND", message: "Project not found" } });
});

test("answers an unknown route with the same shape", async () => {
  const response = await request(buildApp(() => Promise.reject(new Error("unused")))).get("/nowhere");

  expect(response.status).toBe(404);
  expect(response.body).toEqual({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

test("answers invalid input with 400 and a list of the fields", async () => {
  const schema = z.object({ name: z.string().min(1) });
  const response = await request(buildApp(() => schema.parse({ name: 5 }) as never)).post("/fail").send({});

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe("VALIDATION_ERROR");
  expect(response.body.error.message).toBe("Invalid request data");
  expect(response.body.error.details).toEqual([{ field: "name", message: expect.any(String) }]);
});

test("answers a malformed JSON body with 400", async () => {
  const response = await request(buildApp(() => Promise.reject(new Error("unused"))))
    .post("/fail")
    .set("Content-Type", "application/json")
    .send("{ not json");

  expect(response.status).toBe(400);
  expect(response.body).toEqual({ error: { code: "BAD_REQUEST", message: "Invalid JSON body" } });
});

test("answers 503 when the database is unavailable and logs only its message", async () => {
  const response = await request(buildApp(() => Promise.reject(namedError("MongoServerSelectionError", "connection refused")))).get("/fail");

  expect(response.status).toBe(503);
  expect(response.body).toEqual({ error: { code: "DATABASE_UNAVAILABLE", message: "Database unavailable" } });
  expect(logError).toHaveBeenCalledWith(expect.stringContaining("DATABASE_UNAVAILABLE"), "connection refused");
});

test("hides the message and stack of an unexpected error but logs them", async () => {
  const error = new Error("connect ECONNREFUSED db.internal:27017 password=hunter2");

  const response = await request(buildApp(() => Promise.reject(error))).get("/fail");

  expect(response.status).toBe(500);
  expect(response.body).toEqual({ error: { code: "INTERNAL_ERROR", message: "Internal server error" } });
  const text = response.text;
  expect(text).not.toContain("hunter2");
  expect(text).not.toContain("db.internal");
  expect(text).not.toContain("stack");
  expect(text).not.toContain(".ts");
  expect(logError).toHaveBeenCalledWith(expect.stringContaining("INTERNAL_ERROR on GET /fail"), error);
});

test("also hides an error thrown synchronously", async () => {
  const response = await request(buildApp(() => {
    throw new TypeError("Cannot read properties of undefined");
  })).get("/fail");

  expect(response.status).toBe(500);
  expect(response.text).not.toContain("Cannot read");
});

test("does not log a client mistake, and does not log the query string", async () => {
  await request(buildApp(() => Promise.reject(new AppError(400, "BAD_REQUEST", "Nope")))).get("/fail?token=abc");
  expect(logError).not.toHaveBeenCalled();

  await request(buildApp(() => Promise.reject(new Error("x")))).get("/fail?token=abc");
  expect(JSON.stringify(logError.mock.calls)).not.toContain("token=abc");
});
