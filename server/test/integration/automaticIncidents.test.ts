import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../src/app";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import IncidentModel from "../../src/modules/incidents/incidents.model";
import { upsertAutomaticIncident } from "../../src/modules/incidents/incidents.automatic.service";
import { ensureIndexes } from "../../src/shared/database/db";
import { changeStatus, createIncident, createProject, incidentBody } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

const EVENT_ID = "64b7f0c2a1b2c3d4e5f60720";
const EVENT_FIELDS = {
  fingerprint: "a".repeat(64),
  occurrenceCount: 3,
  firstSeenAt: "2026-12-01T10:00:00.000Z",
  lastSeenAt: "2026-12-01T11:00:00.000Z",
  latestEventId: EVENT_ID,
};

// Saved through the model, so the tests can choose every field.
const saveAutomatic = (projectId: string, overrides: object = {}) =>
  new IncidentModel({ ...incidentBody(projectId), number: 50, source: "automatic", ...EVENT_FIELDS, ...overrides }).save();

const incidents = () => mongoose.connection.collection("incidents");

describe("automatic incidents", () => {
  test("are stored with real dates and an ObjectId, and sent as text", async () => {
    const project = await createProject();
    const saved = await saveAutomatic(project.id);

    const raw = await incidents().findOne({ _id: saved._id });
    expect(raw?.firstSeenAt).toBeInstanceOf(Date);
    expect(raw?.lastSeenAt).toBeInstanceOf(Date);
    expect(raw?.latestEventId).toBeInstanceOf(mongoose.Types.ObjectId);

    const { body } = await request(app).get(`/api/incidents/${saved.id}`);
    expect(body).toMatchObject({ source: "automatic", status: "open", ...EVENT_FIELDS });
  });

  test("are not saved when an event field is missing", async () => {
    const project = await createProject();

    await expect(saveAutomatic(project.id, { fingerprint: undefined })).rejects.toThrow(/fingerprint/);
    expect(await incidents().countDocuments()).toBe(0);
  });

  test("keep their event fields when edited, resolved and reopened", async () => {
    const project = await createProject();
    const { id } = await saveAutomatic(project.id);

    expect((await request(app).patch(`/api/incidents/${id}`).send({ title: "Database error" })).status).toBe(200);
    expect((await changeStatus(id, { status: "resolved", resolutionNote: "Fixed" })).status).toBe(200);
    const reopened = await changeStatus(id, { status: "open" });

    expect(reopened.status).toBe(200);
    expect(reopened.body).toMatchObject({ title: "Database error", source: "automatic", status: "open", ...EVENT_FIELDS });
  });

  test("are listed together with manual ones", async () => {
    const project = await createProject();
    await createIncident(project.id);
    await saveAutomatic(project.id);

    const { body } = await request(app).get("/api/incidents").query({ projectId: project.id });

    expect(body.map((incident: { source: string }) => incident.source).sort()).toEqual(["automatic", "manual"]);
  });
});

