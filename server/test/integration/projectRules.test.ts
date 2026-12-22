import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../../src/app";
import { changeStatus, createIncident, createProject, MISSING_ID } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

describe("project validation", () => {
  const post = (body: object) => request(app).post("/api/projects").send({ name: "Shop API", description: "Orders", ...body });

  test.each<[string, object]>([
    ["a short name", { name: "a" }],
    ["a long name", { name: "x".repeat(61) }],
    ["a short description", { description: "x" }],
    ["a bad website", { websiteUrl: "ftp://example.com" }],
    ["an unknown icon", { icon: "rocket" }],
    ["an empty environment name", { environments: [{ name: "  " }] }],
    ["six environments", { environments: ["a", "b", "c", "d", "e", "f"].map((name) => ({ name })) }],
    ["too many technologies", { technologies: Array.from({ length: 50 }, (_, i) => `t${i}`) }],
  ])("rejects %s with 400", async (_name, body) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("rejects duplicate environment names in one project", async () => {
    const response = await post({ environments: [{ name: "Prod" }, { name: "prod" }] });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
  });

  test("an update needs a field and keeps the others", async () => {
    const project = await createProject();
    expect((await request(app).patch(`/api/projects/${project.id}`).send({})).status).toBe(400);
    const updated = await request(app).patch(`/api/projects/${project.id}`).send({ websiteUrl: "https://example.com" });
    expect(updated.body).toMatchObject({ name: "Shop API", websiteUrl: "https://example.com" });
  });

  test("an update cannot take another project's name", async () => {
    await createProject({ name: "Alpha" });
    const beta = await createProject({ name: "Beta" });
    expect((await request(app).patch(`/api/projects/${beta.id}`).send({ name: "alpha" })).status).toBe(409);
  });

  test("an update of an unknown project gives 404", async () => {
    expect((await request(app).patch(`/api/projects/${MISSING_ID}`).send({ name: "Zed" })).status).toBe(404);
    expect((await request(app).delete(`/api/projects/${MISSING_ID}`)).status).toBe(404);
  });
});

describe("environment management", () => {
  test("a project update keeps the ids of environments that are sent with their id", async () => {
    const project = await createProject({ environments: [{ name: "Production" }, { name: "Staging" }] });
    const [prod, staging] = project.environments;
    const updated = await request(app)
      .patch(`/api/projects/${project.id}`)
      .send({ environments: [{ id: prod?.id, name: "Live" }, { name: "QA" }] });
    expect(updated.status).toBe(200);
    const envs = updated.body.environments as { id: string; name: string }[];
    expect(envs.map((e) => e.name)).toEqual(["Live", "QA"]);
    expect(envs[0]?.id).toBe(prod?.id);
    expect(envs.some((e) => e.id === staging?.id)).toBe(false);
  });

  test("a rename to a name already used gives 409, and to itself in another case works", async () => {
    const project = await createProject({ environments: [{ name: "Production" }, { name: "Staging" }] });
    const [prod, staging] = project.environments;
    const base = `/api/projects/${project.id}/environments`;
    expect((await request(app).patch(`${base}/${staging?.id}`).send({ name: "production" })).status).toBe(409);
    expect((await request(app).patch(`${base}/${prod?.id}`).send({ name: "PRODUCTION" })).status).toBe(200);
  });

  test("unknown project or environment gives 404, bad ids and names give 400", async () => {
    const project = await createProject();
    const base = `/api/projects/${project.id}/environments`;
    expect((await request(app).get(`/api/projects/${MISSING_ID}/environments`)).status).toBe(404);
    expect((await request(app).post(`/api/projects/${MISSING_ID}/environments`).send({ name: "X" })).status).toBe(404);
    expect((await request(app).patch(`${base}/${MISSING_ID}`).send({ name: "X" })).status).toBe(404);
    expect((await request(app).patch(`${base}/nope`).send({ name: "X" })).status).toBe(400);
    expect((await request(app).post(base).send({ name: "   " })).status).toBe(400);
    expect((await request(app).post(base).send({ name: "x".repeat(200) })).status).toBe(400);
  });

  test("renaming an environment keeps it on its incidents", async () => {
    const project = await createProject();
    const env = project.environments[0];
    const incident = await createIncident(project.id, { environmentId: env?.id });
    await request(app).patch(`/api/projects/${project.id}/environments/${env?.id}`).send({ name: "Live" });
    expect((await request(app).get(`/api/incidents/${incident.id}`)).body.environmentId).toBe(env?.id);
  });

  test("deleting an environment leaves the updatedAt of its incidents alone and spares the others", async () => {
    const project = await createProject({ environments: [{ name: "Production" }, { name: "Staging" }] });
    const [prod, staging] = project.environments;
    const hit = await createIncident(project.id, { environmentId: prod?.id });
    const spared = await createIncident(project.id, { environmentId: staging?.id });

    await request(app).delete(`/api/projects/${project.id}/environments/${prod?.id}`);

    const after = (await request(app).get(`/api/incidents/${hit.id}`)).body;
    expect(after.environmentId).toBeNull();
    expect(after.updatedAt).toBe(hit.updatedAt);
    expect((await request(app).get(`/api/incidents/${spared.id}`)).body.environmentId).toBe(staging?.id);
  });
});

describe("deleting a project", () => {
  test("removes every incident of it, whatever the status, and the count drops to zero", async () => {
    const project = await createProject();
    const ids: string[] = [];
    for (const status of ["open", "investigating", "resolved"] as const) {
      const incident = await createIncident(project.id, { title: `Bug ${status}` });
      if (status !== "open") await changeStatus(incident.id, { status });
      ids.push(incident.id);
    }
    expect((await request(app).get("/api/incidents").query({ projectId: project.id })).body).toHaveLength(3);

    expect((await request(app).delete(`/api/projects/${project.id}`)).status).toBe(204);

    for (const id of ids) expect((await request(app).get(`/api/incidents/${id}`)).status).toBe(404);
    expect((await request(app).get("/api/incidents").query({ projectId: project.id })).body).toEqual([]);
  });

  test("leaves the other projects, their environments and incidents untouched", async () => {
    const doomed = await createProject({ name: "Doomed" });
    const kept = await createProject({ name: "Kept" });
    await createIncident(doomed.id);
    const keptIncident = await createIncident(kept.id, { environmentId: kept.environments[0]?.id });

    await request(app).delete(`/api/projects/${doomed.id}`);

    expect((await request(app).get(`/api/projects/${kept.id}`)).body.environments).toHaveLength(1);
    const incident = (await request(app).get(`/api/incidents/${keptIncident.id}`)).body;
    expect(incident.environmentId).toBe(kept.environments[0]?.id);
  });

  test("a second delete gives 404, and a project with the same name can be created again with BUG numbers from 1", async () => {
    const project = await createProject();
    await createIncident(project.id);
    await request(app).delete(`/api/projects/${project.id}`);
    expect((await request(app).delete(`/api/projects/${project.id}`)).status).toBe(404);

    const again = await createProject();
    expect((await createIncident(again.id)).number).toBe(1);
  });

  test("creating an incident for a deleted project gives 404", async () => {
    const project = await createProject();
    await request(app).delete(`/api/projects/${project.id}`);
    const response = await request(app).post("/api/incidents").send({
      projectId: project.id, title: "Late bug", description: "Too late", category: "Logic", severity: "Low",
    });
    expect(response.status).toBe(404);
  });
});

describe("error handling", () => {
  test("every error has the shape { error: { code, message } }", async () => {
    const responses = [
      await request(app).get("/api/nothing"),
      await request(app).get("/api/projects/nope"),
      await request(app).get(`/api/projects/${MISSING_ID}`),
      await request(app).post("/api/projects").send({ name: "a" }),
    ];
    for (const response of responses) {
      expect(response.body.error.code).toEqual(expect.any(String));
      expect(response.body.error.message).toEqual(expect.any(String));
    }
    expect(responses.map((r) => r.body.error.code)).toEqual(["NOT_FOUND", "VALIDATION_ERROR", "NOT_FOUND", "VALIDATION_ERROR"]);
  });

  test("a malformed JSON body gives 400 and leaks no internals", async () => {
    const response = await request(app).post("/api/projects").set("Content-Type", "application/json").send("{ not json");
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("BAD_REQUEST");
    expect(JSON.stringify(response.body)).not.toMatch(/stack|node_modules|SyntaxError/);
  });

  test("an oversized body gives 413", async () => {
    const response = await request(app).post("/api/projects").send({ name: "Big", description: "x".repeat(300_000) });
    expect(response.status).toBe(413);
  });

  test("a validation error names the field and never echoes the value", async () => {
    const response = await request(app).post("/api/projects").send({ name: "a", description: "secret-value-123" });
    expect(response.body.error.details.some((d: { field: string }) => d.field === "body.name")).toBe(true);
    expect(JSON.stringify(response.body)).not.toContain("secret-value-123");
  });

  test("unknown methods and routes give 404 in the same shape", async () => {
    const response = await request(app).put("/api/projects");
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
