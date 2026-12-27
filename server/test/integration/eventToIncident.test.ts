import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../../src/app";
import EventModel from "../../src/modules/events/events.model";
import IncidentModel from "../../src/modules/incidents/incidents.model";
import { createIncident, createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

const PAYLOAD = {
  type: "error",
  message: "Database connection failed",
  errorName: "Error",
  environment: "development",
  service: "users-service",
  endpoint: "/api/users",
  method: "GET",
  statusCode: 500,
};

// The project and the key are made through the API, like a real user does.
const setup = async () => {
  const project = await createProject({ environments: [{ name: "Development" }, { name: "Production" }] });
  const { body } = await request(app).post("/api/api-keys").send({ projectId: project.id, name: "Test key" }).expect(201);
  return { project, key: body.key as string, keyId: body.id as string };
};
const send = (key: string, body: object) => request(app).post("/api/events").set("X-API-Key", key).send(body);

// Reads the event and the incident of an answer from MongoDB, and checks that they are linked.
const readSaved = async (receipt: { id: string; incidentId: string }) => {
  const event = await EventModel.findById(receipt.id).lean();
  const incident = await IncidentModel.findById(receipt.incidentId).lean();
  if (!event || !incident) throw new Error("The event or its incident is not in MongoDB");
  expect(String(event.incidentId)).toBe(String(incident._id));
  expect(String(incident.latestEventId)).toBe(String(event._id));
  expect(event.fingerprint).toMatch(/^[0-9a-f]{64}$/);
  expect(incident.fingerprint).toBe(event.fingerprint);
  return { event, incident };
};

const expectNothingSaved = async () => {
  expect(await EventModel.countDocuments()).toBe(0);
  expect(await IncidentModel.countDocuments()).toBe(0);
};

describe("an accepted event", () => {
  test("is saved and opens a new automatic incident that is linked to it", async () => {
    const { project, key, keyId } = await setup();

    const response = await send(key, PAYLOAD);

    expect(response.status).toBe(201);
    const { event, incident } = await readSaved(response.body);
    expect(event).toMatchObject(PAYLOAD);
    expect(String(event.projectId)).toBe(project.id);
    expect(String(event.apiKeyId)).toBe(keyId);
    expect(event.receivedAt.toISOString()).toBe(response.body.receivedAt);
    expect(incident).toMatchObject({
      source: "automatic", status: "open", occurrenceCount: 1, severity: "High", title: PAYLOAD.message,
      description: PAYLOAD.message, category: "Backend", number: 1, statusHistory: [],
      firstSeenAt: event.receivedAt, lastSeenAt: event.receivedAt,
    });
    expect(String(incident.projectId)).toBe(project.id);
    expect(await EventModel.countDocuments()).toBe(1);
    expect(await IncidentModel.countDocuments()).toBe(1);
  });

  test("and its incident are linked in the answers of the API too", async () => {
    const { key } = await setup();
    const { body: receipt } = await send(key, PAYLOAD).expect(201);

    const { body: incident } = await request(app).get(`/api/incidents/${receipt.incidentId}`).expect(200);
    const { body: events } = await request(app).get(`/api/incidents/${receipt.incidentId}/events`).expect(200);

    expect(incident).toMatchObject({ id: receipt.incidentId, source: "automatic", latestEventId: receipt.id });
    expect(incident.latestEvent).toMatchObject({ ...PAYLOAD, id: receipt.id, incidentId: receipt.incidentId });
    expect(events.data).toEqual([incident.latestEvent]);
  });

  test.each([[500, "High"], [404, "Medium"]])("with status code %i gives severity %s", async (statusCode, severity) => {
    const { key } = await setup();

    const { body } = await send(key, { ...PAYLOAD, statusCode }).expect(201);

    expect((await readSaved(body)).incident.severity).toBe(severity);
  });

  test("needs only a type and a message", async () => {
    const { key } = await setup();

    const { body } = await send(key, { type: "error", message: "Boom" }).expect(201);

    const { event, incident } = await readSaved(body);
    for (const field of ["errorName", "environment", "service", "endpoint", "method", "statusCode"]) {
      expect(event).not.toHaveProperty(field);
    }
    expect(incident).toMatchObject({ title: "Boom", severity: "Medium", environmentId: null });
  });

  test("with a known environment links the event and the incident to it", async () => {
    const { project, key } = await setup();
    const production = project.environments.find(({ name }) => name === "Production");
    expect(production).toBeDefined();

    const { body } = await send(key, { ...PAYLOAD, environment: "production" }).expect(201);

    const { event, incident } = await readSaved(body);
    expect(String(event.environmentId)).toBe(production?.id);
    expect(String(incident.environmentId)).toBe(production?.id);
  });

  test("with an unknown environment has no environment id, and the event keeps the sent name", async () => {
    const { key } = await setup();

    const { body } = await send(key, { ...PAYLOAD, environment: "staging" }).expect(201);

    const { event, incident } = await readSaved(body);
    expect(event).toMatchObject({ environment: "staging", environmentId: null });
    expect(incident.environmentId).toBeNull();
  });

  test("opens its own incident when a manual one has the same title, and leaves the manual one as it was", async () => {
    const { project, key } = await setup();
    const manual = await createIncident(project.id, { title: PAYLOAD.message });
    const before = await IncidentModel.findById(manual.id).lean();

    const { body } = await send(key, PAYLOAD).expect(201);

    const { incident } = await readSaved(body);
    expect(String(incident._id)).not.toBe(manual.id);
    expect(incident.source).toBe("automatic");
    expect(await IncidentModel.findById(manual.id).lean()).toEqual(before);
    expect(await IncidentModel.countDocuments()).toBe(2);
  });
});

describe("a rejected event saves no event and no incident", () => {
  test("invalid API key: 401", async () => {
    await setup();

    const response = await send("bf_unknown", PAYLOAD);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_API_KEY");
    await expectNothingSaved();
  });

  test.each([
    ["no message", { ...PAYLOAD, message: undefined }],
    ["an unknown type", { ...PAYLOAD, type: "warning" }],
    ["a bad status code", { ...PAYLOAD, statusCode: 999 }],
  ])("invalid payload, %s: 400", async (_label, body) => {
    const { key } = await setup();

    const response = await send(key, body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    await expectNothingSaved();
  });
});