describe("incidents created from events", () => {
  const setup = async (name = "Shop API") => {
    const project = await createProject({ name });
    const { key } = await createApiKey(project.id, "Production server");
    const send = (body: object) =>
      request(app).post("/api/events").set("X-API-Key", key).send({ type: "error", ...body }).expect(201);
    const list = async () => (await request(app).get("/api/incidents").query({ projectId: project.id }).expect(200)).body;
    return { project, send, list };
  };

  test("a new error opens an incident with data from the event", async () => {
    const { project, send, list } = await setup();

    const { body: receipt } = await send({ message: "User 123 failed, password=hunter2", environment: "production", statusCode: 500 });

    const event = await mongoose.connection.collection("events").findOne({});
    const receivedAt = event?.receivedAt.toISOString();
    const [incident, ...others] = await list();
    expect(others).toEqual([]);
    expect(incident).toMatchObject({
      projectId: project.id,
      number: 1,
      title: "User :id failed, password=[REDACTED]",
      description: "User 123 failed, password=[REDACTED]",
      category: "Backend",
      severity: "High",
      status: "open",
      source: "automatic",
      environmentId: project.environments[0]?.id,
      fingerprint: event?.fingerprint,
      occurrenceCount: 1,
      firstSeenAt: receivedAt,
      lastSeenAt: receivedAt,
      latestEventId: receipt.id,
      statusHistory: [],
    });
  });

  test("the list has the summary fields without events or stack traces, and the details add only latestEvent", async () => {
    const { project, send, list } = await setup();
    await createIncident(project.id);
    const event = { message: "Database connection failed", stackTrace: "Error: secret-frame at connect (db.ts:7)" };
    await send(event);
    await send(event);

    const all: Record<string, unknown>[] = await list();
    const listed = all.find((incident) => incident.source === "automatic");
    const { body: details } = await request(app).get(`/api/incidents/${listed?.id}`).expect(200);

    expect(details).toEqual({ ...listed, latestEvent: expect.objectContaining({ stackTrace: event.stackTrace }) });
    expect(listed).toMatchObject({ occurrenceCount: 2, firstSeenAt: expect.any(String), lastSeenAt: expect.any(String) });
    // The exact fields, so a new heavy field cannot slip into the list unnoticed.
    expect(Object.keys(listed ?? {}).sort()).toEqual([
      "category", "createdAt", "description", "environmentId", "fingerprint", "firstSeenAt", "id", "lastSeenAt",
      "latestEventId", "number", "occurrenceCount", "projectId", "severity", "source", "status", "statusHistory",
      "title", "updatedAt",
    ]);
    expect(JSON.stringify(all)).not.toContain("secret-frame");
  });

  test.each([
    ["only the required fields", { message: "Boom" }],
    ["every field", {
      message: "Boom", errorName: "TypeError", stackTrace: "at pay()", environment: "production", service: "api",
      endpoint: "/orders/1", method: "POST", statusCode: 503, responseTime: 12, appVersion: "1.4.0", timestamp: "2026-12-01T10:00:00.000Z",
    }],
  ])("an event with %s gives an incident with every field the model requires", async (_name, body) => {
    const { project, send } = await setup();
    await send(body);

    // Read as MongoDB stores it, so the model cannot fill in a missing field.
    const raw = await incidents().findOne({});
    const required = new IncidentModel({ source: "automatic" }).validateSync()?.errors ?? {};
    expect(Object.keys(required)).toEqual(expect.arrayContaining(["projectId", "number", "title", ...Object.keys(EVENT_FIELDS)]));
    for (const field of [...Object.keys(required), "status", "source", "environmentId", "statusHistory", "createdAt", "updatedAt"]) {
      expect(raw, field).toHaveProperty(field);
    }
    expect(new IncidentModel(raw ?? {}).validateSync()).toBeUndefined();

    const event = await mongoose.connection.collection("events").findOne({});
    expect(String(raw?.projectId)).toBe(project.id);
    expect(raw?.latestEventId).toEqual(event?._id);
    expect(raw?.environmentId).toEqual(event?.environmentId);
    expect(raw?.firstSeenAt).toEqual(event?.receivedAt);
    expect(raw?.lastSeenAt).toEqual(event?.receivedAt);
  });

  // The same events the express-demo app sends.
  const DEMO = { environment: "development", service: "express-demo", method: "GET" };
  const DATABASE_ERROR = {
    ...DEMO, message: "Database connection failed", errorName: "DatabaseError", endpoint: "/api/demo/database-error", statusCode: 500,
  };
  const TIMEOUT_ERROR = {
    ...DEMO, message: "Request timeout", errorName: "TimeoutError", endpoint: "/api/demo/timeout", statusCode: 504,
  };

  test("the same demo error sent five times is one incident, and a timeout opens a second one", async () => {
    const { project, send, list } = await setup();
    const steps = [];

    for (const event of [...Array.from({ length: 5 }, () => DATABASE_ERROR), TIMEOUT_ERROR]) {
      await send(event);
      const { body: stats } = await request(app).get(`/api/projects/${project.id}/events/stats`).expect(200);
      const all: { title: string; occurrenceCount: number }[] = await list();
      const database = all.find(({ title }) => title === DATABASE_ERROR.message);
      steps.push([stats.totalEvents, all.length, database?.occurrenceCount]);
    }

    // Total events, total incidents, database occurrences.
    expect(steps).toEqual([[1, 1, 1], [2, 1, 2], [3, 1, 3], [4, 1, 4], [5, 1, 5], [6, 2, 5]]);
  });

  test("demo errors that differ only in the id are one incident, and its events keep the original messages", async () => {
    const { send, list } = await setup();
    const notFound = (resource: string, id: number) => ({
      ...DEMO, message: `${resource} ${id} not found`, errorName: "NotFoundError", endpoint: `/api/demo/${resource.toLowerCase()}s/:id`, statusCode: 404,
    });
    for (const id of [123, 456, 789]) await send(notFound("User", id));
    await send(notFound("Order", 123));

    const all: { id: string; title: string; occurrenceCount: number }[] = await list();
    expect(all.map(({ title, occurrenceCount }) => [title, occurrenceCount]).sort()).toEqual([
      ["Order :id not found", 1],
      ["User :id not found", 3],
    ]);

    const userIncident = all.find(({ title }) => title === "User :id not found");
    const { body } = await request(app).get(`/api/incidents/${userIncident?.id}/events`).expect(200);
    expect(body.data).toMatchObject([789, 456, 123].map((id) => notFound("User", id)));

    const stored = await mongoose.connection.collection("events").find({ message: /^User/ }).toArray();
    expect(new Set(stored.map(({ fingerprint }) => fingerprint)).size).toBe(1);
  });

  test("a repeated error opens no second incident and keeps the severity the user chose", async () => {
    const { send, list } = await setup();
    await send({ message: "User 1 not found", statusCode: 404 });
    const [{ id, severity }] = await list();
    expect(severity).toBe("Medium");
    await request(app).patch(`/api/incidents/${id}`).send({ severity: "Critical" }).expect(200);

    const { body: receipt } = await send({ message: "User 2 not found", statusCode: 500 });

    const incidentsNow = await list();
    expect(incidentsNow).toHaveLength(1);
    expect(incidentsNow[0]).toMatchObject({ id, severity: "Critical", occurrenceCount: 2, latestEventId: receipt.id });
  });

  test("a repeated error updates the last date and keeps the first one and the original texts", async () => {
    const { send, list } = await setup();
    await send({ message: "User 1 not found" });
    const [before] = await list();
    await send({ message: "User 2 not found" });

    const [after] = await list();
    const events = await mongoose.connection.collection("events").find().sort({ receivedAt: 1, _id: 1 }).toArray();
    expect(after).toMatchObject({ number: before.number, description: "User 1 not found", firstSeenAt: before.firstSeenAt });
    expect(after.lastSeenAt).toBe(events[1]?.receivedAt.toISOString());
  });

  test("a repeated error changes only the occurrence fields and updatedAt", async () => {
    const { send, list } = await setup();
    await send({ message: "User 1 not found", statusCode: 404 });
    const [before] = await list();
    const { body: receipt } = await send({ message: "User 2 not found", statusCode: 500 });

    const [after] = await list();
    const { lastSeenAt, updatedAt } = after;
    expect(after).toEqual({ ...before, occurrenceCount: 2, latestEventId: receipt.id, lastSeenAt, updatedAt });
    expect(Date.parse(lastSeenAt)).toBeGreaterThan(Date.parse(before.lastSeenAt));
    expect(Date.parse(updatedAt)).toBeGreaterThan(Date.parse(before.updatedAt));
  });

  test("two events at the same moment raise the count of an existing incident from 5 to 7", async () => {
    const { send, list } = await setup();
    for (let i = 0; i < 5; i++) await send({ message: "Boom" });
    expect((await list())[0].occurrenceCount).toBe(5);

    await Promise.all([send({ message: "Boom" }), send({ message: "Boom" })]);

    expect(await list()).toEqual([expect.objectContaining({ occurrenceCount: 7 })]);
  });

  test("a repeated error uses no BUG number", async () => {
    const { send, list } = await setup();
    for (let i = 0; i < 3; i++) await send({ message: "Boom" });
    await send({ message: "Connection failed" });

    expect((await list()).map((incident: { number: number }) => incident.number).sort()).toEqual([1, 2]);
  });

  describe("when the error of an existing incident comes back", () => {
    const REOPENED = {
      previousStatus: "resolved", newStatus: "open", triggeredBy: "system", note: "A new matching error was received.",
    };
    const resolvedIncident = async () => {
      const context = await setup();
      await context.send({ message: "Boom" });
      const [{ id }] = await context.list();
      const { body } = await changeStatus(id, { status: "resolved", resolutionNote: "Fixed in 1.4" });
      // The next event must be received in a later millisecond than the resolution.
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { ...context, id, resolved: body };
    };
    const lateEvent = (incident: { projectId: string; fingerprint: string }, receivedAt: Date) => ({
      id: EVENT_ID, projectId: incident.projectId, environmentId: null, fingerprint: incident.fingerprint,
      message: "Boom", normalizedMessage: "Boom", receivedAt,
    });

    test("a resolved incident is reopened, and the old note stays only in the history", async () => {
      const { send, list, id, resolved } = await resolvedIncident();

      const { body: receipt } = await send({ message: "Boom" });

      const [incident, ...others] = await list();
      expect(others).toEqual([]);
      expect(incident).toMatchObject({
        id, status: "open", occurrenceCount: 2, firstSeenAt: resolved.firstSeenAt, latestEventId: receipt.id,
      });
      expect(incident).not.toHaveProperty("resolvedAt");
      expect(incident).not.toHaveProperty("resolutionNote");
      expect(incident.statusHistory).toEqual([
        ...resolved.statusHistory,
        { ...REOPENED, id: expect.any(String), changedAt: expect.any(String) },
      ]);
      expect(resolved.statusHistory[0].note).toBe("Fixed in 1.4");
      expect(Date.parse(incident.statusHistory[1].changedAt)).toBeGreaterThan(Date.parse(resolved.resolvedAt));
    });

    test("reopening keeps the user's edits, every other field and the earlier events", async () => {
      const { project, send, list } = await setup();
      const error = { message: "Boom", environment: "production", statusCode: 500 };
      const { body: first } = await send(error);
      const [{ id }] = await list();
      const edits = { title: "Checkout is down", description: "Seen by support", severity: "Low", category: "Frontend" };
      await request(app).patch(`/api/incidents/${id}`).send(edits).expect(200);
      await changeStatus(id, { status: "investigating" });
      const { body: resolved } = await changeStatus(id, { status: "resolved", resolutionNote: "Fixed in 1.4" });
      await new Promise((resolve) => setTimeout(resolve, 5));

      const { body: second } = await send(error);

      expect(second.incidentId).toBe(id);
      const { resolvedAt, resolutionNote, ...kept } = resolved;
      expect(resolutionNote).toBe("Fixed in 1.4");
      expect(resolvedAt).toEqual(expect.any(String));
      // Everything that is not listed here must be exactly as it was.
      expect(await list()).toEqual([
        {
          ...kept,
          ...edits,
          environmentId: project.environments[0]?.id,
          status: "open",
          occurrenceCount: 2,
          lastSeenAt: second.receivedAt,
          latestEventId: second.id,
          updatedAt: expect.any(String),
          statusHistory: [...resolved.statusHistory, { ...REOPENED, id: expect.any(String), changedAt: expect.any(String) }],
        },
      ]);
      expect(resolved.statusHistory).toHaveLength(2);
      const { body: events } = await request(app).get(`/api/incidents/${id}/events`).expect(200);
      expect(events.data.map((event: { id: string }) => event.id)).toEqual([second.id, first.id]);
    });

    test.each(["open", "investigating"])("an incident that is %s keeps its status and history", async (status) => {
      const { send, list } = await setup();
      await send({ message: "Boom" });
      const [{ id }] = await list();
      if (status === "investigating") await changeStatus(id, { status });
      const [before] = await list();

      await send({ message: "Boom" });

      expect(await list()).toEqual([
        expect.objectContaining({ status, occurrenceCount: 2, statusHistory: before.statusHistory }),
      ]);
    });

    test.each([5, 20])("%i events at the same moment reopen it once, open no incident and are all counted", async (amount) => {
      const { send, list, id } = await resolvedIncident();

      const answers = await Promise.all(Array.from({ length: amount }, () => send({ message: "Boom" })));

      expect(answers.map(({ body }) => body.incidentId)).toEqual(Array(amount).fill(id));
      expect(await mongoose.connection.collection("events").countDocuments()).toBe(amount + 1);
      const [incident, ...others] = await list();
      expect(others).toEqual([]);
      expect(incident).toMatchObject({ id, status: "open", occurrenceCount: amount + 1 });
      expect(incident.statusHistory).toEqual([expect.objectContaining({ newStatus: "resolved" }), expect.objectContaining(REOPENED)]);
    });

    test("a different error opens its own incident and leaves the resolved one as it was", async () => {
      const { send, list, id, resolved } = await resolvedIncident();

      const { body: receipt } = await send({ message: "Connection failed" });

      expect(receipt.incidentId).not.toBe(id);
      const all: { id: string }[] = await list();
      expect(all).toHaveLength(2);
      expect(all.find((incident) => incident.id === id)).toEqual(resolved);
      expect(all.find((incident) => incident.id === receipt.incidentId)).toMatchObject({ status: "open", occurrenceCount: 1 });
    });

    test("a resolved manual report is not reopened by an event with the same title", async () => {
      const { project, send, list } = await setup();
      const manual = await createIncident(project.id, { title: "Boom", description: "Boom" });
      const { body: resolved } = await changeStatus(manual.id, { status: "resolved", resolutionNote: "Fixed in 1.4" });
      await new Promise((resolve) => setTimeout(resolve, 5));

      const { body: receipt } = await send({ message: "Boom" });

      expect(receipt.incidentId).not.toBe(manual.id);
      const all: { id: string }[] = await list();
      expect(all).toHaveLength(2);
      expect(all.find((incident) => incident.id === manual.id)).toEqual(resolved);
    });

    test.each([
      ["before", -1],
      ["at the same moment as", 0],
    ])("an event received %s the resolution is counted without reopening", async (_name, offset) => {
      const { list, resolved } = await resolvedIncident();

      await upsertAutomaticIncident(lateEvent(resolved, new Date(Date.parse(resolved.resolvedAt) + offset)));

      expect(await list()).toEqual([
        expect.objectContaining({
          status: "resolved", occurrenceCount: 2, resolvedAt: resolved.resolvedAt, resolutionNote: "Fixed in 1.4",
          statusHistory: resolved.statusHistory,
        }),
      ]);
    });

    test("an event after the resolution reopens it also when a newer event was already counted", async () => {
      const { list, id, resolved } = await resolvedIncident();
      const newest = new Date(Date.parse(resolved.resolvedAt) + 2000);
      await IncidentModel.updateOne({ _id: id }, { $set: { lastSeenAt: newest } });

      await upsertAutomaticIncident(lateEvent(resolved, new Date(Date.parse(resolved.resolvedAt) + 1000)));

      expect(await list()).toEqual([
        expect.objectContaining({
          status: "open", occurrenceCount: 2, lastSeenAt: newest.toISOString(), latestEventId: resolved.latestEventId,
        }),
      ]);
    });

    test("it can be resolved and reopened again", async () => {
      const { send, list, id } = await resolvedIncident();
      await send({ message: "Boom" });
      await changeStatus(id, { status: "resolved" });
      await new Promise((resolve) => setTimeout(resolve, 5));

      await send({ message: "Boom" });

      const [incident] = await list();
      expect(incident).toMatchObject({ status: "open", occurrenceCount: 3 });
      expect(incident.statusHistory.map(({ triggeredBy }: { triggeredBy: string }) => triggeredBy)).toEqual([
        "user", "system", "user", "system",
      ]);
    });
  });

  test("many events of a new error at the same moment save every event and open one incident", async () => {
    const { send, list } = await setup();

    await Promise.all(Array.from({ length: 20 }, () => send({ message: "Boom" })));

    expect(await mongoose.connection.collection("events").countDocuments()).toBe(20);
    expect(await list()).toEqual([expect.objectContaining({ occurrenceCount: 20 })]);
  });

  test("many events of a new error at the same moment skip no BUG number", async () => {
    const { send, list } = await setup();

    await Promise.all(Array.from({ length: 20 }, () => send({ message: "Boom" })));
    await send({ message: "Connection failed" });

    expect((await list()).map((incident: { number: number }) => incident.number).sort()).toEqual([1, 2]);
  });

  test("an event that finishes late does not move the last date back", async () => {
    const { project, list } = await setup();
    const event = {
      projectId: project.id, environmentId: null, fingerprint: "b".repeat(64), message: "Boom", normalizedMessage: "Boom",
    };
    const [early, late] = [new Date("2026-12-01T10:00:00.000Z"), new Date("2026-12-01T11:00:00.000Z")];

    await upsertAutomaticIncident({ ...event, id: "64b7f0c2a1b2c3d4e5f60722", receivedAt: late });
    await upsertAutomaticIncident({ ...event, id: "64b7f0c2a1b2c3d4e5f60721", receivedAt: early });

    expect(await list()).toEqual([
      expect.objectContaining({
        occurrenceCount: 2, firstSeenAt: early.toISOString(), lastSeenAt: late.toISOString(), latestEventId: "64b7f0c2a1b2c3d4e5f60722",
      }),
    ]);
  });

  describe("events processed in another order than they were received", () => {
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 10, minute));
    // The id order is the opposite of the receivedAt order, so the id cannot decide which event is the latest.
    const event = (projectId: string, minute: number) => ({
      id: `64b7f0c2a1b2c3d4e5f607${99 - minute}`, projectId, environmentId: null, fingerprint: "c".repeat(64),
      message: "Boom", normalizedMessage: "Boom", receivedAt: at(minute),
    });

    test.each([
      ["in order", [1, 2, 3]],
      ["newest first", [3, 2, 1]],
      ["newest in the middle", [2, 3, 1]],
    ])("%s: the latest event and the dates follow receivedAt", async (_name, minutes) => {
      const { project, list } = await setup();
      for (const minute of minutes) await upsertAutomaticIncident(event(project.id, minute));

      expect(await list()).toEqual([
        expect.objectContaining({
          occurrenceCount: 3, firstSeenAt: at(1).toISOString(), lastSeenAt: at(3).toISOString(), latestEventId: event(project.id, 3).id,
        }),
      ]);
    });

    test("at the same moment: every event is counted and the latest one wins", async () => {
      const { project, list } = await setup();
      const minutes = Array.from({ length: 20 }, (_, i) => ((i * 7) % 20) + 1);
      await Promise.all(minutes.map((minute) => upsertAutomaticIncident(event(project.id, minute))));

      expect(await list()).toEqual([
        expect.objectContaining({
          occurrenceCount: 20, firstSeenAt: at(1).toISOString(), lastSeenAt: at(20).toISOString(), latestEventId: event(project.id, 20).id,
        }),
      ]);
    });
  });

  test("the timestamp the app sends does not change the first and last dates", async () => {
    const { send, list } = await setup();
    await send({ message: "Boom", timestamp: "2030-01-01T00:00:00.000Z" });
    const { body: receipt } = await send({ message: "Boom", timestamp: "2020-01-01T00:00:00.000Z" });

    const events = await mongoose.connection.collection("events").find().sort({ receivedAt: 1, _id: 1 }).toArray();
    expect(await list()).toEqual([
      expect.objectContaining({
        firstSeenAt: events[0]?.receivedAt.toISOString(), lastSeenAt: events[1]?.receivedAt.toISOString(), latestEventId: receipt.id,
      }),
    ]);
  });

  describe("every event adds exactly one occurrence", () => {
    test("when parallel requests report several new and known errors", async () => {
      const { send, list } = await setup();
      await send({ message: "Known error" });
      const amounts = { "Known error": 15, "First new error": 10, "Second new error": 5 };
      const messages = Object.entries(amounts).flatMap(([message, amount]) => Array<string>(amount).fill(message));

      await Promise.all(messages.map((message) => send({ message })));

      const counts = (await list()).map(({ title, occurrenceCount }: { title: string; occurrenceCount: number }) => [title, occurrenceCount]);
      expect(counts).toHaveLength(3);
      expect(Object.fromEntries(counts)).toEqual({ ...amounts, "Known error": 16 });
      expect(await mongoose.connection.collection("events").countDocuments()).toBe(31);
    });

    test("while a user edits the incident and changes its status", async () => {
      const { send, list } = await setup();
      await send({ message: "Boom" });
      const [{ id }] = await list();

      await Promise.all([
        ...Array.from({ length: 10 }, () => send({ message: "Boom" })),
        request(app).patch(`/api/incidents/${id}`).send({ severity: "Critical" }).expect(200),
        changeStatus(id, { status: "investigating" }),
        ...Array.from({ length: 10 }, () => send({ message: "Boom" })),
      ]);

      expect(await list()).toEqual([
        expect.objectContaining({ occurrenceCount: 21, severity: "Critical", status: "investigating" }),
      ]);
    });

    test("when another server opens the incident just before this one", async () => {
      const { project, list } = await setup();
      const updateOne = IncidentModel.updateOne.bind(IncidentModel);
      let otherServerWasFirst = false;
      const spy = vi.spyOn(IncidentModel, "updateOne").mockImplementation((async (...args: Parameters<typeof updateOne>) => {
        if (args[2]?.upsert && !otherServerWasFirst) {
          otherServerWasFirst = true;
          await saveAutomatic(project.id, { occurrenceCount: 1 });
        }
        return updateOne(...args);
      }) as never);

      try {
        await upsertAutomaticIncident({
          id: "64b7f0c2a1b2c3d4e5f60721", projectId: project.id, environmentId: null, fingerprint: EVENT_FIELDS.fingerprint,
          message: "Boom", normalizedMessage: "Boom", receivedAt: new Date("2026-12-02T10:00:00.000Z"),
        });
      } finally {
        spy.mockRestore();
      }

      expect(otherServerWasFirst).toBe(true);
      expect(await list()).toEqual([expect.objectContaining({ occurrenceCount: 2, latestEventId: "64b7f0c2a1b2c3d4e5f60721" })]);
    });
  });

  test("different errors and different projects get their own incidents", async () => {
    const shop = await setup();
    const blog = await setup("Blog");

    await shop.send({ message: "Boom" });
    await shop.send({ message: "Connection failed" });
    await blog.send({ message: "Boom" });

    expect(await shop.list()).toHaveLength(2);
    expect(await blog.list()).toHaveLength(1);
  });

  test("the shortest and the longest message both open an incident", async () => {
    const { send, list } = await setup();

    await send({ message: "x" });
    await send({ message: "y".repeat(2000) });

    const titles = (await list()).map((incident: { title: string }) => incident.title);
    expect(titles.sort()).toEqual(["Error: x", `${"y".repeat(119)}…`]);
  });
});

