import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../src/app";
import EventModel from "../../src/modules/events/events.model";
import IncidentModel from "../../src/modules/incidents/incidents.model";
import { createProject, incidentBody } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect, hasTransactions } from "./testDb";

// Asks MongoDB itself, because an index in the schema may still be missing in the database.
const expectUniqueIndex = async () => {
  const indexes = await IncidentModel.collection.indexes();
  expect(indexes).toContainEqual(
    expect.objectContaining({
      key: { projectId: 1, fingerprint: 1 },
      unique: true,
      partialFilterExpression: { source: "automatic" },
    }),
  );
};

beforeAll(async () => {
  await connectTestDb();
  // Checked before any test runs, so a missing index stops the whole file.
  await expectUniqueIndex();
});
beforeEach(clearTestDb);
afterEach(() => vi.restoreAllMocks());
afterAll(dropAndDisconnect);

const PAYLOAD = {
  type: "error",
  message: "Database connection failed",
  errorName: "DatabaseError",
  environment: "production",
  service: "users-service",
  endpoint: "/api/users",
  method: "GET",
  statusCode: 500,
};

const setup = async () => {
  const project = await createProject();
  const { body } = await request(app).post("/api/api-keys").send({ projectId: project.id, name: "Test key" }).expect(201);
  const send = (overrides: object = {}) =>
    request(app).post("/api/events").set("X-API-Key", body.key).send({ ...PAYLOAD, ...overrides });
  return { projectId: project.id, send };
};

// One incident that counts every event, and every event is saved and linked to it.
const expectOneIncident = async (projectId: string, receipts: { id: string; incidentId: string }[]) => {
  const incidents = await IncidentModel.find({ projectId }).lean();
  const events = await EventModel.find({ projectId }).lean();
  expect(incidents).toHaveLength(1);
  expect(incidents[0]?.occurrenceCount).toBe(receipts.length);
  expect(events.map(({ _id }) => String(_id)).sort()).toEqual(receipts.map(({ id }) => id).sort());

  const incidentId = String(incidents[0]?._id);
  expect(new Set(receipts.map((receipt) => receipt.incidentId))).toEqual(new Set([incidentId]));
  expect(new Set(events.map((event) => String(event.incidentId)))).toEqual(new Set([incidentId]));
};

describe("deduplication of matching events", () => {
  test("groups five events sent one after another into one incident", async () => {
    const { projectId, send } = await setup();
    const receipts = [];

    for (let i = 0; i < 5; i++) {
      const response = await send();
      expect(response.status).toBe(201);
      receipts.push(response.body);
    }

    await expectOneIncident(projectId, receipts);
  });

  test("groups ten events sent at the same time into one incident", async () => {
    const { projectId, send } = await setup();

    const responses = await Promise.all(Array.from({ length: 10 }, () => send()));

    expect(responses.map(({ status }) => status)).toEqual(Array(10).fill(201));
    await expectOneIncident(projectId, responses.map(({ body }) => body));
  });

  // The service also avoids duplicates by itself, so this saves directly: only the index can refuse them.
  test("the index lets only one of ten simultaneous saves create the incident", async () => {
    const { id: projectId } = await createProject();
    const now = new Date();
    const save = (number: number) =>
      new IncidentModel({
        ...incidentBody(projectId), number, source: "automatic", fingerprint: "a".repeat(64),
        occurrenceCount: 1, firstSeenAt: now, lastSeenAt: now, latestEventId: "64b7f0c2a1b2c3d4e5f60720",
      }).save();

    const results = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => save(i + 1)));

    const refused = results.flatMap((result) => (result.status === "rejected" ? [result.reason] : []));
    expect(refused).toHaveLength(9);
    for (const error of refused) expect(error).toMatchObject({ code: 11000, keyPattern: { projectId: 1, fingerprint: 1 } });
    expect(await IncidentModel.countDocuments({ projectId })).toBe(1);
  });
});

