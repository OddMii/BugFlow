import express from "express";
import request from "supertest";
import { afterEach, expect, test, vi } from "vitest";
import AppError from "../../../../src/shared/http/AppError";
import { errorHandler, notFoundHandler } from "../../../../src/shared/http/errorHandler";

// A small app with routes that fail in different ways.
const buildApp = (fail: () => Promise<never> | never) => {
  const app = express();
  app.get("/fail", async () => fail());
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};

const namedError = (name: string, message: string) => Object.assign(new Error(message), { name });

afterEach(() => vi.restoreAllMocks());

test("shows the message and status of an AppError", async () => {
  const response = await request(buildApp(() => Promise.reject(new AppError(409, "Name taken")))).get("/fail");

  expect(response.status).toBe(409);
  expect(response.body).toEqual({ error: "Name taken" });
});

test.each([
  ["MongoServerSelectionError", "connection refused"],
  ["MongoNetworkError", "socket closed"],
  ["MongooseError", "Operation `projects.find()` buffering timed out after 10000ms"],
])("answers 503 when the database is unavailable (%s)", async (name, message) => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);

  const response = await request(buildApp(() => Promise.reject(namedError(name, message)))).get("/fail");

  expect(response.status).toBe(503);
  expect(response.body).toEqual({ error: "Database unavailable" });
});

test("hides the details of an unexpected error", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);

  const response = await request(buildApp(() => Promise.reject(new Error("secret internals")))).get("/fail");

  expect(response.status).toBe(500);
  expect(response.body).toEqual({ error: "Internal server error" });
  expect(JSON.stringify(response.body)).not.toContain("secret");
  expect(log).toHaveBeenCalled();
});

test("does not treat a duplicate-key error as an outage", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);

  const response = await request(buildApp(() => Promise.reject(namedError("MongoServerError", "E11000")))).get("/fail");

  expect(response.status).toBe(500);
});
