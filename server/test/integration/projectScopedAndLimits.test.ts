import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../../src/app";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import { MISSING_ID, createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

const setup = async (name: string) => {
  const project = await createProject({ name });
  const { apiKey, key } = await createApiKey(project.id, "Server");
  return { project, id: String(apiKey._id), key };
};
const revoke = (projectId: string, keyId: string) => request(app).post(`/api/projects/${projectId}/api-keys/${keyId}/revoke`);
const send = (key: string) => request(app).post("/api/events").set("X-API-Key", key).send({ type: "error", message: "Boom" });

describe("POST /api/projects/:projectId/api-keys/:keyId/revoke (the route the client uses)", () => {
  test("revokes the key in MongoDB, keeps it, and the key then gets 401", async () => {
    const { project, id, key } = await setup("Shop API");
    await send(key).expect(201);

    const response = await revoke(project.id, id);

    expect(response.status).toBe(200);
    expect(response.body.revokedAt).toBeTruthy();
    expect(response.body).not.toHaveProperty("keyHash");
    const raw = await mongoose.connection.db?.collection("apiKeys").findOne({ _id: new mongoose.Types.ObjectId(id) });
    expect(raw?.revokedAt).toBeTruthy();
    expect((await send(key)).status).toBe(401);
  });

  test("a second revoke answers 200 with the first date", async () => {
    const { project, id } = await setup("Shop API");
    const first = await revoke(project.id, id);
    const second = await revoke(project.id, id);
    expect(second.status).toBe(200);
    expect(second.body.revokedAt).toBe(first.body.revokedAt);
  });

  test("a key of another project gives 404 and stays active", async () => {
    const owner = await setup("Shop API");
    const other = await createProject({ name: "Other API" });

    expect((await revoke(other.id, owner.id)).status).toBe(404);
    expect((await send(owner.key)).status).toBe(201);
  });

  test("unknown ids give 404, bad ids give 400", async () => {
    const { project } = await setup("Shop API");
    expect((await revoke(project.id, MISSING_ID)).status).toBe(404);
    expect((await revoke(MISSING_ID, MISSING_ID)).status).toBe(404);
    expect((await revoke("nope", MISSING_ID)).status).toBe(400);
    expect((await revoke(project.id, "nope")).status).toBe(400);
  });
});

describe("rate limit on POST /api/events", () => {
  test("answers 429 in the API error shape after 100 events with one key, and the other key is not blocked", async () => {
    const first = await setup("Shop API");
    const second = await setup("Other API");

    for (let i = 0; i < 100; i++) await send(first.key).expect(201);
    const blocked = await send(first.key);

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBeTruthy();
    expect(Object.keys(blocked.body)).toEqual(["error"]);
    expect(await mongoose.connection.db?.collection("events").countDocuments({})).toBe(100);
    expect((await send(second.key)).status).toBe(201);
  });
});
