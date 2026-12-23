import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import app from "../../src/app";
import { hashApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import { createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

// One place that checks what the browser may receive from the API key and error routes.
test("no answer leaks the hash, the key after creation, database credentials or a stack trace", async () => {
  const project = await createProject();
  const created = await request(app).post("/api/api-keys").send({ projectId: project.id, name: "CI" });
  const { key, id } = created.body as { key: string; id: string };
  const hash = hashApiKey(key);

  // The full key is allowed only in the answer to the creation.
  expect(created.body.key).toBe(key);
  const later = [
    await request(app).get(`/api/api-keys?projectId=${project.id}`),
    await request(app).get("/api/api-keys/verify").set("x-api-key", key),
    await request(app).post("/api/events").set("x-api-key", key).send({ type: "error", message: "boom" }),
    await request(app).get(`/api/projects/${project.id}/events`),
    await request(app).get(`/api/projects/${project.id}/events/stats`),
    await request(app).post(`/api/api-keys/${id}/revoke?projectId=${project.id}`),
    await request(app).get(`/api/api-keys?projectId=${project.id}`),
  ];
  for (const response of later) {
    expect(response.status).toBeLessThan(300);
    expect(response.text).not.toContain(key);
  }
  expect(later[0]?.body[0]).not.toHaveProperty("key");

  const everything = [created, ...later];
  const failures = [
    await request(app).get("/api/api-keys/verify").set("x-api-key", key), // revoked
    await request(app).get("/api/api-keys?projectId=not-an-id"),
    await request(app).get("/api/nothing-here"),
    await request(app).post("/api/projects").set("Content-Type", "application/json").send("{bad json"),
  ];
  for (const response of failures) {
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(Object.keys(response.body)).toEqual(["error"]);
  }
  everything.push(...failures);

  const uri = process.env.MONGODB_URI_TEST ?? "mongodb://127.0.0.1:27017/bugflow_test";
  for (const response of everything) {
    expect(response.text).not.toContain(hash);
    expect(response.text).not.toContain("keyHash");
    expect(response.text).not.toMatch(/mongodb(\+srv)?:\/\//);
    expect(response.text).not.toContain(uri);
    expect(response.text).not.toMatch(/node_modules|\sat\s.+\(.+:\d+:\d+\)|\.ts:\d+/);
  }
});