describe("the unique index on project and fingerprint", () => {
  const INDEX = "projectId_1_fingerprint_1";
  const findIndex = async () => (await incidents().indexes()).find(({ name }) => name === INDEX);

  // Puts the index back, also after a failed test.
  afterEach(async () => {
    await clearTestDb();
    await ensureIndexes();
  });

  test("is created in MongoDB by ensureIndexes, which can run again safely", async () => {
    await incidents().dropIndex(INDEX);
    expect(await findIndex()).toBeUndefined();

    await ensureIndexes();
    await ensureIndexes();

    expect(await findIndex()).toMatchObject({
      key: { projectId: 1, fingerprint: 1 }, unique: true, partialFilterExpression: { source: "automatic" },
    });
  });

  test("makes ensureIndexes fail when duplicates are already saved", async () => {
    const project = await createProject();
    await incidents().dropIndex(INDEX);
    await saveAutomatic(project.id);
    await saveAutomatic(project.id, { number: 51 });

    await expect(ensureIndexes()).rejects.toThrow(/indexes of Incident: .*E11000/);
  });

  test("refuses a second automatic incident of the same project only", async () => {
    const shop = await createProject();
    const blog = await createProject({ name: "Blog" });
    await saveAutomatic(shop.id);

    await expect(saveAutomatic(shop.id, { number: 51 })).rejects.toMatchObject({ code: 11000 });
    await expect(saveAutomatic(blog.id)).resolves.toBeDefined();
  });

  test("does not limit manual incidents", async () => {
    const project = await createProject();
    for (let i = 0; i < 3; i++) await createIncident(project.id);

    expect(await incidents().countDocuments({ source: "manual" })).toBe(3);
  });
});

