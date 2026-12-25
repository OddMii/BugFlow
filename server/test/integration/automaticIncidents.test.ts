import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../../src/app";
import IncidentModel from "../../src/modules/incidents/incidents.model";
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

// No API creates automatic incidents yet, so the tests save them through the model.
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
