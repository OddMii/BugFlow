import request from "supertest";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../../src/app";
import ApiKeyModel from "../../../../src/modules/apiKeys/apiKeys.model";
import * as service from "../../../../src/modules/events/events.service";

vi.mock("../../../../src/modules/events/events.service");

// Each test file gets its own copy of the app, so the in-memory counts start at zero here.
const stored = (id: string) => ({ _id: id, projectId: "64b7f0c2a1b2c3d4e5f60718", name: "CI" });
const send = (key: string) => request(app).post("/api/events").set("X-API-Key", key).send({ type: "error", message: "Boom" });

beforeEach(() => {
  vi.mocked(service.createEvent).mockResolvedValue({ id: "64b7f0c2a1b2c3d4e5f60aaa", status: "received" } as never);
  // The key text decides which stored key is found, so two keys are two different integrations.
  vi.spyOn(ApiKeyModel, "findOne").mockImplementation(
    (filter?: unknown) => ({ lean: () => Promise.resolve(stored((filter as { keyHash: string }).keyHash.slice(0, 24))) }) as never,
  );
  vi.spyOn(ApiKeyModel, "updateOne").mockResolvedValue({} as never);
});
afterEach(() => vi.restoreAllMocks());

describe("rate limits on POST /api/events", () => {
  test("limits one API key to 100 events a minute, and another key is not affected", async () => {
    for (let i = 0; i < 100; i++) await send("bf_first").expect(201);

    const blocked = await send("bf_first");
    const other = await send("bf_second");

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ error: { code: "RATE_LIMIT_EXCEEDED", message: "Too many requests" } });
    expect(other.status).toBe(201);
  });

  test("limits one IP address to 300 requests a minute, even with wrong keys", async () => {
    // 101 requests already used by the previous test and 1 by "second"; fill up the rest with no key at all.
    const used = 102;
    for (let i = used; i < 300; i++) await request(app).post("/api/events").expect(401);

    const response = await request(app).post("/api/events");

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe("RATE_LIMIT_EXCEEDED");
  });
});
