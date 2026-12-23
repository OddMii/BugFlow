import request from "supertest";
import { beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../../src/app";
import * as service from "../../../../src/modules/events/events.service";

// The service is replaced, so these tests check only the HTTP side.
vi.mock("../../../../src/modules/events/events.service");

const ID = "64b7f0c2a1b2c3d4e5f60718";
const stats = { totalEvents: 24, lastEventReceivedAt: "2026-12-22T14:00:01.000Z", activeApiKeys: 2, connectionStatus: "connected" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(service.listRecentEvents).mockResolvedValue([]);
  vi.mocked(service.getEventStats).mockResolvedValue(stats as never);
});

describe("GET /api/projects/:projectId/events", () => {
  test("uses a limit of 5 by default", async () => {
    const response = await request(app).get(`/api/projects/${ID}/events`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
    expect(service.listRecentEvents).toHaveBeenCalledWith(ID, 5);
  });

  test("passes the limit as a number", async () => {
    await request(app).get(`/api/projects/${ID}/events?limit=100`);

    expect(service.listRecentEvents).toHaveBeenCalledWith(ID, 100);
  });

  test.each([["0"], ["-1"], ["101"], ["abc"], ["2.5"], [""]])("rejects limit=%s with 400", async (limit) => {
    const response = await request(app).get(`/api/projects/${ID}/events?limit=${limit}`);

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe("query.limit");
    expect(service.listRecentEvents).not.toHaveBeenCalled();
  });

  test("rejects a bad project id with 400", async () => {
    const response = await request(app).get("/api/projects/nope/events");

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe("params.projectId");
  });

  test("needs no API key", async () => {
    expect((await request(app).get(`/api/projects/${ID}/events`)).status).toBe(200);
  });
});

describe("GET /api/projects/:projectId/events/stats", () => {
  test("answers with the statistics", async () => {
    const response = await request(app).get(`/api/projects/${ID}/events/stats`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(stats);
    expect(service.getEventStats).toHaveBeenCalledWith(ID);
  });

  test("rejects a bad project id with 400", async () => {
    expect((await request(app).get("/api/projects/nope/events/stats")).status).toBe(400);
  });
});
