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

describe("POST /api/api-keys/:id/revoke", () => {
  const create = async (projectId: string, name: string) =>
    (await request(app).post("/api/api-keys").send({ projectId, name })).body as { id: string; key: string };
  const revoke = (projectId: string, id: string) => request(app).post(`/api/api-keys/${id}/revoke?projectId=${projectId}`);

  test("sets revokedAt, keeps the key in the database and leaves other keys alone", async () => {
    const project = await createProject();
    const target = await create(project.id, "Target");
    const other = await create(project.id, "Other");

    const response = await revoke(project.id, target.id);

    expect(response.status).toBe(200);
    expect(typeof response.body.revokedAt).toBe("string");
    expect(response.body).not.toHaveProperty("keyHash");
    const stored = await rawKeys();
    expect(stored).toHaveLength(2);
    expect(stored.find((k) => String(k._id) === target.id)?.revokedAt).toBeInstanceOf(Date);
    expect(stored.find((k) => String(k._id) === other.id)?.revokedAt).toBeUndefined();
  });

  test("a second revoke keeps the original date", async () => {
    const project = await createProject();
    const { id } = await create(project.id, "Target");

    const first = await revoke(project.id, id);
    const second = await revoke(project.id, id);

    expect(second.status).toBe(200);
    expect(second.body.revokedAt).toBe(first.body.revokedAt);
  });

  test("a key of another project gives 404 and stays active", async () => {
    const owner = await createProject({ name: "Owner" });
    const stranger = await createProject({ name: "Stranger" });
    const { id } = await create(owner.id, "Target");

    expect((await revoke(stranger.id, id)).status).toBe(404);
    expect((await rawKeys())[0]?.revokedAt).toBeUndefined();
  });

  test("an unknown key gives 404", async () => {
    const project = await createProject();
    expect((await revoke(project.id, MISSING_ID)).status).toBe(404);
  });

  test("the list shows revokedAt", async () => {
    const project = await createProject();
    const { id } = await create(project.id, "Target");
    await revoke(project.id, id);

    const list = await request(app).get(`/api/api-keys?projectId=${project.id}`);

    expect(list.body[0].revokedAt).toEqual(expect.any(String));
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

describe("using a key", () => {
  const create = async (projectId: string, name: string) =>
    (await request(app).post("/api/api-keys").send({ projectId, name })).body as { id: string; key: string };
  const verify = (key: string) => request(app).get("/api/api-keys/verify").set("Authorization", `Bearer ${key}`);

  test("an active key works, and its use is recorded", async () => {
    const project = await createProject();
    const { key, id } = await create(project.id, "CI");

    const response = await verify(key);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id, projectId: project.id, name: "CI" });
    expect((await rawKeys())[0]?.lastUsedAt).toBeInstanceOf(Date);
  });

  test("a new key has no lastUsedAt until it is used", async () => {
    const project = await createProject();
    const { key } = await create(project.id, "CI");

    const stored = (await rawKeys())[0];
    expect(stored?.lastUsedAt ?? null).toBeNull();

    // Listing keys is not a use of the key.
    await request(app).get(`/api/api-keys?projectId=${project.id}`);
    expect((await rawKeys())[0]?.lastUsedAt ?? null).toBeNull();

    await verify(key);
    expect((await rawKeys())[0]?.lastUsedAt).toBeInstanceOf(Date);
  });

  test("every authenticated use moves lastUsedAt forward, with either header", async () => {
    const project = await createProject();
    const { key } = await create(project.id, "CI");
    const usedAt = async () => ((await rawKeys())[0]?.lastUsedAt as Date).getTime();

    await verify(key);
    const first = await usedAt();
    await new Promise((resolve) => setTimeout(resolve, 20));
    await verify(key);
    const second = await usedAt();
    await new Promise((resolve) => setTimeout(resolve, 20));
    await request(app).get("/api/api-keys/verify").set("X-API-Key", key);
    const third = await usedAt();

    expect(second).toBeGreaterThan(first);
    expect(third).toBeGreaterThan(second);
  });

  test("after revoke the same key gets 401, and its history stays in the database", async () => {
    const project = await createProject();
    const { key, id } = await create(project.id, "CI");
    await verify(key);
    const usedAt = (await rawKeys())[0]?.lastUsedAt;

    expect((await request(app).post(`/api/api-keys/${id}/revoke?projectId=${project.id}`)).status).toBe(200);
    const rejected = await verify(key);
    const viaHeader = await request(app).get("/api/api-keys/verify").set("X-API-Key", key);

    expect(rejected.status).toBe(401);
    expect(rejected.body.error.code).toBe("INVALID_API_KEY");
    expect(viaHeader.status).toBe(401);
    const stored = await rawKeys();
    expect(stored).toHaveLength(1);
    expect(stored[0]?.revokedAt).toBeInstanceOf(Date);
    // The rejected tries did not count as use.
    expect(stored[0]?.lastUsedAt).toEqual(usedAt);
    expect(stored[0]?.name).toBe("CI");
  });

  test("revoking one key leaves another key of the project working", async () => {
    const project = await createProject();
    const first = await create(project.id, "First");
    const second = await create(project.id, "Second");

    await request(app).post(`/api/api-keys/${first.id}/revoke?projectId=${project.id}`);

    expect((await verify(first.key)).status).toBe(401);
    expect((await verify(second.key)).status).toBe(200);
  });

  test("the project comes from the key, not from the request", async () => {
    const project = await createProject();
    const other = await createProject({ name: "Other" });
    const { key } = await create(project.id, "CI");

    const response = await request(app)
      .get(`/api/api-keys/verify?projectId=${other.id}`)
      .set("Authorization", `Bearer ${key}`);

    expect(response.status).toBe(200);
    expect(response.body.projectId).toBe(project.id);
  });

  test.each([
    ["no key", undefined],
    ["a malformed Authorization header", "Basic abc"],
    ["an unknown key", "Bearer bf_notarealkey"],
  ])("%s gives 401", async (_label, authorization) => {
    const req = request(app).get("/api/api-keys/verify");
    expect((authorization ? await req.set("Authorization", authorization) : await req).status).toBe(401);
  });
});
