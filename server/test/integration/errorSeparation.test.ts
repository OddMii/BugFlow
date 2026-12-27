import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../../src/app";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import { changeStatus, createIncident, createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

const createSender = async (name = "Shop API") => {
  const project = await createProject({ name, environments: [{ name: "Development" }, { name: "Production" }] });
  const { key } = await createApiKey(project.id, "Demo");
  const send = async (body: object, apiKey = key) => {
    const { body: receipt } = await request(app).post("/api/events").set("X-API-Key", apiKey).send(body).expect(201);
    return receipt as { id: string; incidentId: string | null };
  };
  return { project, send };
};

const DEMO = { type: "error", environment: "development", service: "express-demo", method: "GET" };
const BASE = {
  ...DEMO,
  message: "User 123 not found",
  errorName: "NotFoundError",
  endpoint: "/api/demo/users/:id",
  statusCode: 404,
  responseTime: 20,
  appVersion: "1.0.0",
};

// Each case changes only the named field; the rest of the event stays the same.
describe("two events that differ in one thing", () => {
  test.each<[string, object]>([
    ["nothing (same error, same endpoint)", {}],
    ["the user id", { message: "User 456 not found" }],
    ["the user id in the address", { message: "User 456 not found", endpoint: "/api/demo/users/456" }],
    ["the response time", { responseTime: 900 }],
    ["the app version", { appVersion: "2.0.0" }],
    ["the status code", { statusCode: 500 }],
    ["the stack trace", { stackTrace: "at getUser (users.js:10)" }],
    ["the time in the app", { timestamp: "2026-01-01T00:00:00.000Z" }],
    ["the letter case of the environment and the method", { environment: "DEVELOPMENT", method: "get" }],
    ["a fingerprint sent by the app", { fingerprint: "f".repeat(64) }],
    ["the query of the address", { endpoint: "/api/demo/users/:id?page=2" }],
  ])("share one incident: %s", async (_name, change) => {
    const { send } = await createSender();
    const first = await send(BASE);
    const second = await send({ ...BASE, ...change });

    expect(first.incidentId).toEqual(expect.any(String));
    expect(second.incidentId).toBe(first.incidentId);
    const incidents = await mongoose.connection.collection("incidents").find().toArray();
    expect(incidents.map(({ occurrenceCount }) => occurrenceCount)).toEqual([2]);
  });

  test.each<[string, object]>([
    ["the message", { message: "User 123 is blocked" }],
    ["a known environment", { environment: "production" }],
    ["an environment the project does not have", { environment: "staging" }],
    ["the service", { service: "billing" }],
    ["the endpoint", { endpoint: "/api/demo/accounts/:id" }],
    ["the HTTP method", { method: "DELETE" }],
    ["the error name", { errorName: "TypeError" }],
    ["the resource in the message", { message: "Order 123 not found" }],
    ["a number that is not an id", { message: "User 123 not found after 2 tries" }],
    ["a missing service", { service: undefined }],
    ["a missing endpoint", { endpoint: undefined }],
    ["a missing environment", { environment: undefined }],
    ["a missing error name", { errorName: undefined }],
    ["a missing HTTP method", { method: undefined }],
  ])("open separate incidents: %s", async (_name, change) => {
    const { send } = await createSender();
    const first = await send(BASE);
    const second = await send({ ...BASE, ...change });

    expect(first.incidentId).toEqual(expect.any(String));
    expect(second.incidentId).toEqual(expect.any(String));
    expect(second.incidentId).not.toBe(first.incidentId);
    const incidents = await mongoose.connection.collection("incidents").find().toArray();
    expect(incidents.map(({ occurrenceCount }) => occurrenceCount)).toEqual([1, 1]);
  });

  test("share one incident: the UUID in the message", async () => {
    const { send } = await createSender();
    const first = await send({ ...BASE, message: "Job 550e8400-e29b-41d4-a716-446655440000 failed" });
    const second = await send({ ...BASE, message: "Job 6ba7b810-9dad-11d1-80b4-00c04fd430c8 failed" });

    expect(first.incidentId).toEqual(expect.any(String));
    expect(second.incidentId).toBe(first.incidentId);
  });

  test("share one incident: the API key of the same project", async () => {
    const { project, send } = await createSender();
    const { key: otherKey } = await createApiKey(project.id, "Second server");
    const first = await send(BASE);
    const second = await send(BASE, otherKey);

    expect(first.incidentId).toEqual(expect.any(String));
    expect(second.incidentId).toBe(first.incidentId);
    const events = await mongoose.connection.collection("events").find().toArray();
    expect(new Set(events.map(({ apiKeyId }) => String(apiKeyId))).size).toBe(2);
  });

  test("share one incident: the new name of a renamed environment", async () => {
    const { project, send } = await createSender();
    const first = await send(BASE);
    const [development] = project.environments;
    await request(app).patch(`/api/projects/${project.id}/environments/${development?.id}`).send({ name: "Local" }).expect(200);
    const second = await send({ ...BASE, environment: "local" });

    expect(first.incidentId).toEqual(expect.any(String));
    expect(second.incidentId).toBe(first.incidentId);
  });

  test("open separate incidents: the project", async () => {
    const shop = await createSender("Shop API");
    const blog = await createSender("Blog API");
    // An unknown environment is compared by name, so only the project differs.
    const event = { ...BASE, environment: "staging" };
    const first = await shop.send(event);
    const second = await blog.send(event);

    const incidents = await mongoose.connection.collection("incidents").find().toArray();
    const owners = incidents.map(({ _id, projectId, occurrenceCount }) => [String(_id), String(projectId), occurrenceCount]);
    expect(owners).toHaveLength(2);
    expect(owners).toEqual(expect.arrayContaining([[first.incidentId, shop.project.id, 1], [second.incidentId, blog.project.id, 1]]));
  });
});

