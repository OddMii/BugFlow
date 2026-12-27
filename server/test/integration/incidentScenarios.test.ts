import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import app from "../../src/app";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import { createIncident, createProject, MISSING_ID } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

// The release checklist of the incident details and events endpoints, one test per row.
beforeAll(connectTestDb);
afterAll(dropAndDisconnect);

let automaticId = "";
let manualId = "";

// Twelve events of one error, sent one after the other, so their order is known.
beforeEach(async () => {
  await clearTestDb();
  const project = await createProject();
  const { key } = await createApiKey(project.id, "Server");
  for (let number = 1; number <= 12; number++) {
    const response = await request(app).post("/api/events").set("X-API-Key", key)
      .send({ type: "error", message: `User ${number} not found`, stackTrace: "Error: at find" }).expect(201);
    automaticId = response.body.incidentId;
  }
  manualId = (await createIncident(project.id)).id;
});

const eventsOf = (id: string, query = "") => request(app).get(`/api/incidents/${id}/events${query}`);
const numbers = (events: { message: string }[]) => events.map(({ message }) => Number(message.split(" ")[1]));
const downFrom = (from: number, count: number) => Array.from({ length: count }, (_, i) => from - i);

test("events of an existing incident: 200", async () => {
  const { body } = await eventsOf(automaticId).expect(200);
  expect(body.pagination.total).toBe(12);
});

test("events of a nonexistent incident: 404", async () => {
  await eventsOf(MISSING_ID).expect(404);
});

test("events of a manual incident: 200 and an empty list", async () => {
  const { body } = await eventsOf(manualId).expect(200);
  expect(body.data).toEqual([]);
});

test("an invalid incident id: 400", async () => {
  await eventsOf("abc").expect(400);
  await request(app).get("/api/incidents/abc").expect(400);
});

test.each([
  ["page=1&limit=5: at most 5 events", "?page=1&limit=5", downFrom(12, 5)],
  ["page=2&limit=5: the next 5 events", "?page=2&limit=5", downFrom(7, 5)],
  ["sort=newest: descending", "?limit=50&sort=newest", downFrom(12, 12)],
  ["sort=oldest: ascending", "?limit=50&sort=oldest", downFrom(12, 12).reverse()],
])("%s", async (_name, query, expected) => {
  const { body } = await eventsOf(automaticId, query).expect(200);
  expect(numbers(body.data)).toEqual(expected);
});

test.each(["page=0", "limit=1000", "sort=invalid"])("%s: 400", async (query) => {
  await eventsOf(automaticId, `?${query}`).expect(400);
});

test("details of an automatic incident: the occurrence fields and latestEvent", async () => {
  const { body } = await request(app).get(`/api/incidents/${automaticId}`).expect(200);
  expect(body).toMatchObject({
    occurrenceCount: 12,
    firstSeenAt: expect.any(String),
    lastSeenAt: expect.any(String),
    latestEventId: body.latestEvent.id,
    latestEvent: { message: "User 12 not found", stackTrace: "Error: at find" },
  });
});

test("details of a manual incident: no automatic fields", async () => {
  const { body } = await request(app).get(`/api/incidents/${manualId}`).expect(200);
  expect(body).toMatchObject({ source: "manual", latestEvent: null });
  for (const field of ["occurrenceCount", "firstSeenAt", "lastSeenAt", "latestEventId", "fingerprint"]) {
    expect(body).not.toHaveProperty(field);
  }
});
