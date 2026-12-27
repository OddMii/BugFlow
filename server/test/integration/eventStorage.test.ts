import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import EventModel from "../../src/modules/events/events.model";
import { createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

const setup = async () => {
  const project = await createProject();
  const { apiKey } = await createApiKey(project.id, "Production server");
  return { project, apiKey };
};

describe("event storage", () => {
  test("saves a standalone event linked to a project and an API key", async () => {
    const { project, apiKey } = await setup();

    const saved = await EventModel.create({
      projectId: project.id,
      apiKeyId: apiKey._id,
      type: "error",
      message: "Connection failed",
    });

    // Read it back as MongoDB stores it, not through the model.
    const raw = await mongoose.connection.db?.collection("events").findOne({ _id: saved._id });
    expect(String(raw?.projectId)).toBe(project.id);
    expect(String(raw?.apiKeyId)).toBe(String(apiKey._id));
    expect(raw).toMatchObject({ type: "error", message: "Connection failed", environmentId: null });
    expect(raw?.timestamp).toBeInstanceOf(Date);
    expect(raw?.receivedAt).toBeInstanceOf(Date);
  });

  test("does not put events inside the project or the API key", async () => {
    const { project, apiKey } = await setup();
    await EventModel.create({ projectId: project.id, apiKeyId: apiKey._id, type: "error", message: "Boom" });

    const db = mongoose.connection.db;
    const rawProject = await db?.collection("projects").findOne({});
    const rawKey = await db?.collection("apiKeys").findOne({});
    expect(Object.keys(rawProject ?? {})).not.toContain("events");
    expect(Object.keys(rawKey ?? {})).not.toContain("events");
    expect(await db?.collection("events").countDocuments()).toBe(1);
  });

  test("one project and one key can have many events, newest first", async () => {
    const { project, apiKey } = await setup();
    const base = { projectId: project.id, apiKeyId: apiKey._id, type: "error" as const };
    await EventModel.create({ ...base, message: "first", receivedAt: new Date("2026-01-01") });
    await EventModel.create({ ...base, message: "second", receivedAt: new Date("2026-01-02") });

    const byProject = await EventModel.find({ projectId: project.id }).sort({ receivedAt: -1 });
    const byKey = await EventModel.find({ apiKeyId: apiKey._id }).sort({ receivedAt: -1 });
    expect(byProject.map((event) => event.message)).toEqual(["second", "first"]);
    expect(byKey).toHaveLength(2);
  });

  test("builds the indexes in MongoDB", async () => {
    await EventModel.syncIndexes();
    const indexes = (await EventModel.collection.indexes()).map((index) => index.key);
    expect(indexes).toContainEqual({ projectId: 1, receivedAt: -1 });
    expect(indexes).toContainEqual({ apiKeyId: 1, receivedAt: -1 });
    expect(indexes).toContainEqual({ projectId: 1, fingerprint: 1 });
  });

  test("refuses an event without a project or a key", async () => {
    await expect(EventModel.create({ type: "error", message: "Boom" })).rejects.toThrow();
  });
});
