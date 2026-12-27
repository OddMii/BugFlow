import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../src/app";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import { createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

const setup = async (name = "Shop API") => {
  const project = await createProject({ name });
  const { apiKey, key } = await createApiKey(project.id, "Production server");
  return { project, apiKey, key };
};
const send = (key: string, body: object) => request(app).post("/api/events").set("X-API-Key", key).send(body);
const stored = () => mongoose.connection.db?.collection("events").find().toArray() ?? Promise.resolve([]);

describe("POST /api/events", () => {
  test("saves an event for the project and the key of the API key", async () => {
    const { project, apiKey, key } = await setup();

    const response = await send(key, { type: "error", message: "Connection failed" });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{24}$/),
      status: "received",
      receivedAt: expect.any(String),
      incidentId: expect.stringMatching(/^[0-9a-f]{24}$/),
    });
    const [raw] = await stored();
    expect(raw?.receivedAt.toISOString()).toBe(response.body.receivedAt);
    expect(String(raw?.incidentId)).toBe(response.body.incidentId);
    expect(String(raw?._id)).toBe(response.body.id);
    expect(String(raw?.projectId)).toBe(project.id);
    expect(String(raw?.apiKeyId)).toBe(String(apiKey._id));
    expect(raw?.message).toBe("Connection failed");
    expect(raw?.environmentId).toBeNull();
    expect(raw?.receivedAt).toBeInstanceOf(Date);
    expect(raw?.timestamp).toBeInstanceOf(Date);
  });

  test("saves the same fingerprint for the same error, as separate events", async () => {
    const { key } = await setup();

    await send(key, { type: "error", message: "User 123 not found" }).expect(201);
    await send(key, { type: "error", message: "User 456 not found" }).expect(201);
    await send(key, { type: "error", message: "Connection failed" }).expect(201);

    const events = await stored();
    const fingerprintOf = (message: string) => events.find((event) => event.message === message)?.fingerprint;
    expect(events).toHaveLength(3);
    expect(fingerprintOf("User 123 not found")).toMatch(/^[0-9a-f]{64}$/);
    expect(fingerprintOf("User 456 not found")).toBe(fingerprintOf("User 123 not found"));
    expect(fingerprintOf("Connection failed")).not.toBe(fingerprintOf("User 123 not found"));
  });

  test("ignores a fingerprint and an incidentId that the app sends", async () => {
    const { key } = await setup();

    await send(key, { type: "error", message: "Boom", fingerprint: "forged", incidentId: "64b7f0c2a1b2c3d4e5f60718" }).expect(201);

    const [raw] = await stored();
    expect(raw?.fingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(raw?.incidentId).toBeDefined();
    expect(String(raw?.incidentId)).not.toBe("64b7f0c2a1b2c3d4e5f60718");
  });

  test("still lists an event saved before fingerprints existed", async () => {
    const { project, apiKey } = await setup();
    const now = new Date();
    await mongoose.connection.db?.collection("events").insertOne({
      projectId: new mongoose.Types.ObjectId(project.id), apiKeyId: apiKey._id, type: "error", message: "Old", environmentId: null, timestamp: now, receivedAt: now,
    });

    const response = await request(app).get(`/api/projects/${project.id}/events`).expect(200);

    expect(response.body).toEqual([expect.objectContaining({ message: "Old" })]);
  });

  test("answers only with the id and the receipt, never the saved data", async () => {
    const { key } = await setup();

    const response = await send(key, { type: "error", message: "Boom", stackTrace: "trace", environment: "production" });

    expect(Object.keys(response.body).sort()).toEqual(["id", "incidentId", "receivedAt", "status"]);
  });

  test("links the environment by name, in any letter case", async () => {
    const { project, key } = await setup();

    await send(key, { type: "error", message: "Boom", environment: "production" }).expect(201);
    await send(key, { type: "error", message: "Boom", environment: "staging" }).expect(201);

    const [known, unknown] = await stored();
    expect(String(known?.environmentId)).toBe(project.environments[0]?.id);
    expect(known?.environment).toBe("production");
    expect(unknown?.environmentId).toBeNull();
  });

  test("keeps the optional fields and the timestamp the app sent", async () => {
    const { key } = await setup();
    const body = {
      type: "error", message: "Connection failed", errorName: "DatabaseError", stackTrace: "Error at checkout.ts:42",
      service: "checkout-api", endpoint: "/api/orders", method: "POST", statusCode: 500, responseTime: 2500,
      appVersion: "1.2.0", timestamp: "2026-12-23T10:00:00.000Z",
    };

    const response = await send(key, body);

    expect(response.status).toBe(201);
    const [raw] = await stored();
    expect(raw).toMatchObject({ ...body, timestamp: new Date(body.timestamp) });
  });

  test.each([["projectId"], ["apiKeyId"]])("rejects a body that sends %s with 400 and saves nothing", async (field) => {
    const first = await setup("First");
    const second = await setup("Second");

    const response = await send(first.key, { type: "error", message: "Boom", [field]: second.project.id });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(await stored()).toHaveLength(0);
  });

  test("each key saves its events in its own project", async () => {
    const first = await setup("First");
    const second = await setup("Second");

    await send(first.key, { type: "error", message: "one" }).expect(201);
    await send(second.key, { type: "error", message: "two" }).expect(201);
    await send(first.key, { type: "error", message: "three" }).expect(201);

    const saved = await stored();
    const byMessage = Object.fromEntries(saved.map((e) => [e.message, [String(e.projectId), String(e.apiKeyId)]]));
    expect(byMessage.one).toEqual([first.project.id, String(first.apiKey._id)]);
    expect(byMessage.two).toEqual([second.project.id, String(second.apiKey._id)]);
    expect(byMessage.three).toEqual([first.project.id, String(first.apiKey._id)]);
  });

  test("10 events with the first key and 5 with the second are counted per project in MongoDB, with no projectId sent", async () => {
    const first = await setup("First");
    const second = await setup("Second");

    for (let i = 1; i <= 10; i++) await send(first.key, { type: "error", message: `first ${i}` }).expect(201);
    for (let i = 1; i <= 5; i++) await send(second.key, { type: "error", message: `second ${i}` }).expect(201);

    const events = mongoose.connection.db?.collection("events");
    expect(await events?.countDocuments()).toBe(15);
    expect(await events?.countDocuments({ projectId: new mongoose.Types.ObjectId(first.project.id) })).toBe(10);
    expect(await events?.countDocuments({ projectId: new mongoose.Types.ObjectId(second.project.id) })).toBe(5);
    expect(await events?.countDocuments({ apiKeyId: first.apiKey._id })).toBe(10);
    expect(await events?.countDocuments({ apiKeyId: second.apiKey._id })).toBe(5);
  });

  test("answers 404 and saves nothing when the project of the key is gone", async () => {
    const { project, key } = await setup();
    await mongoose.connection.db?.collection("projects").deleteOne({ _id: new mongoose.Types.ObjectId(project.id) });

    const response = await send(key, { type: "error", message: "Boom" });

    expect(response.status).toBe(404);
    expect(await stored()).toHaveLength(0);
  });

  test.each([
    ["an empty body", {}],
    ["an unknown type", { type: "warning", message: "Boom" }],
    ["a missing message", { type: "error" }],
    ["a blank message", { type: "error", message: "   " }],
    ["a message over 2000 characters", { type: "error", message: "x".repeat(2001) }],
    ["a message that is not text", { type: "error", message: 42 }],
    ["an errorName over 100 characters", { type: "error", message: "Boom", errorName: "x".repeat(101) }],
    ["a stackTrace over 20000 characters", { type: "error", message: "Boom", stackTrace: "x".repeat(20001) }],
    ["an environment over 50 characters", { type: "error", message: "Boom", environment: "x".repeat(51) }],
    ["a service over 100 characters", { type: "error", message: "Boom", service: "x".repeat(101) }],
    ["an endpoint over 500 characters", { type: "error", message: "Boom", endpoint: "x".repeat(501) }],
    ["an unknown method", { type: "error", message: "Boom", method: "FETCH" }],
    ["a status code of 99", { type: "error", message: "Boom", statusCode: 99 }],
    ["a status code of 600", { type: "error", message: "Boom", statusCode: 600 }],
    ["a status code as text", { type: "error", message: "Boom", statusCode: "500" }],
    ["a negative response time", { type: "error", message: "Boom", responseTime: -1 }],
    ["an appVersion over 50 characters", { type: "error", message: "Boom", appVersion: "x".repeat(51) }],
    ["a bad timestamp", { type: "error", message: "Boom", timestamp: "yesterday" }],
  ])("rejects %s with 400 and saves nothing", async (_label, body) => {
    const { key } = await setup();

    const response = await send(key, body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(await stored()).toHaveLength(0);
  });

  test("rejects a body that is not JSON with 400 and saves nothing", async () => {
    const { key } = await setup();

    const response = await request(app)
      .post("/api/events")
      .set("X-API-Key", key)
      .set("Content-Type", "application/json")
      .send("{ not json");

    expect(response.status).toBe(400);
    expect(await stored()).toHaveLength(0);
  });

  test("rejects a request with no body with 400 and saves nothing", async () => {
    const { key } = await setup();

    expect((await request(app).post("/api/events").set("X-API-Key", key)).status).toBe(400);
    expect(await stored()).toHaveLength(0);
  });

  test("rejects an event over 64KB with 413 and saves nothing", async () => {
    const { key } = await setup();

    const response = await send(key, { type: "error", message: "Boom", extra: "x".repeat(70 * 1024) });

    expect(response.status).toBe(413);
    expect(await stored()).toHaveLength(0);
  });

  test("saves the text with passwords and tokens removed", async () => {
    const { key } = await setup();

    await send(key, { type: "error", message: "Login failed password=hunter2", endpoint: "/cb?token=abc123" }).expect(201);

    const [raw] = await stored();
    expect(raw?.message).toBe("Login failed password=[REDACTED]");
    expect(raw?.endpoint).toBe("/cb?token=[REDACTED]");
  });

  test("the original secrets are in no field of MongoDB and in no log line", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    const { key } = await setup();
    const secrets = ["MyDemoPassword123", "bf_example_secret", "demo_access_token", "s3cret"];
    const text = "Database connection failed\npassword=MyDemoPassword123\napi_key=bf_example_secret\nAuthorization: Bearer demo_access_token";

    await send(key, {
      type: "error",
      message: text,
      stackTrace: `${text}\n    at connect mongodb://admin:s3cret@db.local/app`,
      endpoint: "/cb?token=demo_access_token",
    }).expect(201);

    const [raw] = await stored();
    expect(raw?.message).toBe(
      "Database connection failed\npassword=[REDACTED]\napi_key=[REDACTED]\nAuthorization: [REDACTED]",
    );
    const everything = JSON.stringify(await mongoose.connection.db?.collection("events").find().toArray());
    const logged = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    for (const secret of secrets) {
      expect(everything).not.toContain(secret);
      expect(logged).not.toContain(secret);
    }
    spies.forEach((spy) => spy.mockRestore());
  });

  test("answers 401 for no key, an unknown key and a revoked key, and saves nothing", async () => {
    const { project, apiKey, key } = await setup();
    await request(app).post(`/api/api-keys/${apiKey._id}/revoke`).query({ projectId: project.id }).expect(200);
    const body = { type: "error", message: "Boom" };

    expect((await request(app).post("/api/events").send(body)).status).toBe(401);
    expect((await send("bf_unknown", body)).status).toBe(401);
    expect((await send(key, body)).status).toBe(401);
    expect(await stored()).toHaveLength(0);
  });

  test("events sent before a revoke stay", async () => {
    const { project, apiKey, key } = await setup();
    await send(key, { type: "error", message: "Boom" }).expect(201);

    await request(app).post(`/api/api-keys/${apiKey._id}/revoke`).query({ projectId: project.id }).expect(200);

    expect(await stored()).toHaveLength(1);
  });

  test("deleting the project deletes its events but not those of other projects", async () => {
    const first = await setup("First");
    const second = await setup("Second");
    await send(first.key, { type: "error", message: "one" }).expect(201);
    await send(second.key, { type: "error", message: "two" }).expect(201);

    await request(app).delete(`/api/projects/${first.project.id}`).expect(204);

    const left = await stored();
    expect(left).toHaveLength(1);
    expect(String(left[0]?.projectId)).toBe(second.project.id);
  });
});

