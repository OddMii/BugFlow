import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../../src/app";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

const createProject = async (overrides: object = {}) => {
  const response = await request(app)
    .post("/api/projects")
    .send({ name: "Shop API", description: "Orders", environments: [{ name: "Production" }], ...overrides });
  expect(response.status).toBe(201);
  return response.body as { id: string; environments: { id: string; name: string }[] };
};

const incidentBody = (projectId: string, overrides: object = {}) => ({
  projectId, title: "Checkout fails", description: "Pay button does nothing", category: "Logic", severity: "High", ...overrides,
});

const createIncident = async (projectId: string, overrides: object = {}) => {
  const response = await request(app).post("/api/incidents").send(incidentBody(projectId, overrides));
  expect(response.status).toBe(201);
  return response.body as { id: string; number: number; status: string };
};

describe("projects", () => {
  test("creates, reads, updates and deletes a project", async () => {
    const project = await createProject();

    const got = await request(app).get(`/api/projects/${project.id}`);
    expect(got.status).toBe(200);
    expect(got.body.name).toBe("Shop API");

    const patched = await request(app).patch(`/api/projects/${project.id}`).send({ description: "New text" });
    expect(patched.status).toBe(200);
    expect(patched.body.description).toBe("New text");
    expect(patched.body.name).toBe("Shop API");

    expect((await request(app).delete(`/api/projects/${project.id}`)).status).toBe(204);
    expect((await request(app).get(`/api/projects/${project.id}`)).status).toBe(404);
  });

  test("rejects invalid data with a 400 and field names", async () => {
    const response = await request(app).post("/api/projects").send({ name: "a" });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBeDefined();
  });

  test("a name is unique without case", async () => {
    await createProject();
    const response = await request(app).post("/api/projects").send({ name: "shop api", description: "Other" });
    expect(response.status).toBe(409);
  });

  test("searches by name and sorts", async () => {
    await createProject({ name: "Alpha" });
    await createProject({ name: "Beta" });
    const found = await request(app).get("/api/projects").query({ search: "alp" });
    expect(found.body.map((p: { name: string }) => p.name)).toEqual(["Alpha"]);
    const sorted = await request(app).get("/api/projects").query({ sort: "name-desc" });
    expect(sorted.body.map((p: { name: string }) => p.name)).toEqual(["Beta", "Alpha"]);
  });

  test("an unknown id gives 404 and a bad id gives 400", async () => {
    expect((await request(app).get("/api/projects/64b7f0c2a1b2c3d4e5f60718")).status).toBe(404);
    expect((await request(app).get("/api/projects/nope")).status).toBe(400);
  });

  test("manages environments: add, rename, duplicate, limit, delete", async () => {
    const project = await createProject();
    const base = `/api/projects/${project.id}/environments`;

    const added = await request(app).post(base).send({ name: "Staging" });
    expect(added.status).toBe(201);

    expect((await request(app).post(base).send({ name: "staging" })).status).toBe(409);

    const stagingId = project.environments[0]?.id;
    const renamed = await request(app).patch(`${base}/${stagingId}`).send({ name: "Prod" });
    expect(renamed.status).toBe(200);
    const list = await request(app).get(base);
    expect(list.body.map((e: { name: string }) => e.name).sort()).toEqual(["Prod", "Staging"]);
    expect(list.body.find((e: { name: string }) => e.name === "Prod").id).toBe(stagingId);

    for (const name of ["E3", "E4", "E5"]) expect((await request(app).post(base).send({ name })).status).toBe(201);
    expect((await request(app).post(base).send({ name: "E6" })).status).toBe(409);

    expect((await request(app).delete(`${base}/${stagingId}`)).status).toBe(204);
    expect((await request(app).delete(`${base}/${stagingId}`)).status).toBe(404);
  });
});

