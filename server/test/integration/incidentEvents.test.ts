import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../src/app";
import { createApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import EventModel, { dropReplacedEventIndex } from "../../src/modules/events/events.model";
import { deleteIncident, onIncidentDeleted } from "../../src/modules/incidents/incidents.service";
import { changeStatus, createIncident, createProject, MISSING_ID } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect, hasTransactions } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

const storedEvents = () => mongoose.connection.collection("events").find().sort({ _id: 1 }).toArray();
const linkOf = (event: Record<string, unknown>) => event.incidentId && String(event.incidentId);

// Like the driver's own error: the label tells a transaction to start again.
const connectionLost = () => {
  const error = new mongoose.mongo.MongoNetworkError("connection lost");
  error.addErrorLabel("TransientTransactionError");
  return error;
};

const setup = async () => {
  const project = await createProject();
  const { apiKey, key } = await createApiKey(project.id, "Production server");
  const send = (message: string) =>
    request(app).post("/api/events").set("X-API-Key", key).send({ type: "error", message }).expect(201);
  const list = async (): Promise<{ id: string; occurrenceCount: number; title: string }[]> =>
    (await request(app).get("/api/incidents").query({ projectId: project.id }).expect(200)).body;
  const eventsOf = (id: string, query: object = {}) => request(app).get(`/api/incidents/${id}/events`).query(query);
  const remove = (id: string) => request(app).delete(`/api/incidents/${id}`).expect(204);
  // Saved directly, so the tests can choose the dates.
  const saveEvents = (incidentId: string, dates: Date[]) =>
    EventModel.insertMany(dates.map((receivedAt, i) => ({
      projectId: project.id, apiKeyId: apiKey._id, type: "error", message: `Event ${i}`, incidentId, receivedAt,
    })));
  return { project, send, list, eventsOf, remove, saveEvents };
};

describe("linking events to incidents", () => {
  test("every event of an error gets the id of the same incident", async () => {
    const { send, list } = await setup();
    await send("User 1 not found");
    await send("User 2 not found");
    await send("Connection failed");

    const incidents = await list();
    const events = await storedEvents();
    const idOf = (title: string) => incidents.find((incident) => incident.title === title)?.id;
    expect(events[0]?.incidentId).toBeInstanceOf(mongoose.Types.ObjectId);
    expect(events.map(linkOf)).toEqual([idOf("User :id not found"), idOf("User :id not found"), idOf("Connection failed")]);
  });

  test("simultaneous events of a new error are all linked", async () => {
    const { send, list, eventsOf } = await setup();
    await Promise.all(Array.from({ length: 15 }, () => send("Boom")));

    const [incident] = await list();
    expect(incident?.occurrenceCount).toBe(15);
    expect((await eventsOf(incident?.id ?? "")).body.pagination.total).toBe(15);
  });

  test("every accepted event is linked to the incident with its project and fingerprint, and is found by the incident id", async () => {
    const projects = await Promise.all(["Shop", "Blog"].map(async (name) => {
      const project = await createProject({ name, environments: [{ name: "Production" }, { name: "Staging" }] });
      return { ...project, key: (await createApiKey(project.id, "Server")).key };
    }));
    // Two projects x two environments x two services x two errors = 16 different errors.
    const errors = projects.flatMap(({ key }) => ["Production", "Staging"].flatMap((environment) =>
      ["api", "worker"].flatMap((service) => ["not found", "timed out"].map((text) => ({ key, environment, service, text })))));
    const sendRound = (round: number) => Promise.all(errors.map(async ({ key, text, ...body }) => {
      const event = { type: "error", message: `User ${round} ${text}`, ...body };
      return (await request(app).post("/api/events").set("X-API-Key", key).send(event).expect(201)).body.id as string;
    }));

    const accepted = [...(await sendRound(1)), ...(await sendRound(2))];
    // Resolved incidents are reopened by the third round, and must get those events too.
    const incidentDocs = () => mongoose.connection.collection("incidents").find().toArray();
    for (const { _id } of await incidentDocs()) await changeStatus(String(_id), { status: "resolved" }).expect(200);
    accepted.push(...(await sendRound(3)));

    const incidents = await incidentDocs();
    const events = await storedEvents();
    expect(incidents).toHaveLength(16);
    expect(events.map(({ _id }) => String(_id)).sort()).toEqual([...accepted].sort());
    for (const event of events) {
      const incident = incidents.find(({ _id }) => String(_id) === linkOf(event));
      expect(incident).toMatchObject({ projectId: event.projectId, fingerprint: event.fingerprint, environmentId: event.environmentId });
    }

    const fetched: string[] = [];
    for (const { _id, occurrenceCount, latestEventId } of incidents) {
      const { body } = await request(app).get(`/api/incidents/${_id}/events`).expect(200);
      const ids = body.data.map(({ id }: { id: string }) => id);
      expect(occurrenceCount).toBe(3);
      expect(body.pagination.total).toBe(3);
      expect(ids).toContain(String(latestEventId));
      fetched.push(...ids);
    }
    // Together the incidents give back every event exactly once.
    expect(fetched.sort()).toEqual([...accepted].sort());
  });

  test("an event whose save fails twice is saved on the next try, and the event is counted once", async () => {
    const { send, list, eventsOf } = await setup();
    const spy = vi.spyOn(EventModel, "create")
      .mockRejectedValueOnce(connectionLost())
      .mockRejectedValueOnce(connectionLost());

    try {
      const { body: receipt } = await send("Boom");

      const [incident] = await list();
      expect(spy).toHaveBeenCalledTimes(3);
      expect(incident?.occurrenceCount).toBe(1);
      const { body } = await eventsOf(incident?.id ?? "");
      expect(body.data.map((event: { id: string }) => event.id)).toEqual([receipt.id]);
    } finally {
      spy.mockRestore();
    }
  });

  test("the incident holds no list of events", async () => {
    const { send } = await setup();
    await send("Boom");

    const raw = await mongoose.connection.collection("incidents").findOne({});
    expect(raw).not.toHaveProperty("events");
  });
});

