import mongoose from "mongoose";
import { expect, test } from "vitest";
import { z } from "zod";
import AppError from "../../../../src/shared/http/AppError";
import { ConflictError, NotFoundError, ValidationError } from "../../../../src/shared/http/httpErrors";
import { normalizeError } from "../../../../src/shared/http/normalizeError";

const namedError = (name: string, message: string, extra: object = {}) =>
  Object.assign(new Error(message), { name }, extra);

const capture = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the promise to reject");
};

const SECRET = "s3cr3t-pw-value";
const TestModel = mongoose.model(
  "NormalizeErrorTest",
  new mongoose.Schema({
    title: { type: String, required: true },
    password: { type: String, minlength: 30 },
    count: Number,
  }),
);

test("passes an AppError through unchanged", () => {
  const error = new AppError(418, "BAD_REQUEST", "Short and stout", [{ field: "spout", message: "Is hot" }]);

  expect(normalizeError(error)).toEqual({
    status: 418,
    code: "BAD_REQUEST",
    message: "Short and stout",
    details: [{ field: "spout", message: "Is hot" }],
  });
});

test("maps the ready-made errors", () => {
  expect(normalizeError(new NotFoundError("Project"))).toMatchObject({ status: 404, code: "NOT_FOUND", message: "Project not found" });
  expect(normalizeError(new NotFoundError())).toMatchObject({ message: "Resource not found" });
  expect(normalizeError(new ConflictError("Name taken"))).toMatchObject({ status: 409, code: "CONFLICT", message: "Name taken" });
  expect(normalizeError(new ValidationError([{ field: "name", message: "Is required" }]))).toMatchObject({
    status: 400,
    code: "VALIDATION_ERROR",
    details: [{ field: "name", message: "Is required" }],
  });
});

test("lists each field that failed a Zod check", () => {
  const schema = z.object({ title: z.string().min(3), tags: z.array(z.string()) });
  const result = schema.safeParse({ title: "ab", tags: [1] });
  if (result.success) throw new Error("Expected the check to fail");

  const apiError = normalizeError(result.error);

  expect(apiError.status).toBe(400);
  expect(apiError.code).toBe("VALIDATION_ERROR");
  expect(apiError.details?.map((detail) => detail.field)).toEqual(["title", "tags.0"]);
});

test("lists each field that failed a Mongoose check without repeating the value sent", async () => {
  const error = await capture(new TestModel({ password: SECRET }).validate());

  const apiError = normalizeError(error);

  expect(apiError.status).toBe(400);
  expect(apiError.details).toEqual(
    expect.arrayContaining([
      { field: "title", message: "Is required" },
      { field: "password", message: "Is too short" },
    ]),
  );
  expect(JSON.stringify(apiError)).not.toContain(SECRET);
});

test("answers a value of the wrong type as invalid without repeating it", async () => {
  const error = await capture(new TestModel({ title: "x", count: "not-a-number" }).validate());

  const apiError = normalizeError(error);

  expect(apiError.details).toEqual([{ field: "count", message: "Is invalid" }]);
  expect(JSON.stringify(apiError)).not.toContain("not-a-number");
});

test("answers a malformed id as a validation error without repeating it", () => {
  const error = new mongoose.Error.CastError("ObjectId", "bad-id-value", "_id");

  const apiError = normalizeError(error);

  expect(apiError).toMatchObject({ status: 400, code: "VALIDATION_ERROR", details: [{ field: "_id", message: "Is invalid" }] });
  expect(JSON.stringify(apiError)).not.toContain("bad-id-value");
});

test("answers a duplicate key as a conflict and names the field but not the value", () => {
  const error = namedError("MongoServerError", 'E11000 duplicate key { name: "Acme" }', {
    code: 11000,
    keyPattern: { name: 1 },
    keyValue: { name: "Acme" },
  });

  const apiError = normalizeError(error);

  expect(apiError).toEqual({
    status: 409,
    code: "CONFLICT",
    message: "Resource already exists",
    details: [{ field: "name", message: "Is already in use" }],
  });
  expect(JSON.stringify(apiError)).not.toContain("Acme");
});

test("does not treat other database server errors as conflicts", () => {
  expect(normalizeError(namedError("MongoServerError", "boom", { code: 13 })).status).toBe(500);
});

test("maps a malformed and an oversized body", () => {
  expect(normalizeError({ type: "entity.parse.failed", status: 400 })).toEqual({
    status: 400,
    code: "BAD_REQUEST",
    message: "Invalid JSON body",
  });
  expect(normalizeError({ type: "entity.too.large", status: 413 })).toEqual({
    status: 413,
    code: "PAYLOAD_TOO_LARGE",
    message: "Request body too large",
  });
});

test.each([
  ["MongoServerSelectionError", "connection refused"],
  ["MongoNetworkError", "socket closed"],
  ["MongooseError", "Operation `projects.find()` buffering timed out after 10000ms"],
])("maps a database outage (%s) to 503", (name, message) => {
  expect(normalizeError(namedError(name, message))).toEqual({
    status: 503,
    code: "DATABASE_UNAVAILABLE",
    message: "Database unavailable",
  });
});

test("keeps the status of another client error from Express and uses a standard text", () => {
  expect(normalizeError({ status: 415 })).toEqual({ status: 415, code: "BAD_REQUEST", message: "Unsupported Media Type" });
});

test.each([
  ["an Error", new Error("password=hunter2 at C:\\secret\\file.ts")],
  ["a string", "something broke"],
  ["null", null],
  ["a server status", { status: 502, message: "upstream" }],
])("hides the details of %s", (_name, error) => {
  const apiError = normalizeError(error);

  expect(apiError).toEqual({ status: 500, code: "INTERNAL_ERROR", message: "Internal server error" });
});
