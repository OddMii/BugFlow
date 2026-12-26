import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../../src/app";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import IncidentModel from "../../src/modules/incidents/incidents.model";
import { upsertAutomaticIncident } from "../../src/modules/incidents/incidents.service";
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

  test("a repeated error uses no BUG number", async () => {
    const { send, list } = await setup();
    for (let i = 0; i < 3; i++) await send({ message: "Boom" });
    await send({ message: "Connection failed" });

    expect((await list()).map((incident: { number: number }) => incident.number).sort()).toEqual([1, 2]);
  });

  test("a repeated error is counted on a resolved incident without reopening it", async () => {
    const { send, list } = await setup();
    await send({ message: "Boom" });
    const [{ id }] = await list();
    await changeStatus(id, { status: "resolved" });

    await send({ message: "Boom" });

    expect(await list()).toEqual([expect.objectContaining({ id, status: "resolved", occurrenceCount: 2 })]);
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