describe("GET /api/incidents/:incidentId/events", () => {
  test("pages through the events, newest first, without gaps or repeats", async () => {
    const { project, eventsOf, saveEvents } = await setup();
    const { id } = await createIncident(project.id);
    const other = await createIncident(project.id);
    await saveEvents(id, [1, 2, 3, 4, 5].map((minute) => new Date(Date.UTC(2026, 11, 1, 10, minute))));
    await saveEvents(other.id, [new Date()]);

    const pages = await Promise.all([1, 2, 3, 4].map(async (page) => (await eventsOf(id, { page, limit: 2 }).expect(200)).body));

    expect(pages.map(({ data }) => data.map((event: { message: string }) => event.message)))
      .toEqual([["Event 4", "Event 3"], ["Event 2", "Event 1"], ["Event 0"], []]);
    expect(pages[1]).toMatchObject({ pagination: { page: 2, limit: 2, total: 5, totalPages: 3, hasNextPage: true } });
  });

  test.each([
    ["no parameters", {}, 10, { page: 1, limit: 10, total: 55, totalPages: 6, hasNextPage: true }],
    ["a smaller limit", { limit: 3 }, 3, { page: 1, limit: 3, total: 55, totalPages: 19, hasNextPage: true }],
    ["the largest limit", { limit: 50 }, 50, { page: 1, limit: 50, total: 55, totalPages: 2, hasNextPage: true }],
    ["the last page", { page: 2, limit: 50 }, 5, { page: 2, limit: 50, total: 55, totalPages: 2, hasNextPage: false }],
    ["a page after the last", { page: 9 }, 0, { page: 9, limit: 10, total: 55, totalPages: 6, hasNextPage: false }],
  ])("with %s returns the right amount and pagination", async (_case, query, count, pagination) => {
    const { project, eventsOf, saveEvents } = await setup();
    const { id } = await createIncident(project.id);
    await saveEvents(id, Array.from({ length: 55 }, (_, second) => new Date(Date.UTC(2026, 11, 1, 10, 0, second))));

    const { body } = await eventsOf(id, query).expect(200);

    expect(body.data).toHaveLength(count);
    expect(body.pagination).toEqual(pagination);
  });

  test.each([
    ["limit", "0"], ["limit", "-1"], ["limit", "51"], ["limit", "2.5"], ["limit", "abc"], ["limit", ""],
    ["page", "0"], ["page", "-1"], ["page", "abc"],
  ])("refuses %s=%s and names the field", async (field, value) => {
    const { project, eventsOf } = await setup();
    const { id } = await createIncident(project.id);

    const { body } = await eventsOf(id, { [field]: value }).expect(400);

    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details).toEqual([expect.objectContaining({ field: `query.${field}` })]);
  });

  test.each(["not-an-id", "123", `${MISSING_ID}0`])("refuses the invalid incident id %s", async (id) => {
    const { body } = await request(app).get(`/api/incidents/${id}/events`).expect(400);

    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details).toEqual([expect.objectContaining({ field: "params.incidentId" })]);
  });

  test("pages through the events, oldest first", async () => {
    const { project, eventsOf, saveEvents } = await setup();
    const { id } = await createIncident(project.id);
    await saveEvents(id, [3, 1, 2].map((minute) => new Date(Date.UTC(2026, 11, 1, 10, minute))));

    const pages = await Promise.all([1, 2].map(async (page) => (await eventsOf(id, { page, limit: 2, sort: "oldest" }).expect(200)).body));

    expect(pages.map(({ data }) => data.map((event: { message: string }) => event.message)))
      .toEqual([["Event 1", "Event 2"], ["Event 0"]]);
  });

  test.each([
    ["oldest", Array.from({ length: 10 }, (_, i) => `Event ${10 + i}`)],
    ["newest", Array.from({ length: 10 }, (_, i) => `Event ${14 - i}`)],
  ])("sorts all the events before it cuts the page: page=2&limit=10&sort=%s", async (sort, expected) => {
    const { project, saveEvents } = await setup();
    const { id } = await createIncident(project.id);
    await saveEvents(id, Array.from({ length: 25 }, (_, second) => new Date(Date.UTC(2026, 11, 1, 10, 0, second))));

    const { body } = await request(app).get(`/api/incidents/${id}/events?page=2&limit=10&sort=${sort}`).expect(200);

    expect(body.data.map((event: { message: string }) => event.message)).toEqual(expected);
    expect(body.pagination).toEqual({ page: 2, limit: 10, total: 25, totalPages: 3, hasNextPage: true });
  });

  test("refuses to sort by a field name", async () => {
    const { project, eventsOf } = await setup();
    const { id } = await createIncident(project.id);

    await eventsOf(id, { sort: "receivedAt" }).expect(400);
  });

  test.each(["newest", "oldest"])("events with the same date are ordered by id with sort=%s", async (sort) => {
    const { project, eventsOf, saveEvents } = await setup();
    const { id } = await createIncident(project.id);
    const saved = await saveEvents(id, Array.from({ length: 9 }, () => new Date("2026-12-01T10:00:00.000Z")));
    const expected = saved.map((event) => String(event._id)).sort();
    if (sort === "newest") expected.reverse();

    const ids: string[] = [];
    for (const page of [1, 2, 3]) {
      const { body } = await eventsOf(id, { page, limit: 3, sort });
      ids.push(...body.data.map((event: { id: string }) => event.id));
    }
    expect(ids).toEqual(expected);
  });

  test.each([1, -1] as const)("reads from the index and sorts nothing in memory (direction %i)", async (direction) => {
    const plan = JSON.stringify(
      await EventModel.find({ incidentId: MISSING_ID }).sort({ receivedAt: direction, _id: direction }).skip(2).limit(2).explain("queryPlanner"),
    );
    expect(plan).toContain("incidentId_1_receivedAt_-1__id_-1");
    expect(plan).not.toContain('"stage":"SORT"');
  });

  test("the replaced index is dropped, the other indexes stay, and a second run is safe", async () => {
    const names = async () => (await EventModel.collection.indexes()).map(({ name }) => name).sort();
    const before = await names();
    await EventModel.collection.createIndex({ incidentId: 1, receivedAt: -1 });
    expect(await names()).toContain("incidentId_1_receivedAt_-1");

    await dropReplacedEventIndex();
    await dropReplacedEventIndex();

    expect(await names()).toEqual(before);
  });

  test("a manual incident has no events, and an unknown one is a 404", async () => {
    const { project, eventsOf } = await setup();
    const { id } = await createIncident(project.id);

    expect((await eventsOf(id).expect(200)).body).toEqual({ data: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0, hasNextPage: false } });
    await eventsOf(MISSING_ID).expect(404);
  });
});