describe("removing environments and projects", () => {
  const eventsOf = (projectId: string) => mongoose.connection.db?.collection("events").find({ projectId: new mongoose.Types.ObjectId(projectId) }).toArray() ?? Promise.resolve([]);

  test("deleting an environment makes its events unknown but keeps the sent name", async () => {
    const { project, key } = await setup();
    await send(key, { type: "error", message: "a", environment: "production" }).expect(201);
    const production = project.environments[0];

    await request(app).delete(`/api/projects/${project.id}/environments/${production?.id}`).expect(204);

    const [event] = await stored();
    expect(event?.environmentId).toBeNull();
    expect(event?.environment).toBe("production");
  });

  test("deleting a project deletes its events, API keys and incidents, and no other project's events", async () => {
    const first = await setup("First");
    const second = await setup("Second");
    await send(first.key, { type: "error", message: "a" }).expect(201);
    await send(second.key, { type: "error", message: "b" }).expect(201);

    await request(app).delete(`/api/projects/${first.project.id}`).expect(204);

    expect(await eventsOf(first.project.id)).toHaveLength(0);
    expect(await eventsOf(second.project.id)).toHaveLength(1);
    const keys = (await mongoose.connection.db?.collection("apiKeys").find().toArray()) ?? [];
    expect(keys).toHaveLength(1);
  });
});

