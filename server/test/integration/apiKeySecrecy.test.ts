import request from "supertest";
import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { createApiKey, hashApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import app from "../../src/app";
import { createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

describe("api key secrecy", () => {
  test("the full key is not in MongoDB, only its hash and prefix", async () => {
    const project = await createProject();
    const { key } = await createApiKey(project.id, "Production server");

    // Read the raw documents of every collection, as MongoDB stores them.
    const collections = (await mongoose.connection.db?.collections()) ?? [];
    const stored = JSON.stringify(
      (await Promise.all(collections.map((collection) => collection.find().toArray()))).flat(),
    );
    expect(stored).not.toContain(key);

    const [raw] = (await mongoose.connection.db?.collection("apiKeys").find().toArray()) ?? [];
    expect(raw).toMatchObject({ keyHash: hashApiKey(key), keyPrefix: key.slice(0, 8) });
    expect(Object.keys(raw ?? {}).sort()).toEqual(
      ["__v", "_id", "createdAt", "keyHash", "keyPrefix", "name", "projectId"].sort(),
    );
  });

  test("the full key is not written to the logs", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    const project = await createProject();
    const { key } = await createApiKey(project.id, "Production server");
    // A failing save must not log the key either.
    await createApiKey(project.id, "x").catch((error: unknown) => console.error(error));

    const logged = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    expect(logged).not.toContain(key);
    spies.forEach((spy) => spy.mockRestore());
  });
});

describe("GET /api/api-keys", () => {
  test("lists only the keys of the project, newest first, without keyHash or the full key", async () => {
    const project = await createProject();
    const other = await createProject({ name: "Other" });
    const first = await createApiKey(project.id, "First");
    const second = await createApiKey(project.id, "Second");
    await createApiKey(other.id, "Foreign");

    const response = await request(app).get(`/api/api-keys?projectId=${project.id}`);

    expect(response.status).toBe(200);
    expect(response.body.map((k: { name: string }) => k.name)).toEqual(["Second", "First"]);
    for (const item of response.body) {
      expect(Object.keys(item).sort()).toEqual(["createdAt", "id", "keyPrefix", "name", "projectId"]);
    }
    const text = JSON.stringify(response.body);
    expect(text).not.toContain("keyHash");
    expect(text).not.toContain(first.key);
    expect(text).not.toContain(second.key);
    expect(text).not.toContain(hashApiKey(first.key));
  });

  test("returns an empty list for a project without keys and 404 for an unknown project", async () => {
    const project = await createProject();
    expect((await request(app).get(`/api/api-keys?projectId=${project.id}`)).body).toEqual([]);
    expect((await request(app).get("/api/api-keys?projectId=64b7f0c2a1b2c3d4e5f60718")).status).toBe(404);
  });
});