describe("deleting an incident", () => {
  test("keeps its events without the link, and leaves other incidents alone", async () => {
    const { project, send, list, eventsOf, remove } = await setup();
    await send("Boom");
    await send("Boom");
    await send("Other");
    const before = await storedEvents();
    const incidents = await list();
    const boom = incidents.find(({ title }) => title === "Boom")?.id ?? "";
    const other = incidents.find(({ title }) => title === "Other")?.id;

    await remove(boom);

    const after = await storedEvents();
    const { incidentId: _link, ...first } = before[0] ?? {};
    expect(after[0]).toEqual(first);
    expect(after.map(linkOf)).toEqual([undefined, undefined, other]);
    await eventsOf(boom).expect(404);
    expect((await request(app).get(`/api/projects/${project.id}/events/stats`)).body.totalEvents).toBe(3);
  });

  test("the same error then opens a new incident that has only the new event", async () => {
    const { send, list, eventsOf, remove } = await setup();
    await send("Boom");
    const [old] = await list();
    await remove(old?.id ?? "");
    const { body: receipt } = await send("Boom");

    const incidents = await list();
    expect(incidents).toEqual([expect.objectContaining({ number: 2, occurrenceCount: 1 })]);
    const { body } = await eventsOf(incidents[0]?.id ?? "");
    expect(body.data.map((event: { id: string }) => event.id)).toEqual([receipt.id]);
  });

  test("an unknown incident is a 404 and changes no event", async () => {
    const { send } = await setup();
    await send("Boom");
    const before = await storedEvents();

    await request(app).delete(`/api/incidents/${MISSING_ID}`).expect(404);
    expect(await storedEvents()).toEqual(before);
  });

  test("leaves no link when the incident is deleted just before an event is saved with its id", async () => {
    const { send, list } = await setup();
    await send("Boom");
    const [incident] = await list();
    const transactions = await hasTransactions();
    const create = EventModel.create.bind(EventModel) as (...args: unknown[]) => Promise<unknown>;
    let deletion: Promise<void> | undefined;
    const spy = vi.spyOn(EventModel, "create").mockImplementationOnce((async (...args: unknown[]) => {
      deletion = deleteIncident(incident?.id ?? "");
      // With transactions the deletion waits for the event, so waiting for it here would block both.
      if (!transactions) await deletion;
      return create(...args);
    }) as never);

    try {
      await send("Boom");
      expect(spy).toHaveBeenCalledOnce();
      await deletion;
    } finally {
      spy.mockRestore();
    }

    expect((await storedEvents()).map(linkOf)).toEqual([undefined, undefined]);
  });

  test("leaves no link when an event is linked while the deletion runs", async () => {
    const { project, remove, saveEvents } = await setup();
    const { id } = await createIncident(project.id);
    let linked = false;
    // Runs after the links were removed and before the incident is gone.
    const stop = onIncidentDeleted(async () => {
      if (linked) return;
      linked = true;
      await saveEvents(id, [new Date()]);
    });

    try {
      await remove(id);
    } finally {
      stop();
    }

    expect((await storedEvents()).map(linkOf)).toEqual([undefined]);
  });

  test("leaves no broken link when events keep arriving", async () => {
    const { send, list, remove } = await setup();
    await send("Boom");
    const [incident] = await list();

    await Promise.all([
      ...Array.from({ length: 10 }, () => send("Boom")),
      remove(incident?.id ?? ""),
      ...Array.from({ length: 10 }, () => send("Boom")),
    ]);

    const existing = (await list()).map(({ id }) => id);
    const links = (await storedEvents()).map(linkOf).filter(Boolean);
    expect(await storedEvents()).toHaveLength(21);
    expect(links.filter((id) => !existing.includes(String(id)))).toEqual([]);
  });
});