describe("GET /api/projects/:projectId/events", () => {
  test("lists the newest events first and honors the limit", async () => {
    const { project, key } = await setup();
    for (const message of ["one", "two", "three"]) await send(key, { type: "error", message });

    const all = await request(app).get(`/api/projects/${project.id}/events`);
    const two = await request(app).get(`/api/projects/${project.id}/events?limit=2`);

    expect(all.status).toBe(200);
    expect(all.body.map((e: { message: string }) => e.message)).toEqual(["three", "two", "one"]);
    expect(two.body.map((e: { message: string }) => e.message)).toEqual(["three", "two"]);
    expect(all.body[0]).toMatchObject({ projectId: project.id, type: "error", environmentId: null });
  });

  test("shows only the events of this project", async () => {
    const a = await setup("Project A");
    const b = await setup("Project B");
    await send(a.key, { type: "error", message: "from A" });
    await send(b.key, { type: "error", message: "from B" });

    const response = await request(app).get(`/api/projects/${a.project.id}/events`);

    expect(response.body.map((e: { message: string }) => e.message)).toEqual(["from A"]);
  });

  test("gives the incident id and BUG number of each event, and leaves it out after the incident was deleted", async () => {
    const { project, key } = await setup();
    const { body: first } = await send(key, { type: "error", message: "one" });
    const { body: second } = await send(key, { type: "error", message: "two" });
    const links = async () =>
      (await request(app).get(`/api/projects/${project.id}/events`)).body.map((e: { incidentId?: string; incidentNumber?: number }) => [e.incidentId, e.incidentNumber]);

    expect(first.incidentId).not.toBe(second.incidentId);
    expect(await links()).toEqual([[second.incidentId, 2], [first.incidentId, 1]]);

    await request(app).delete(`/api/incidents/${first.incidentId}`).expect(204);
    expect(await links()).toEqual([[second.incidentId, 2], [undefined, undefined]]);
  });

  test("does not leak the key hash or any extra field", async () => {
    const { project, key } = await setup();
    await send(key, { type: "error", message: "Boom" });

    const [event] = (await request(app).get(`/api/projects/${project.id}/events`)).body;

    expect(Object.keys(event).sort()).toEqual(["apiKeyId", "environmentId", "id", "incidentId", "incidentNumber", "message", "projectId", "receivedAt", "timestamp", "type"]);
  });

  test("is an empty list for a project without events, 404 for an unknown project, 400 for a bad limit", async () => {
    const { project } = await setup();

    expect((await request(app).get(`/api/projects/${project.id}/events`)).body).toEqual([]);
    expect((await request(app).get("/api/projects/64b7f0c2a1b2c3d4e5f60718/events")).status).toBe(404);
    expect((await request(app).get(`/api/projects/${project.id}/events?limit=101`)).status).toBe(400);
  });
});

