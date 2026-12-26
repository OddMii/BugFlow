import request from "supertest";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../../src/app";
import ApiKeyModel from "../../../../src/modules/apiKeys/apiKeys.model";
import * as service from "../../../../src/modules/events/events.service";

// The service is replaced, so these tests check only the HTTP side. The key check runs for real on a fake key.
vi.mock("../../../../src/modules/events/events.service");

const KEY = "bf_testkey";
const stored = { _id: "64b7f0c2a1b2c3d4e5f60999", projectId: "64b7f0c2a1b2c3d4e5f60718", name: "CI" };
const created = { id: "64b7f0c2a1b2c3d4e5f60aaa", status: "received", receivedAt: "2026-12-25T11:00:00.000Z", incidentId: "64b7f0c2a1b2c3d4e5f60bbb" };

const send = (body: object) => request(app).post("/api/events").set("Authorization", `Bearer ${KEY}`).send(body);
const fields = (body: { error: { details: { field: string }[] } }) => body.error.details.map((d) => d.field);

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(ApiKeyModel, "findOne").mockReturnValue({ lean: () => Promise.resolve(stored) } as never);
  vi.spyOn(ApiKeyModel, "updateOne").mockResolvedValue({} as never);
  vi.mocked(service.createEvent).mockResolvedValue(created as never);
});
afterEach(() => vi.restoreAllMocks());

describe("POST /api/events", () => {
  test("accepts an event with only type and message", async () => {
    const response = await send({ type: "error", message: "Boom" });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(created);
    expect(service.createEvent).toHaveBeenCalledWith(
      { id: stored._id, projectId: stored.projectId, name: "CI" },
      { type: "error", message: "Boom" },
    );
  });

  test("accepts every optional field", async () => {
    const body = {
      type: "error", message: "Connection failed", errorName: "DatabaseError", stackTrace: "Error at checkout.ts:42",
      environment: "production", service: "checkout-api", endpoint: "/api/orders", method: "POST",
      statusCode: 500, responseTime: 2500, appVersion: "1.2.0", timestamp: "2026-12-23T10:00:00.000Z",
    };
    expect((await send(body)).status).toBe(201);
    expect(vi.mocked(service.createEvent).mock.calls[0]?.[1]).toEqual(body);
  });

  test("ignores fields the server owns", async () => {
    await send({ type: "error", message: "Boom", receivedAt: "2020-01-01T00:00:00Z", environmentId: "y" });

    expect(vi.mocked(service.createEvent).mock.calls[0]?.[1]).toEqual({ type: "error", message: "Boom" });
  });

  test.each([["projectId"], ["apiKeyId"]])("rejects %s in the body with 400", async (field) => {
    const response = await send({ type: "error", message: "Boom", [field]: "64b7f0c2a1b2c3d4e5f60000" });

    expect(response.status).toBe(400);
    expect(service.createEvent).not.toHaveBeenCalled();
  });

  test("accepts a lower-case method and saves it in upper case", async () => {
    await send({ type: "error", message: "Boom", method: "post" });

    expect(vi.mocked(service.createEvent).mock.calls[0]?.[1]).toEqual({ type: "error", message: "Boom", method: "POST" });
  });

  test("removes passwords and tokens from the text before saving", async () => {
    await send({
      type: "error",
      message: "Login failed password=hunter2",
      stackTrace: "at fetch Authorization: Bearer abc.def.ghi",
      endpoint: "/cb?token=abc123&page=2",
    });

    expect(vi.mocked(service.createEvent).mock.calls[0]?.[1]).toEqual({
      type: "error",
      message: "Login failed password=[REDACTED]",
      stackTrace: "at fetch Authorization: [REDACTED]",
      endpoint: "/cb?token=[REDACTED]&page=2",
    });
  });

  test("accepts an event just under 64KB and rejects a bigger one with 413", async () => {
    // Two 20,000 character fields stay under the field limits but a padded body goes over 64KB.
    expect((await send({ type: "error", message: "Boom", stackTrace: "x".repeat(20000) })).status).toBe(201);

    const response = await send({ type: "error", message: "Boom", extra: "x".repeat(70 * 1024) });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe("PAYLOAD_TOO_LARGE");
    expect(service.createEvent).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["a missing type", { message: "Boom" }, "body.type"],
    ["an unknown type", { type: "warning", message: "Boom" }, "body.type"],
    ["a missing message", { type: "error" }, "body.message"],
    ["a blank message", { type: "error", message: "   " }, "body.message"],
    ["a message over 2000 characters", { type: "error", message: "x".repeat(2001) }, "body.message"],
    ["a text status code", { type: "error", message: "Boom", statusCode: "500" }, "body.statusCode"],
    ["a status code of 99", { type: "error", message: "Boom", statusCode: 99 }, "body.statusCode"],
    ["a negative response time", { type: "error", message: "Boom", responseTime: -1 }, "body.responseTime"],
    ["a bad timestamp", { type: "error", message: "Boom", timestamp: "yesterday" }, "body.timestamp"],
    ["an errorName over 100 characters", { type: "error", message: "Boom", errorName: "x".repeat(101) }, "body.errorName"],
    ["a stackTrace over 20000 characters", { type: "error", message: "Boom", stackTrace: "x".repeat(20001) }, "body.stackTrace"],
    ["an environment over 50 characters", { type: "error", message: "Boom", environment: "x".repeat(51) }, "body.environment"],
    ["a service over 100 characters", { type: "error", message: "Boom", service: "x".repeat(101) }, "body.service"],
    ["an endpoint over 500 characters", { type: "error", message: "Boom", endpoint: "x".repeat(501) }, "body.endpoint"],
    ["an unknown method", { type: "error", message: "Boom", method: "FETCH" }, "body.method"],
    ["an appVersion over 50 characters", { type: "error", message: "Boom", appVersion: "x".repeat(51) }, "body.appVersion"],
    ["a decimal status code", { type: "error", message: "Boom", statusCode: 500.5 }, "body.statusCode"],
    ["a status code of 600", { type: "error", message: "Boom", statusCode: 600 }, "body.statusCode"],
  ])("rejects %s with 400", async (_label, body, field) => {
    const response = await send(body);

    expect(response.status).toBe(400);
    expect(fields(response.body)).toContain(field);
    expect(service.createEvent).not.toHaveBeenCalled();
  });

  test("answers 401 without a key, before it checks the body", async () => {
    const response = await request(app).post("/api/events").send({});

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_API_KEY");
    expect(service.createEvent).not.toHaveBeenCalled();
  });

  test("answers 401 for an unknown or revoked key", async () => {
    vi.spyOn(ApiKeyModel, "findOne").mockReturnValue({ lean: () => Promise.resolve(null) } as never);
    expect((await send({ type: "error", message: "Boom" })).status).toBe(401);

    vi.spyOn(ApiKeyModel, "findOne").mockReturnValue({ lean: () => Promise.resolve({ ...stored, revokedAt: new Date() }) } as never);
    expect((await send({ type: "error", message: "Boom" })).status).toBe(401);
    expect(service.createEvent).not.toHaveBeenCalled();
  });
});