describe("incidents", () => {
  test("creates incidents with growing BUG numbers, status open and source manual", async () => {
    const project = await createProject();
    const first = await request(app).post("/api/incidents").send(incidentBody(project.id));
    const second = await request(app).post("/api/incidents").send(incidentBody(project.id, { title: "Second bug" }));
    expect(first.body).toMatchObject({ number: 1, status: "open", source: "manual", projectId: project.id });
    expect(second.body.number).toBe(2);
  });

  test("ignores status, number and source sent by the client", async () => {
    const project = await createProject();
    const response = await request(app)
      .post("/api/incidents")
      .send(incidentBody(project.id, { status: "resolved", number: 99, source: "ai" }));
    expect(response.body).toMatchObject({ number: 1, status: "open", source: "manual" });
  });

  test("rejects invalid data, an unknown project and a foreign environment", async () => {
    const project = await createProject();
    expect((await request(app).post("/api/incidents").send(incidentBody(project.id, { title: "x" }))).status).toBe(400);
    expect((await request(app).post("/api/incidents").send(incidentBody("64b7f0c2a1b2c3d4e5f60718"))).status).toBe(404);
    const response = await request(app)
      .post("/api/incidents")
      .send(incidentBody(project.id, { environmentId: "64b7f0c2a1b2c3d4e5f60718" }));
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
  });

  test("accepts an environment of the project", async () => {
    const project = await createProject();
    const environmentId = project.environments[0]?.id;
    const incident = await request(app).post("/api/incidents").send(incidentBody(project.id, { environmentId }));
    expect(incident.status).toBe(201);
    expect(incident.body.environmentId).toBe(environmentId);
  });

  test("lists by project with filters and sorting", async () => {
    const project = await createProject();
    const other = await createProject({ name: "Other" });
    await createIncident(project.id, { title: "Login broken", severity: "Low" });
    await createIncident(project.id, { title: "Checkout slow", severity: "Critical", category: "Performance" });
    await createIncident(other.id, { title: "Elsewhere" });

    const all = await request(app).get("/api/incidents").query({ projectId: project.id });
    expect(all.body).toHaveLength(2);

    const bySearch = await request(app).get("/api/incidents").query({ projectId: project.id, search: "login" });
    expect(bySearch.body.map((i: { title: string }) => i.title)).toEqual(["Login broken"]);

    const bySeverity = await request(app).get("/api/incidents").query({ projectId: project.id, sort: "severity-desc" });
    expect(bySeverity.body.map((i: { severity: string }) => i.severity)).toEqual(["Critical", "Low"]);

    const unknownEnv = await request(app).get("/api/incidents").query({ projectId: project.id, environment: "unknown" });
    expect(unknownEnv.body).toHaveLength(2);

    expect((await request(app).get("/api/incidents")).status).toBe(400);
  });

  test("edits fields but never the project, number, status or source", async () => {
    const project = await createProject();
    const incident = await createIncident(project.id);
    const response = await request(app)
      .patch(`/api/incidents/${incident.id}`)
      .send({ title: "Renamed", status: "resolved", number: 7 });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ title: "Renamed", status: "open", number: 1 });
  });

  test("does not reuse a deleted BUG number", async () => {
    const project = await createProject();
    const first = await createIncident(project.id);
    await request(app).delete(`/api/incidents/${first.id}`);
    expect((await createIncident(project.id)).number).toBe(2);
  });

  test("an unknown incident gives 404", async () => {
    const id = "64b7f0c2a1b2c3d4e5f60718";
    expect((await request(app).get(`/api/incidents/${id}`)).status).toBe(404);
    expect((await request(app).delete(`/api/incidents/${id}`)).status).toBe(404);
  });
});

describe("incident status changes", () => {
  test("records history for investigating, resolved and reopened", async () => {
    const project = await createProject();
    const { id } = await createIncident(project.id);
    const url = `/api/incidents/${id}/status`;

    const investigating = await request(app).post(url).send({ status: "investigating" });
    expect(investigating.status).toBe(200);
    expect(investigating.body.status).toBe("investigating");

    const resolved = await request(app).post(url).send({ status: "resolved", resolutionNote: "Fixed" });
    expect(resolved.body).toMatchObject({ status: "resolved", resolutionNote: "Fixed" });
    expect(resolved.body.resolvedAt).toBeDefined();

    const reopened = await request(app).post(url).send({ status: "open" });
    expect(reopened.body.status).toBe("open");
    expect(reopened.body.resolvedAt).toBeUndefined();
    expect(reopened.body.resolutionNote).toBeUndefined();

    expect(reopened.body.statusHistory.map((h: { newStatus: string }) => h.newStatus)).toEqual([
      "investigating", "resolved", "open",
    ]);
    expect(reopened.body.statusHistory[1].note).toBe("Fixed");
    expect(reopened.body.statusHistory.every((h: { triggeredBy?: string }) => h.triggeredBy === "user")).toBe(true);
  });

  test("refuses a forbidden change and a note without resolving", async () => {
    const project = await createProject();
    const { id } = await createIncident(project.id);
    const url = `/api/incidents/${id}/status`;
    expect((await request(app).post(url).send({ status: "open" })).status).toBe(409);
    expect((await request(app).post(url).send({ status: "investigating", resolutionNote: "x" })).status).toBe(400);
  });

  test("a resolved incident cannot be edited", async () => {
    const project = await createProject();
    const { id } = await createIncident(project.id);
    await request(app).post(`/api/incidents/${id}/status`).send({ status: "resolved" });
    expect((await request(app).patch(`/api/incidents/${id}`).send({ title: "Nope" })).status).toBe(409);
  });
});

describe("links between projects and incidents", () => {
  test("deleting a project deletes its incidents only", async () => {
    const project = await createProject();
    const other = await createProject({ name: "Other" });
    const doomed = await createIncident(project.id);
    const kept = await createIncident(other.id);

    expect((await request(app).delete(`/api/projects/${project.id}`)).status).toBe(204);

    expect((await request(app).get(`/api/incidents/${doomed.id}`)).status).toBe(404);
    expect((await request(app).get(`/api/incidents/${kept.id}`)).status).toBe(200);
  });

  test("deleting an environment makes it unknown in its incidents", async () => {
    const project = await createProject();
    const environmentId = project.environments[0]?.id as string;
    const incident = await createIncident(project.id, { environmentId });

    await request(app).delete(`/api/projects/${project.id}/environments/${environmentId}`);

    const after = await request(app).get(`/api/incidents/${incident.id}`);
    expect(after.body.environmentId).toBeNull();
  });

  test("removing an environment through a project update does the same", async () => {
    const project = await createProject();
    const environmentId = project.environments[0]?.id as string;
    const incident = await createIncident(project.id, { environmentId });

    await request(app).patch(`/api/projects/${project.id}`).send({ environments: [] });

    expect((await request(app).get(`/api/incidents/${incident.id}`)).body.environmentId).toBeNull();
  });
});

test("health and unknown routes", async () => {
  expect((await request(app).get("/api/health")).status).toBe(200);
  const missing = await request(app).get("/api/nothing");
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe("NOT_FOUND");
});
