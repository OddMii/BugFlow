import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../../src/app";
import { changeStatus, createIncident, createProject, incidentBody, MISSING_ID } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

type Status = "open" | "investigating" | "resolved";
type Change = { previousStatus: Status; newStatus: Status; changedAt: string; note?: string };

// Brings a fresh incident to the given status through allowed changes only.
const incidentIn = async (status: Status) => {
  const project = await createProject();
  const incident = await createIncident(project.id);
  if (status === "investigating") await changeStatus(incident.id, { status });
  if (status === "resolved") await changeStatus(incident.id, { status });
  return incident;
};

describe("status transitions", () => {
  test.each<[Status, Status]>([
    ["open", "investigating"],
    ["open", "resolved"],
    ["investigating", "open"],
    ["investigating", "resolved"],
    ["resolved", "open"],
  ])("allows %s -> %s", async (from, to) => {
    const incident = await incidentIn(from);
    const response = await changeStatus(incident.id, { status: to });
    expect(response.status).toBe(200);
    expect(response.body.status).toBe(to);
  });

  test.each<[Status, Status]>([
    ["open", "open"],
    ["investigating", "investigating"],
    ["resolved", "resolved"],
    ["resolved", "investigating"],
  ])("refuses %s -> %s with 409 and changes nothing", async (from, to) => {
    const incident = await incidentIn(from);
    const before = (await request(app).get(`/api/incidents/${incident.id}`)).body;

    const response = await changeStatus(incident.id, { status: to });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("CONFLICT");
    expect((await request(app).get(`/api/incidents/${incident.id}`)).body).toEqual(before);
  });

  test("rejects an unknown status and a missing one", async () => {
    const incident = await incidentIn("open");
    expect((await changeStatus(incident.id, { status: "closed" })).status).toBe(400);
    expect((await changeStatus(incident.id, {})).status).toBe(400);
  });

  test("an unknown incident gives 404 and a bad id gives 400", async () => {
    expect((await changeStatus(MISSING_ID, { status: "investigating" })).status).toBe(404);
    expect((await changeStatus("nope", { status: "investigating" })).status).toBe(400);
  });

  test("a note is allowed only with resolved and has a length limit", async () => {
    const incident = await incidentIn("open");
    expect((await changeStatus(incident.id, { status: "investigating", resolutionNote: "x" })).status).toBe(400);
    expect((await changeStatus(incident.id, { status: "resolved", resolutionNote: "x".repeat(501) })).status).toBe(400);
    expect((await changeStatus(incident.id, { status: "resolved", resolutionNote: "x".repeat(500) })).status).toBe(200);
  });
});

describe("status history", () => {
  test("a new incident has no history", async () => {
    const incident = await incidentIn("open");
    const body = (await request(app).get(`/api/incidents/${incident.id}`)).body;
    expect(body.statusHistory ?? []).toEqual([]);
  });

  test("each change adds a record with both statuses and a date, and earlier records stay as they were", async () => {
    const incident = await incidentIn("open");
    const first = await changeStatus(incident.id, { status: "investigating" });
    const firstRecord = first.body.statusHistory[0] as Change;

    const second = await changeStatus(incident.id, { status: "resolved", resolutionNote: "Fixed" });
    const history = second.body.statusHistory as Change[];

    expect(history).toHaveLength(2);
    expect(history[0]).toEqual(firstRecord);
    expect(firstRecord).toMatchObject({ previousStatus: "open", newStatus: "investigating" });
    expect(history[1]).toMatchObject({ previousStatus: "investigating", newStatus: "resolved", note: "Fixed" });
    expect(Number.isNaN(Date.parse(history[1]?.changedAt ?? ""))).toBe(false);
    expect(history.every((record) => "id" in record)).toBe(true);
  });

  test("a refused change adds no record", async () => {
    const incident = await incidentIn("open");
    await changeStatus(incident.id, { status: "open" });
    const body = (await request(app).get(`/api/incidents/${incident.id}`)).body;
    expect(body.statusHistory ?? []).toHaveLength(0);
  });

  test("an edit adds no record", async () => {
    const incident = await incidentIn("investigating");
    const after = await request(app).patch(`/api/incidents/${incident.id}`).send({ title: "Renamed" });
    expect(after.body.statusHistory).toHaveLength(1);
  });

  test("the history survives resolve, reopen and resolve again", async () => {
    const incident = await incidentIn("open");
    await changeStatus(incident.id, { status: "resolved", resolutionNote: "First" });
    await changeStatus(incident.id, { status: "open" });
    const last = await changeStatus(incident.id, { status: "resolved", resolutionNote: "Second" });
    const history = last.body.statusHistory as Change[];
    expect(history.map((r) => [r.newStatus, r.note])).toEqual([
      ["resolved", "First"], ["open", undefined], ["resolved", "Second"],
    ]);
    expect(last.body.resolutionNote).toBe("Second");
  });
});