test("each event of an incident has exactly the agreed fields", async () => {
  const project = await createProject();
  const { key } = await createApiKey(project.id, "Production server");
  const sent = {
    type: "error", message: "Database connection failed", errorName: "Error", environment: "Production",
    service: "users-service", endpoint: "/api/users", method: "GET", statusCode: 500, responseTime: 120,
    appVersion: "1.2.0", stackTrace: "Error: Database connection failed...", timestamp: "2026-12-26T10:00:00.000Z",
  };
  const receipt = (await request(app).post("/api/events").set("X-API-Key", key).send(sent).expect(201)).body;

  const { body } = await request(app).get(`/api/incidents/${receipt.incidentId}/events`).expect(200);

  expect(body.data).toEqual([
    { ...sent, id: receipt.id, incidentId: receipt.incidentId, projectId: project.id, receivedAt: receipt.receivedAt },
  ]);
});

describe("latestEvent in GET /api/incidents/:id", () => {
  const detailsOf = async (id = "") => (await request(app).get(`/api/incidents/${id}`).expect(200)).body;

  test("is the newest event, in the same shape as in the events list, and is not saved in the incident", async () => {
    const { send, list, eventsOf } = await setup();
    await send("User 1 not found");
    const { body: receipt } = await send("User 2 not found");
    const [incident] = await list();

    const details = await detailsOf(incident?.id);

    expect(details).toMatchObject({ ...incident, latestEventId: receipt.id });
    expect(details.latestEvent).toEqual((await eventsOf(incident?.id ?? "")).body.data[0]);
    expect(details.latestEvent).toMatchObject({ id: receipt.id, message: "User 2 not found" });
    expect(await mongoose.connection.collection("incidents").findOne({})).not.toHaveProperty("latestEvent");
  });

  test("is null when the event is missing or belongs to another incident", async () => {
    const { project, send, list } = await setup();
    const { body: receipt } = await send("Boom");
    const [incident] = await list();
    const other = await createIncident(project.id);
    const _id = new mongoose.Types.ObjectId(receipt.id as string);

    await EventModel.updateOne({ _id }, { incidentId: other.id });
    expect(await detailsOf(incident?.id)).toEqual({ ...incident, latestEvent: null });

    await EventModel.deleteOne({ _id });
    expect(await detailsOf(incident?.id)).toEqual({ ...incident, latestEvent: null });
  });

  test("is null for a manual incident", async () => {
    const { project } = await setup();
    const { id } = await createIncident(project.id);

    expect((await detailsOf(id)).latestEvent).toBeNull();
  });
});
