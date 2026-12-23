import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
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
    expect(response.body).toMatchObject({
      projectId: project.id, apiKeyId: String(apiKey._id), type: "error", message: "Connection failed", environmentId: null,
    });
    const [raw] = await stored();
    expect(String(raw?._id)).toBe(response.body.id);
    expect(String(raw?.projectId)).toBe(project.id);
    expect(raw?.receivedAt).toBeInstanceOf(Date);
    expect(raw?.timestamp).toBeInstanceOf(Date);
  });

  test("links the environment by name, in any letter case", async () => {
    const { project, key } = await setup();

    const response = await send(key, { type: "error", message: "Boom", environment: "production" });
    const unknown = await send(key, { type: "error", message: "Boom", environment: "staging" });

    expect(response.body.environmentId).toBe(project.environments[0]?.id);
    expect(response.body.environment).toBe("production");
    expect(unknown.status).toBe(201);
    expect(unknown.body.environmentId).toBeNull();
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
    expect(response.body).toMatchObject(body);
  });

  test("a body cannot choose the project or the key", async () => {
    const first = await setup("First");
    const second = await setup("Second");

    const response = await send(first.key, {
      type: "error", message: "Boom", projectId: second.project.id, apiKeyId: String(second.apiKey._id),
    });

    expect(response.body.projectId).toBe(first.project.id);
    expect(response.body.apiKeyId).toBe(String(first.apiKey._id));
  });

  test("rejects bad input with 400 and saves nothing", async () => {
    const { key } = await setup();

    const response = await send(key, { type: "warning" });

    expect(response.status).toBe(400);
    expect(await stored()).toHaveLength(0);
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