describe("reopening resets the resolution", () => {
  test("clears resolvedAt and the note, and a later resolve without a note has none", async () => {
    const incident = await incidentIn("open");
    const resolved = await changeStatus(incident.id, { status: "resolved", resolutionNote: "Fixed" });
    expect(resolved.body.resolvedAt).toBeDefined();

    const reopened = await changeStatus(incident.id, { status: "open" });
    expect(reopened.body.resolvedAt).toBeUndefined();
    expect(reopened.body.resolutionNote).toBeUndefined();
    const stored = (await request(app).get(`/api/incidents/${incident.id}`)).body;
    expect(stored.resolvedAt).toBeUndefined();
    expect(stored.resolutionNote).toBeUndefined();

    const again = await changeStatus(incident.id, { status: "resolved" });
    expect(again.body.resolutionNote).toBeUndefined();
    expect(again.body.resolvedAt).toBeDefined();
  });

  test("a reopened incident can be edited again", async () => {
    const incident = await incidentIn("resolved");
    await changeStatus(incident.id, { status: "open" });
    expect((await request(app).patch(`/api/incidents/${incident.id}`).send({ title: "Edited" })).status).toBe(200);
  });
});

describe("incident validation", () => {
  const post = (projectId: string, overrides: object) => request(app).post("/api/incidents").send(incidentBody(projectId, overrides));

  test.each<[string, object]>([
    ["a short title", { title: "x" }],
    ["a long title", { title: "x".repeat(121) }],
    ["a short description", { description: "x" }],
    ["a long description", { description: "x".repeat(2001) }],
    ["an unknown category", { category: "Nope" }],
    ["an unknown severity", { severity: "Huge" }],
    ["a bad affected URL", { affectedUrl: "not a url" }],
    ["long steps", { stepsToReproduce: "x".repeat(2001) }],
    ["a long expected behavior", { expectedBehavior: "x".repeat(1001) }],
    ["a bad environment id", { environmentId: "nope" }],
  ])("rejects %s with 400", async (_name, overrides) => {
    const project = await createProject();
    const response = await post(project.id, overrides);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details.length).toBeGreaterThan(0);
  });

  test("rejects missing required fields and a bad project id", async () => {
    const project = await createProject();
    expect((await request(app).post("/api/incidents").send({ projectId: project.id })).status).toBe(400);
    expect((await post("nope", {})).status).toBe(400);
  });

  test("trims text and accepts the limits and optional fields", async () => {
    const project = await createProject();
    const response = await post(project.id, {
      title: `  ${"x".repeat(120)}  `, affectedUrl: "https://example.com/a", stepsToReproduce: "1. Click", environmentId: null,
    });
    expect(response.status).toBe(201);
    expect(response.body.title).toHaveLength(120);
    expect(response.body.affectedUrl).toBe("https://example.com/a");
  });

  test("an edit needs at least one field, validates it, and an empty text clears an optional field", async () => {
    const project = await createProject();
    const incident = await createIncident(project.id, { stepsToReproduce: "Old steps" });
    const url = `/api/incidents/${incident.id}`;
    expect((await request(app).patch(url).send({})).status).toBe(400);
    expect((await request(app).patch(url).send({ severity: "Huge" })).status).toBe(400);
    const cleared = await request(app).patch(url).send({ stepsToReproduce: "" });
    expect(cleared.status).toBe(200);
    expect(cleared.body.stepsToReproduce ?? "").toBe("");
  });

  test("an edit refuses an environment of another project", async () => {
    const project = await createProject();
    const other = await createProject({ name: "Other", environments: [{ name: "Staging" }] });
    const incident = await createIncident(project.id);
    const response = await request(app)
      .patch(`/api/incidents/${incident.id}`)
      .send({ environmentId: other.environments[0]?.id });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
  });
});