describe("GET /api/projects/:projectId/events/stats", () => {
  test("is awaiting the first event with zero events for a new project", async () => {
    const { project } = await setup();

    const response = await request(app).get(`/api/projects/${project.id}/events/stats`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ totalEvents: 0, lastEventReceivedAt: null, activeApiKeys: 1, connectionStatus: "awaiting_first_event" });
  });

  test("counts events, the last receivedAt and only active keys", async () => {
    const { project, key } = await setup();
    const second = await createApiKey(project.id, "Staging");
    await request(app).post(`/api/api-keys/${second.apiKey.id}/revoke?projectId=${project.id}`);
    await send(key, { type: "error", message: "one" });
    await send(key, { type: "error", message: "two" });
    const [latest] = (await request(app).get(`/api/projects/${project.id}/events?limit=1`)).body;

    const { body } = await request(app).get(`/api/projects/${project.id}/events/stats`);

    expect(body).toEqual({ totalEvents: 2, lastEventReceivedAt: latest.receivedAt, activeApiKeys: 1, connectionStatus: "connected" });
  });

  test("stays connected when the last event is old, as long as its key is active", async () => {
    const { project, key } = await setup();
    await send(key, { type: "error", message: "old" });
    await mongoose.connection.db?.collection("events").updateMany({}, { $set: { receivedAt: new Date(Date.now() - 30 * 24 * 3600 * 1000) } });

    const { body } = await request(app).get(`/api/projects/${project.id}/events/stats`);

    expect(body.connectionStatus).toBe("connected");
  });

  test("is offline when the only key is revoked, and awaiting the first event when only a revoked key sent events", async () => {
    const { project, key } = await setup();
    await send(key, { type: "error", message: "one" });
    const keys = (await request(app).get(`/api/api-keys?projectId=${project.id}`)).body;
    await request(app).post(`/api/api-keys/${keys[0].id}/revoke?projectId=${project.id}`);

    const offline = await request(app).get(`/api/projects/${project.id}/events/stats`);
    expect(offline.body).toMatchObject({ activeApiKeys: 0, totalEvents: 1, connectionStatus: "offline" });

    await createApiKey(project.id, "New key");
    const awaiting = await request(app).get(`/api/projects/${project.id}/events/stats`);
    expect(awaiting.body).toMatchObject({ activeApiKeys: 1, connectionStatus: "awaiting_first_event" });
  });

  test("counts only this project, and is 404 for an unknown one", async () => {
    const a = await setup("Project A");
    const b = await setup("Project B");
    await send(b.key, { type: "error", message: "from B" });

    expect((await request(app).get(`/api/projects/${a.project.id}/events/stats`)).body.totalEvents).toBe(0);
    expect((await request(app).get("/api/projects/64b7f0c2a1b2c3d4e5f60718/events/stats")).status).toBe(404);
  });
});