describe("manual reports", () => {
  test("are created without event fields, even when the client sends them", async () => {
    const project = await createProject();
    const { id } = await createIncident(project.id, { source: "automatic", ...EVENT_FIELDS });

    const raw = await incidents().findOne({ _id: new mongoose.Types.ObjectId(id) });

    expect(raw?.source).toBe("manual");
    for (const field of Object.keys(EVENT_FIELDS)) expect(raw).not.toHaveProperty(field);
  });

  test("saved before the new fields existed can still be read, edited and reopened", async () => {
    const project = await createProject();
    const date = new Date("2026-11-01T10:00:00.000Z");
    // Written straight to MongoDB, exactly as an older version saved it.
    const { insertedId } = await incidents().insertOne({
      ...incidentBody(project.id),
      projectId: new mongoose.Types.ObjectId(project.id),
      number: 1,
      status: "resolved",
      environmentId: null,
      source: "manual",
      resolvedAt: date,
      statusHistory: [
        { _id: new mongoose.Types.ObjectId(), previousStatus: "open", newStatus: "resolved", changedAt: date },
      ],
      createdAt: date,
      updatedAt: date,
    });
    const id = String(insertedId);

    expect((await request(app).get(`/api/incidents/${id}`)).status).toBe(200);
    const reopened = await changeStatus(id, { status: "open" });
    expect(reopened.status).toBe(200);
    expect(reopened.body.statusHistory[0]).not.toHaveProperty("triggeredBy");
    expect(reopened.body.statusHistory[1].triggeredBy).toBe("user");

    const edited = await request(app).patch(`/api/incidents/${id}`).send({ title: "Edited title" });
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ title: "Edited title", source: "manual" });
  });
});
