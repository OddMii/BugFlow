import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../../src/app";
import { hashApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import { MISSING_ID, createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

const rawKeys = async () => (await mongoose.connection.db?.collection("apiKeys").find().toArray()) ?? [];

describe("POST /api/api-keys", () => {
  test("returns the full key once, and MongoDB keeps only the hash and the metadata", async () => {
    const project = await createProject();

    const response = await request(app).post("/api/api-keys").send({ projectId: project.id, name: "  Production server  " });

    expect(response.status).toBe(201);
    const { key, ...publicData } = response.body as { key: string } & Record<string, unknown>;
    expect(key).toMatch(/^bf_[A-Za-z0-9_-]{43}$/);
    // The answer has the public data and no hash.
    expect(Object.keys(publicData).sort()).toEqual(["createdAt", "id", "keyPrefix", "name", "projectId"]);
    expect(publicData).toMatchObject({ projectId: project.id, name: "Production server", keyPrefix: key.slice(0, 8) });
    expect(JSON.stringify(response.body)).not.toContain(hashApiKey(key));

    // What MongoDB holds: the hash, the prefix and the metadata. Never the key.
    const stored = await rawKeys();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ keyHash: hashApiKey(key), keyPrefix: key.slice(0, 8), name: "Production server" });
    expect(String(stored[0]?.projectId)).toBe(project.id);
    expect(JSON.stringify(stored)).not.toContain(key);
  });

  test("two keys for one project are different", async () => {
    const project = await createProject();
    const first = await request(app).post("/api/api-keys").send({ projectId: project.id, name: "One" });
    const second = await request(app).post("/api/api-keys").send({ projectId: project.id, name: "Two" });

    expect(first.body.key).not.toBe(second.body.key);
    expect(await rawKeys()).toHaveLength(2);
  });

  test("an unknown project gives 404 and saves nothing", async () => {
    const response = await request(app).post("/api/api-keys").send({ projectId: MISSING_ID, name: "CI" });

    expect(response.status).toBe(404);
    expect(await rawKeys()).toHaveLength(0);
  });

  test.each([
    ["a one-letter name", { name: "a" }],
    ["a blank name", { name: "   " }],
    ["a 51-letter name", { name: "x".repeat(51) }],
    ["no name", {}],
  ])("%s gives 400 and saves nothing", async (_label, body) => {
    const project = await createProject();

    const response = await request(app).post("/api/api-keys").send({ projectId: project.id, ...body });

    expect(response.status).toBe(400);
    expect(JSON.stringify(response.body)).not.toContain("bf_");
    expect(await rawKeys()).toHaveLength(0);
  });

  test("a bad project id gives 400", async () => {
    const response = await request(app).post("/api/api-keys").send({ projectId: "123", name: "CI" });

    expect(response.status).toBe(400);
  });
});

describe("deleting a project", () => {
  test("deletes its API keys and keeps the keys of other projects", async () => {
    const doomed = await createProject({ name: "Doomed" });
    const kept = await createProject({ name: "Kept" });
    await request(app).post("/api/api-keys").send({ projectId: doomed.id, name: "Doomed key" });
    await request(app).post("/api/api-keys").send({ projectId: doomed.id, name: "Doomed key 2" });
    await request(app).post("/api/api-keys").send({ projectId: kept.id, name: "Kept key" });

    expect((await request(app).delete(`/api/projects/${doomed.id}`)).status).toBe(204);

    const left = await rawKeys();
    expect(left).toHaveLength(1);
    expect(left[0]?.name).toBe("Kept key");
  });

  test("a failed delete (unknown project) removes no keys", async () => {
    const project = await createProject();
    await request(app).post("/api/api-keys").send({ projectId: project.id, name: "CI" });

    expect((await request(app).delete(`/api/projects/${MISSING_ID}`)).status).toBe(404);

    expect(await rawKeys()).toHaveLength(1);
  });
});
