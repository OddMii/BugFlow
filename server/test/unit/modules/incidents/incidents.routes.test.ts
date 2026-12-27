import request from "supertest";
import { beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../../src/app";
import * as service from "../../../../src/modules/incidents/incidents.service";
import { ConflictError, NotFoundError } from "../../../../src/shared/http/httpErrors";

// The service is replaced, so these tests check only the HTTP side: validation, status codes and answers.
vi.mock("../../../../src/modules/incidents/incidents.service");

const ID = "64b7f0c2a1b2c3d4e5f60801";
const PROJECT_ID = "64b7f0c2a1b2c3d4e5f60718";
const ENV_ID = "64b7f0c2a1b2c3d4e5f60719";
const incident = { id: ID, projectId: PROJECT_ID, number: 1, title: "Checkout fails" };
const body = {
  projectId: PROJECT_ID,
  title: "Checkout fails",
  description: "Pay does nothing",
  category: "Functional",
  severity: "High",
};

const fieldsOf = (response: request.Response) =>
  response.body.error.details.map((detail: { field: string }) => detail.field);

beforeEach(() => vi.resetAllMocks());

describe("GET /api/incidents", () => {
  test("returns the incidents of a project, sorted by last updated by default", async () => {
    vi.mocked(service.listIncidents).mockResolvedValue([incident] as never);

    const response = await request(app).get("/api/incidents").query({ projectId: PROJECT_ID });

    expect(response.status).toBe(200);
    expect(response.body).toEqual([incident]);
    expect(service.listIncidents).toHaveBeenCalledWith({ projectId: PROJECT_ID, sort: "updated" });
  });

  test("passes the search, the filters and the sort", async () => {
    vi.mocked(service.listIncidents).mockResolvedValue([] as never);
    const query = {
      projectId: PROJECT_ID,
      search: "checkout",
      status: "open",
      severity: "High",
      category: "Backend",
      environment: "unknown",
      sort: "severity-desc",
    };

    await request(app).get("/api/incidents").query({ ...query, search: " checkout " });

    expect(service.listIncidents).toHaveBeenCalledWith(query);
  });

  test("needs a project", async () => {
    const response = await request(app).get("/api/incidents");

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(["query.projectId"]);
    expect(service.listIncidents).not.toHaveBeenCalled();
  });

  test("rejects values that are not allowed", async () => {
    const response = await request(app)
      .get("/api/incidents")
      .query({ projectId: PROJECT_ID, status: "closed", severity: "Urgent", sort: "random", environment: "prod" });

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(
      expect.arrayContaining(["query.status", "query.severity", "query.sort", "query.environment"]),
    );
  });
});

describe("POST /api/incidents", () => {
  test("creates an incident and answers 201", async () => {
    vi.mocked(service.createIncident).mockResolvedValue(incident as never);

    const response = await request(app).post("/api/incidents").send(body);

    expect(response.status).toBe(201);
    expect(response.body).toEqual(incident);
  });

  test("trims the text and drops fields the server sets itself", async () => {
    vi.mocked(service.createIncident).mockResolvedValue(incident as never);

    await request(app)
      .post("/api/incidents")
      .send({ ...body, title: "  Checkout fails  ", status: "resolved", number: 99, source: "ai", resolvedAt: "2020-01-01" });

    expect(service.createIncident).toHaveBeenCalledWith(body);
  });

  test("a client cannot create an automatic incident or send its event fields", async () => {
    vi.mocked(service.createIncident).mockResolvedValue(incident as never);

    await request(app).post("/api/incidents").send({
      ...body,
      source: "automatic",
      fingerprint: "abc",
      occurrenceCount: 5,
      firstSeenAt: "2026-12-01T10:00:00.000Z",
      lastSeenAt: "2026-12-01T10:00:00.000Z",
      latestEventId: ID,
    });

    expect(service.createIncident).toHaveBeenCalledWith(body);
  });

  test("accepts the optional fields, an empty text and an unknown environment", async () => {
    vi.mocked(service.createIncident).mockResolvedValue(incident as never);
    const full = {
      ...body,
      environmentId: ENV_ID,
      stepsToReproduce: "Click Pay",
      expectedBehavior: "Order is placed",
      actualBehavior: "Nothing",
      affectedUrl: "",
    };

    await request(app).post("/api/incidents").send(full);
    await request(app).post("/api/incidents").send({ ...body, environmentId: null });

    expect(service.createIncident).toHaveBeenNthCalledWith(1, full);
    expect(service.createIncident).toHaveBeenNthCalledWith(2, { ...body, environmentId: null });
  });

  test("names every field that is wrong", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .send({ projectId: "abc", title: "a", category: "Cosmetic", severity: "Urgent", affectedUrl: "not a url", environmentId: "x" });

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(
      expect.arrayContaining([
        "body.projectId",
        "body.title",
        "body.description",
        "body.category",
        "body.severity",
        "body.affectedUrl",
        "body.environmentId",
      ]),
    );
    expect(service.createIncident).not.toHaveBeenCalled();
  });

  test("rejects texts that are too long", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .send({ ...body, title: "x".repeat(121), description: "x".repeat(2001), expectedBehavior: "x".repeat(1001) });

    expect(fieldsOf(response)).toEqual(["body.title", "body.description", "body.expectedBehavior"]);
  });

  test("answers 404 when the project does not exist", async () => {
    vi.mocked(service.createIncident).mockRejectedValue(new NotFoundError("Project"));

    expect((await request(app).post("/api/incidents").send(body)).status).toBe(404);
  });
});