describe("incident search, filters and sorting", () => {
  const seed = async () => {
    const project = await createProject({ environments: [{ name: "Production" }, { name: "Staging" }] });
    const [prod, staging] = project.environments.map((e) => e.id);
    const a = await createIncident(project.id, { title: "Login broken", severity: "Low", category: "Security", environmentId: prod });
    const b = await createIncident(project.id, { title: "Checkout slow", severity: "Critical", category: "Performance", environmentId: staging });
    const c = await createIncident(project.id, { title: "Footer (misaligned)", severity: "Medium", category: "UI / Visual" });
    await changeStatus(b.id, { status: "investigating" });
    await changeStatus(c.id, { status: "resolved" });
    return { project, prod, staging, a, b, c };
  };
  const list = async (projectId: string, query: object = {}) =>
    (await request(app).get("/api/incidents").query({ projectId, ...query })).body as { title: string }[];
  const titles = (items: { title: string }[]) => items.map((i) => i.title);

  test.each<[string, object, string[]]>([
    ["status", { status: "investigating" }, ["Checkout slow"]],
    ["status resolved", { status: "resolved" }, ["Footer (misaligned)"]],
    ["severity", { severity: "Low" }, ["Login broken"]],
    ["category", { category: "UI / Visual" }, ["Footer (misaligned)"]],
    ["search without case", { search: "CHECK" }, ["Checkout slow"]],
    ["search with special characters taken literally", { search: "(misaligned)" }, ["Footer (misaligned)"]],
    ["search that matches nothing", { search: "zzz" }, []],
  ])("filters by %s", async (_name, query, expected) => {
    const { project } = await seed();
    expect(titles(await list(project.id, query))).toEqual(expected);
  });

  test("filters by environment id and by unknown", async () => {
    const { project, prod, staging } = await seed();
    expect(titles(await list(project.id, { environment: prod }))).toEqual(["Login broken"]);
    expect(titles(await list(project.id, { environment: staging }))).toEqual(["Checkout slow"]);
    expect(titles(await list(project.id, { environment: "unknown" }))).toEqual(["Footer (misaligned)"]);
  });

  test("combines filters", async () => {
    const { project } = await seed();
    expect(await list(project.id, { status: "open", severity: "Critical" })).toEqual([]);
    expect(titles(await list(project.id, { status: "open", category: "Security" }))).toEqual(["Login broken"]);
  });

  test.each<[string, string[]]>([
    ["newest", ["Footer (misaligned)", "Checkout slow", "Login broken"]],
    ["oldest", ["Login broken", "Checkout slow", "Footer (misaligned)"]],
    ["updated", ["Footer (misaligned)", "Checkout slow", "Login broken"]],
    ["severity-desc", ["Checkout slow", "Footer (misaligned)", "Login broken"]],
    ["severity-asc", ["Login broken", "Footer (misaligned)", "Checkout slow"]],
  ])("sorts by %s", async (sort, expected) => {
    const { project } = await seed();
    expect(titles(await list(project.id, { sort }))).toEqual(expected);
  });

  test("a status change moves the incident to the top of 'updated'", async () => {
    const { project, a } = await seed();
    await changeStatus(a.id, { status: "investigating" });
    expect(titles(await list(project.id, { sort: "updated" }))[0]).toBe("Login broken");
  });

  test.each([
    ["status", { status: "closed" }],
    ["severity", { severity: "Huge" }],
    ["category", { category: "Nope" }],
    ["environment", { environment: "nope" }],
    ["sort", { sort: "random" }],
  ])("rejects a bad %s with 400", async (_name, query) => {
    const { project } = await seed();
    const response = await request(app).get("/api/incidents").query({ projectId: project.id, ...query });
    expect(response.status).toBe(400);
  });

  test("an empty or unknown project gives an empty list", async () => {
    expect(await list(MISSING_ID)).toEqual([]);
  });
});