// Answers like a standalone MongoDB, so the server saves the incident and the event one by one.
const refuseTransactions = () => {
  const refusal = Object.assign(new Error("Transaction numbers are only allowed on a replica set member or mongos"), { code: 20 });
  const session = { withTransaction: () => Promise.reject(refusal), endSession: () => Promise.resolve() };
  vi.spyOn(mongoose, "startSession").mockResolvedValue(session as never);
  vi.spyOn(console, "warn").mockImplementation(() => {});
};

describe.each([
  ["as the database supports", false],
  ["without transactions", true],
])("incident and event consistency, %s", (_name, isRefused) => {
  let transactions = false;
  beforeEach(async () => {
    if (isRefused) refuseTransactions();
    transactions = !isRefused && (await hasTransactions());
  });
  // The server remembers a refusal for the connection, so the next tests need a new one.
  afterAll(async () => {
    await mongoose.disconnect();
    await connectTestDb();
  });

  const readIncident = async (projectId: string) => {
    const [incident, ...others] = await IncidentModel.find({ projectId }).lean();
    expect(others).toEqual([]);
    if (!incident) throw new Error("There is no incident");
    return incident;
  };

  test("simultaneous events keep the count, dates, latest event and fingerprint correct", async () => {
    const { projectId, send } = await setup();

    const responses = await Promise.all(Array.from({ length: 20 }, () => send()));

    expect(responses.map(({ status }) => status)).toEqual(Array(20).fill(201));
    await expectOneIncident(projectId, responses.map(({ body }) => body));
    const incident = await readIncident(projectId);
    const events = await EventModel.find({ projectId }).lean();
    const times = events.map(({ receivedAt }) => receivedAt.getTime());
    expect(incident.firstSeenAt?.getTime()).toBe(Math.min(...times));
    expect(incident.lastSeenAt?.getTime()).toBe(Math.max(...times));
    // Several events can share the last millisecond, so the date is compared and not the id.
    const latest = events.find(({ _id }) => String(_id) === String(incident.latestEventId));
    expect(latest?.receivedAt).toEqual(incident.lastSeenAt);
    expect(new Set(events.map(({ fingerprint }) => fingerprint))).toEqual(new Set([incident.fingerprint]));
  });

  test("simultaneous events keep the title and severity the developer chose", async () => {
    const { projectId, send } = await setup();
    const { body: first } = await send({ message: "User 1 not found", statusCode: 404 }).expect(201);
    const edits = { title: "Login is broken", severity: "Critical" };
    await request(app).patch(`/api/incidents/${first.incidentId}`).send(edits).expect(200);

    // Another id and status code: the same error, but a new incident would get other values.
    const responses = await Promise.all(
      Array.from({ length: 10 }, (_, i) => send({ message: `User ${i + 2} not found`, statusCode: 500 })),
    );

    await expectOneIncident(projectId, [first, ...responses.map(({ body }) => body)]);
    expect(await readIncident(projectId)).toMatchObject({ ...edits, occurrenceCount: 11 });
  });

  test("an event that cannot be saved is answered with 500, never 201", async () => {
    const { projectId, send } = await setup();
    const { body: first } = await send().expect(201);
    const before = await readIncident(projectId);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const failure = vi.spyOn(EventModel, "create").mockRejectedValue(new Error("save failed"));

    const response = await send();

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: { code: expect.any(String), message: expect.any(String) } });
    expect(JSON.stringify(response.body)).not.toContain("save failed");
    expect(await EventModel.countDocuments({ projectId })).toBe(1);
    const after = await readIncident(projectId);
    if (transactions) {
      expect(after).toEqual(before);
    } else {
      // Known limit (docs/ARCHITECTURE.md): the incident counted an event that does not exist.
      expect(after.occurrenceCount).toBe(2);
      expect(await EventModel.exists({ _id: after.latestEventId })).toBeNull();
      const { body: details } = await request(app).get(`/api/incidents/${first.incidentId}`).expect(200);
      expect(details.latestEvent).toBeNull();
    }

    // The next event is saved normally and becomes the latest one.
    failure.mockRestore();
    const { body: next } = await send().expect(201);
    expect(next.incidentId).toBe(first.incidentId);
    expect(String((await readIncident(projectId)).latestEventId)).toBe(next.id);
  });
});
