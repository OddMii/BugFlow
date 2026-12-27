import request from "supertest";
import { beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../../src/app";
import * as service from "../../../../src/modules/events/events.service";
import { NotFoundError } from "../../../../src/shared/http/httpErrors";

// The service is replaced, so these tests check only the HTTP side.
vi.mock("../../../../src/modules/events/events.service");

const ID = "64b7f0c2a1b2c3d4e5f60718";
const answer = { data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNextPage: false } };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(service.listIncidentEvents).mockResolvedValue(answer);
});

describe("GET /api/incidents/:incidentId/events", () => {
  test("gives the 10 newest events by default", async () => {
    const response = await request(app).get(`/api/incidents/${ID}/events`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(answer);
    expect(service.listIncidentEvents).toHaveBeenCalledWith(ID, 1, 10, "newest");
  });

  test("passes the page and the limit as numbers", async () => {
    await request(app).get(`/api/incidents/${ID}/events?page=3&limit=50`);

    expect(service.listIncidentEvents).toHaveBeenCalledWith(ID, 3, 50, "newest");
  });

  test.each(["newest", "oldest"])("passes sort=%s together with the page", async (sort) => {
    await request(app).get(`/api/incidents/${ID}/events?page=2&limit=5&sort=${sort}`);

    expect(service.listIncidentEvents).toHaveBeenCalledWith(ID, 2, 5, sort);
  });

  test("rejects two sort values with 400", async () => {
    const response = await request(app).get(`/api/incidents/${ID}/events?sort=newest&sort=oldest`);

    expect(response.status).toBe(400);
    expect(service.listIncidentEvents).not.toHaveBeenCalled();
  });

  test.each([
    ["page", "0"], ["page", "-1"], ["page", "abc"], ["page", "1.5"], ["page", "100001"],
    ["limit", "0"], ["limit", "51"], ["limit", "abc"],
    ["sort", "receivedAt"], ["sort", "-_id"], ["sort", "message"], ["sort", "NEWEST"], ["sort", ""],
  ])("rejects %s=%s with 400", async (field, value) => {
    const response = await request(app).get(`/api/incidents/${ID}/events?${field}=${value}`);

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe(`query.${field}`);
    expect(service.listIncidentEvents).not.toHaveBeenCalled();
  });

  test("rejects a bad incident id with 400", async () => {
    const response = await request(app).get("/api/incidents/nope/events");

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe("params.incidentId");
  });

  test("answers 404 for an unknown incident", async () => {
    vi.mocked(service.listIncidentEvents).mockRejectedValue(new NotFoundError("Incident"));

    expect((await request(app).get(`/api/incidents/${ID}/events`)).status).toBe(404);
  });
  test.each([
    ["a failed query", "MongoServerError", 500],
    ["an unreachable database", "MongoNetworkError", 503],
  ])("answers %s without the details of the error", async (_case, name, status) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(service.listIncidentEvents).mockRejectedValue(Object.assign(new Error("secret host"), { name }));

    const response = await request(app).get(`/api/incidents/${ID}/events`);

    expect(response.status).toBe(status);
    expect(JSON.stringify(response.body)).not.toContain("secret host");
  });
});
