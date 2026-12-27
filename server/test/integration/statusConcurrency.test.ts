import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../src/app";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import IncidentModel from "../../src/modules/incidents/incidents.model";
import { changeStatus, createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterEach(() => vi.restoreAllMocks());
afterAll(dropAndDisconnect);

interface Change { previousStatus: string; newStatus: string; triggeredBy: string; changedAt: string }

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

const setup = async () => {
  const project = await createProject();
  const { key } = await createApiKey(project.id, "Production server");
  const send = () => request(app).post("/api/events").set("X-API-Key", key).send({ type: "error", message: "Boom" }).expect(201);
  const id = (await send()).body.incidentId as string;
  const read = async () => (await request(app).get(`/api/incidents/${id}`).expect(200)).body;
  return { id, send, read };
};

// The rules that must hold after any mix of user changes and new events.
const expectConsistent = async (read: () => ReturnType<Awaited<ReturnType<typeof setup>>["read"]>) => {
  const incident = await read();
  const history: Change[] = incident.statusHistory;

  // Every record starts where the one before it ended.
  expect(history.map(({ previousStatus }) => previousStatus)).toEqual(["open", ...history.map(({ newStatus }) => newStatus)].slice(0, -1));
  expect(incident.status).toBe(history.at(-1)?.newStatus ?? "open");
  expect("resolvedAt" in incident).toBe(incident.status === "resolved");
  for (const change of history.filter(({ triggeredBy }) => triggeredBy === "system")) {
    expect(change).toMatchObject({ previousStatus: "resolved", newStatus: "open" });
  }
  // A resolved incident has no error from after its resolution.
  if (incident.status === "resolved") {
    expect(Date.parse(incident.lastSeenAt)).toBeLessThanOrEqual(Date.parse(incident.resolvedAt));
  }
  expect(incident.occurrenceCount).toBe(await mongoose.connection.collection("events").countDocuments());
  return incident;
};

// Runs `before` after the server checked the status and chose the date, but before it writes the change.
const beforeStatusWrite = (before: () => Promise<unknown>) => {
  const write = IncidentModel.findOneAndUpdate.bind(IncidentModel);
  vi.spyOn(IncidentModel, "findOneAndUpdate").mockImplementationOnce((async (...args: Parameters<typeof write>) => {
    await tick();
    await before();
    return write(...args);
  }) as never);
};

describe("an event that arrives while the user changes the status", () => {
  test.each(["open", "investigating"])("reopens an %s incident that is being resolved", async (status) => {
    const { id, send, read } = await setup();
    if (status === "investigating") await changeStatus(id, { status }).expect(200);
    beforeStatusWrite(send);

    const answer = await changeStatus(id, { status: "resolved", resolutionNote: "Fixed" }).expect(200);

    const incident = await expectConsistent(read);
    expect(answer.body).toMatchObject({ status: "open", occurrenceCount: 2 });
    expect(incident.statusHistory.slice(-2)).toMatchObject([
      { previousStatus: status, newStatus: "resolved", triggeredBy: "user", note: "Fixed" },
      { previousStatus: "resolved", newStatus: "open", triggeredBy: "system" },
    ]);
  });

  test("reopens first, so the user's reopen is refused and adds no second record", async () => {
    const { id, send, read } = await setup();
    await changeStatus(id, { status: "resolved" }).expect(200);
    beforeStatusWrite(send);

    await changeStatus(id, { status: "open" }).expect(409);

    const incident = await expectConsistent(read);
    expect(incident.statusHistory.map(({ triggeredBy }: Change) => triggeredBy)).toEqual(["user", "system"]);
  });
});

describe("events and status changes at the same moment", () => {
  test.each<[string, string[], string]>([
    ["resolve an open incident", [], "resolved"],
    ["start investigating an open incident", [], "investigating"],
    ["resolve an investigating incident", ["investigating"], "resolved"],
    ["reopen a resolved incident", ["resolved"], "open"],
  ])("stay consistent: %s", async (_name, earlier, target) => {
    // Several rounds, because the order of the requests is different every time.
    for (let round = 0; round < 5; round++) {
      await clearTestDb();
      const { id, send, read } = await setup();
      for (const status of earlier) await changeStatus(id, { status }).expect(200);
      await tick();

      const half = () => Array.from({ length: 5 }, () => send());
      const [change] = await Promise.all([changeStatus(id, { status: target }), ...half(), ...half()]);

      expect([200, 409]).toContain(change.status);
      const incident = await expectConsistent(read);
      expect(incident.occurrenceCount).toBe(11);
    }
  });

  test("several users and events change a resolved incident without a broken history", async () => {
    const { id, send, read } = await setup();

    for (let round = 0; round < 5; round++) {
      await Promise.all([
        changeStatus(id, { status: "resolved" }),
        changeStatus(id, { status: "investigating" }),
        send(),
        changeStatus(id, { status: "open" }),
        send(),
        changeStatus(id, { status: "resolved" }),
        send(),
      ]);
      await expectConsistent(read);
    }
  });
});