describe("POST /api/events: key problems", () => {
  const body = { type: "error", message: "Boom" };
  const INVALID = { error: { code: "INVALID_API_KEY", message: "Invalid or missing API key" } };
  const mockKey = (value: unknown) =>
    vi.spyOn(ApiKeyModel, "findOne").mockReturnValue({ lean: () => Promise.resolve(value) } as never);

  test.each([
    ["a missing header", () => request(app).post("/api/events").send(body)],
    ["an empty X-API-Key", () => request(app).post("/api/events").set("X-API-Key", "").send(body)],
    ["an empty Bearer value", () => request(app).post("/api/events").set("Authorization", "Bearer ").send(body)],
    ["a random key", () => send(body)],
    ["a revoked key", () => send(body)],
  ])("%s gets the identical 401 body and nothing is saved", async (label, run) => {
    mockKey(label === "a revoked key" ? { ...stored, revokedAt: new Date() } : null);

    const response = await run();

    expect(response.status).toBe(401);
    expect(response.body).toEqual(INVALID);
    expect(service.createEvent).not.toHaveBeenCalled();
  });

  test("an active key continues to the service", async () => {
    expect((await send(body)).status).toBe(201);
    expect(service.createEvent).toHaveBeenCalledOnce();
  });

  test("a database outage is a server error, not a 401", async () => {
    const outage = Object.assign(new Error("connection lost"), { name: "MongoNetworkError" });
    vi.spyOn(ApiKeyModel, "findOne").mockReturnValue({ lean: () => Promise.reject(outage) } as never);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await send(body);

    expect(response.status).toBeGreaterThanOrEqual(500);
    expect(response.body.error.code).not.toBe("INVALID_API_KEY");
  });

  test("a projectId sent by the client is a 400", async () => {
    const response = await send({ ...body, projectId: "64b7f0c2a1b2c3d4e5f60718" });

    expect(response.status).toBe(400);
    expect(service.createEvent).not.toHaveBeenCalled();
  });
});
