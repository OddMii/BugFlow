import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../src/app";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import EventModel from "../../src/modules/events/events.model";
import { changeStatus, createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect, hasTransactions } from "./testDb";

let transactions = false;
beforeAll(async () => {
  await connectTestDb();
  transactions = await hasTransactions();
});
beforeEach(clearTestDb);
afterEach(() => vi.restoreAllMocks());
afterAll(dropAndDisconnect);

const collection = (name: string) => mongoose.connection.collection(name);
const incidents = () => collection("incidents").find().toArray();
const eventCount = () => collection("events").countDocuments();

const setup = async () => {
  const project = await createProject();
  const { key } = await createApiKey(project.id, "Server");
  const send = (message = "Boom") => request(app).post("/api/events").set("X-API-Key", key).send({ type: "error", message });
  const failSaving = () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    return vi.spyOn(EventModel, "create").mockRejectedValue(new Error("save failed"));
  };
  return { send, failSaving };
};

// Runs on both kinds of MongoDB; only the known limit without transactions differs.
describe("an event that cannot be saved", () => {
  test("changes the count of its incident only when the database has no transactions", async () => {
    const { send, failSaving } = await setup();
    for (let i = 0; i < 5; i++) await send().expect(201);
    const [before] = await incidents();
    failSaving();

    await send().expect(500);

    const [after] = await incidents();
    expect(await eventCount()).toBe(5);
    if (transactions) expect(after).toEqual(before);
    else expect(after?.occurrenceCount).toBe(6);
  });

  test("opens no incident and uses no BUG number when the database has transactions", async () => {
    const { send, failSaving } = await setup();
    const spy = failSaving();
    await send().expect(500);
    expect(await incidents()).toHaveLength(transactions ? 0 : 1);

    spy.mockRestore();
    await send().expect(201);

    expect(await incidents()).toEqual([expect.objectContaining({ number: 1, occurrenceCount: transactions ? 1 : 2 })]);
  });

  test("leaves a resolved incident resolved when the database has transactions", async () => {
    const { send, failSaving } = await setup();
    const { body } = await send().expect(201);
    await changeStatus(body.incidentId, { status: "resolved", resolutionNote: "Fixed" }).expect(200);
    failSaving();

    await send().expect(500);

    const [incident] = await incidents();
    expect(incident?.status).toBe(transactions ? "resolved" : "open");
    expect(incident?.resolutionNote).toBe(transactions ? "Fixed" : undefined);
  });
});

test("many simultaneous events are all saved and counted, with one incident per error", async () => {
  const { send } = await setup();

  const answers = await Promise.all(Array.from({ length: 60 }, (_, i) => send(["Boom", "Crash", "Timeout"][i % 3])));

  expect(answers.map(({ status }) => status)).toEqual(Array(60).fill(201));
  expect(answers.filter(({ body }) => !body.incidentId)).toEqual([]);
  const saved = await incidents();
  expect(saved.map(({ occurrenceCount }) => occurrenceCount)).toEqual([20, 20, 20]);
  for (const { _id } of saved) expect(await collection("events").countDocuments({ incidentId: _id })).toBe(20);
});