test("mixed errors that arrive at the same moment each reach their own incident", async () => {
  const { send } = await createSender();
  const changes = [
    {}, { message: "User 123 is blocked" }, { environment: "production" }, { environment: "staging" }, { service: "billing" },
    { endpoint: "/api/demo/accounts/:id" }, { method: "DELETE" }, { errorName: "TypeError" },
  ];
  // Three rounds, so events of the same error are never next to each other.
  const sent = [1, 2, 3].flatMap((round) =>
    changes.map((change, group) => ({ group, body: { ...BASE, responseTime: round, appVersion: `${round}.0.0`, ...change } })),
  );
  const receipts = await Promise.all(sent.map(async ({ group, body }) => ({ group, ...(await send(body)) })));

  const idsByGroup = changes.map((_change, group) => new Set(receipts.filter((receipt) => receipt.group === group).map(({ incidentId }) => incidentId)));
  expect(idsByGroup.map((ids) => ids.size)).toEqual(changes.map(() => 1));
  expect(new Set(receipts.map(({ incidentId }) => incidentId)).size).toBe(changes.length);
  const incidents = await mongoose.connection.collection("incidents").find().toArray();
  expect(incidents.map(({ occurrenceCount }) => occurrenceCount)).toEqual(changes.map(() => 3));
});

test("a new occurrence changes only its own incident, also when it reopens it", async () => {
  const { send } = await createSender();
  const first = await send(BASE);
  const other = await send({ ...BASE, method: "DELETE" });
  for (const { incidentId } of [first, other]) await changeStatus(String(incidentId), { status: "resolved" }).expect(200);
  const read = async (id: string | null) => (await request(app).get(`/api/incidents/${id}`).expect(200)).body;
  const otherBefore = await read(other.incidentId);

  await send({ ...BASE, message: "User 456 not found" });

  expect(await read(first.incidentId)).toMatchObject({ status: "open", occurrenceCount: 2 });
  expect(await read(other.incidentId)).toEqual(otherBefore);
});

test("an error does not join a manual report with the same title", async () => {
  const { project, send } = await createSender();
  const manual = await createIncident(project.id, { title: "User :id not found" });
  const { incidentId } = await send(BASE);

  expect(incidentId).toEqual(expect.any(String));
  expect(incidentId).not.toBe(manual.id);
});

test("seven demo errors are saved as seven events in four incidents", async () => {
  const { project, send } = await createSender();
  const notFound = (resource: string, id: number) => ({
    ...DEMO, message: `${resource} ${id} not found`, errorName: "NotFoundError", endpoint: `/api/demo/${resource.toLowerCase()}s/:id`, statusCode: 404,
  });
  const databaseError = {
    ...DEMO, message: "Database connection failed", errorName: "DatabaseError", endpoint: "/api/demo/database-error", statusCode: 500,
  };
  const timeout = { ...DEMO, message: "Request timeout", errorName: "TimeoutError", endpoint: "/api/demo/timeout", statusCode: 504 };
  const sent = [
    notFound("User", 123), notFound("User", 456), notFound("User", 789), notFound("Order", 123), databaseError, databaseError, timeout,
  ];
  const receipts = [];
  for (const event of sent) receipts.push(await send(event));

  const { body: stats } = await request(app).get(`/api/projects/${project.id}/events/stats`).expect(200);
  expect(stats.totalEvents).toBe(7);

  // Read from MongoDB, because the API does not send the fingerprint of an event.
  const events = await mongoose.connection.collection("events").find().toArray();
  const incidents = await mongoose.connection.collection("incidents").find().toArray();
  const inSentOrder = receipts.map(({ id }) => events.find(({ _id }) => String(_id) === id));
  expect(events).toHaveLength(7);
  expect(inSentOrder.map((event) => event?.message)).toEqual(sent.map(({ message }) => message));

  expect(incidents.map(({ title, occurrenceCount }) => [title, occurrenceCount]).sort()).toEqual([
    ["Database connection failed", 2],
    ["Order :id not found", 1],
    ["Request timeout", 1],
    ["User :id not found", 3],
  ]);
  expect(new Set(incidents.map(({ fingerprint }) => fingerprint)).size).toBe(4);

  for (const event of events) {
    expect(event.fingerprint).toMatch(/^[0-9a-f]{64}$/);
    const incident = incidents.find(({ _id }) => _id.equals(event.incidentId));
    expect(incident?.fingerprint).toBe(event.fingerprint);
  }
  for (const incident of incidents) {
    const own = inSentOrder.filter((event) => event?.incidentId.equals(incident._id));
    expect(own).toHaveLength(incident.occurrenceCount);
    expect(incident.latestEventId).toEqual(own.at(-1)?._id);
  }
});