describe("GET /api/incidents/:id", () => {
  test("returns the incident", async () => {
    vi.mocked(service.getIncidentDetails).mockResolvedValue(incident as never);

    const response = await request(app).get(`/api/incidents/${ID}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(incident);
  });

  test("answers 404 when there is no such incident", async () => {
    vi.mocked(service.getIncidentDetails).mockRejectedValue(new NotFoundError("Incident"));

    const response = await request(app).get(`/api/incidents/${ID}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  test("answers 400 when the id is not valid", async () => {
    const response = await request(app).get("/api/incidents/abc");

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(["params.id"]);
    expect(service.getIncidentDetails).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/incidents/:id", () => {
  test("changes only the fields that are sent", async () => {
    vi.mocked(service.updateIncident).mockResolvedValue(incident as never);

    const response = await request(app).patch(`/api/incidents/${ID}`).send({ severity: "Low" });

    expect(response.status).toBe(200);
    expect(service.updateIncident).toHaveBeenCalledWith(ID, { severity: "Low" });
  });

  test("cannot change the project, number, status or source", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${ID}`)
      .send({ projectId: PROJECT_ID, number: 5, status: "resolved", source: "ai" });

    expect(response.status).toBe(400);
    expect(service.updateIncident).not.toHaveBeenCalled();
  });

  test("rejects an empty body", async () => {
    expect((await request(app).patch(`/api/incidents/${ID}`).send({})).status).toBe(400);
  });

  test("rejects a value that is wrong", async () => {
    const response = await request(app).patch(`/api/incidents/${ID}`).send({ title: "x" });

    expect(fieldsOf(response)).toEqual(["body.title"]);
  });

  test("answers 409 for a resolved incident", async () => {
    vi.mocked(service.updateIncident).mockRejectedValue(new ConflictError("A resolved incident cannot be edited"));

    expect((await request(app).patch(`/api/incidents/${ID}`).send({ title: "New title" })).status).toBe(409);
  });

  test("answers 404 when there is no such incident", async () => {
    vi.mocked(service.updateIncident).mockRejectedValue(new NotFoundError("Incident"));

    expect((await request(app).patch(`/api/incidents/${ID}`).send({ title: "New title" })).status).toBe(404);
  });
});

describe("POST /api/incidents/:id/status", () => {
  test("changes the status", async () => {
    vi.mocked(service.changeIncidentStatus).mockResolvedValue(incident as never);

    const response = await request(app).post(`/api/incidents/${ID}/status`).send({ status: "investigating" });

    expect(response.status).toBe(200);
    expect(service.changeIncidentStatus).toHaveBeenCalledWith(ID, { status: "investigating" });
  });

  test("passes the trimmed resolution note when resolving", async () => {
    vi.mocked(service.changeIncidentStatus).mockResolvedValue(incident as never);

    await request(app).post(`/api/incidents/${ID}/status`).send({ status: "resolved", resolutionNote: "  Fixed  " });

    expect(service.changeIncidentStatus).toHaveBeenCalledWith(ID, { status: "resolved", resolutionNote: "Fixed" });
  });

  test("a client cannot choose who triggered the change", async () => {
    vi.mocked(service.changeIncidentStatus).mockResolvedValue(incident as never);

    await request(app).post(`/api/incidents/${ID}/status`).send({ status: "open", triggeredBy: "system" });

    expect(service.changeIncidentStatus).toHaveBeenCalledWith(ID, { status: "open" });
  });

  test("rejects a note for any other status", async () => {
    const response = await request(app).post(`/api/incidents/${ID}/status`).send({ status: "open", resolutionNote: "Hi" });

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(["body.resolutionNote"]);
  });

  test("rejects an unknown status or a note that is too long", async () => {
    const unknown = await request(app).post(`/api/incidents/${ID}/status`).send({ status: "closed" });
    const long = await request(app)
      .post(`/api/incidents/${ID}/status`)
      .send({ status: "resolved", resolutionNote: "x".repeat(501) });

    expect(fieldsOf(unknown)).toEqual(["body.status"]);
    expect(fieldsOf(long)).toEqual(["body.resolutionNote"]);
  });

  test("answers 409 for a change that is not allowed", async () => {
    vi.mocked(service.changeIncidentStatus).mockRejectedValue(new ConflictError("Not allowed"));

    expect((await request(app).post(`/api/incidents/${ID}/status`).send({ status: "open" })).status).toBe(409);
  });

  test("answers 404 when there is no such incident", async () => {
    vi.mocked(service.changeIncidentStatus).mockRejectedValue(new NotFoundError("Incident"));

    expect((await request(app).post(`/api/incidents/${ID}/status`).send({ status: "resolved" })).status).toBe(404);
  });
});

describe("DELETE /api/incidents/:id", () => {
  test("deletes the incident and answers 204 with no body", async () => {
    vi.mocked(service.deleteIncident).mockResolvedValue(undefined);

    const response = await request(app).delete(`/api/incidents/${ID}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe("");
    expect(service.deleteIncident).toHaveBeenCalledWith(ID);
  });

  test("answers 404 when there is no such incident", async () => {
    vi.mocked(service.deleteIncident).mockRejectedValue(new NotFoundError("Incident"));

    expect((await request(app).delete(`/api/incidents/${ID}`)).status).toBe(404);
  });

  test("answers 400 when the id is not valid", async () => {
    expect((await request(app).delete("/api/incidents/123")).status).toBe(400);
  });
});
