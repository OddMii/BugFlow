import { describe, expect, test } from "vitest";
import IncidentModel, {
  DESCRIPTION_MAX_LENGTH,
  RESOLUTION_NOTE_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "../../../../src/modules/incidents/incidents.model";
import { normalizeError } from "../../../../src/shared/http/normalizeError";

const PROJECT_ID = "64b7f0c2a1b2c3d4e5f60718";
const ENV_ID = "64b7f0c2a1b2c3d4e5f60719";

const valid = () => ({
  projectId: PROJECT_ID,
  number: 1,
  title: "Checkout button does nothing",
  description: "Clicking pay has no effect",
  category: "Functional",
  severity: "High",
  environmentId: ENV_ID,
  stepsToReproduce: "Open the cart, click Pay",
  affectedUrl: "https://shop.example.com/cart",
});

// Checks the rules of the schema without needing a database. Returns the names of the fields that failed.
const failedFields = async (data: object) => {
  const error = await new IncidentModel(data).validate().then(
    () => undefined,
    (thrown: unknown) => thrown,
  );
  return error === undefined ? [] : (normalizeError(error).details ?? []).map((detail) => detail.field);
};

describe("incident model", () => {
  test("accepts a complete incident", async () => {
    expect(await failedFields(valid())).toEqual([]);
  });

  test("sets the defaults: open, manual, unknown environment, no history", () => {
    const incident = new IncidentModel({ ...valid(), environmentId: undefined });

    expect(incident.status).toBe("open");
    expect(incident.source).toBe("manual");
    expect(incident.environmentId).toBeNull();
    expect(incident.statusHistory).toHaveLength(0);
  });

  test("needs a project, number, title, description, category and severity", async () => {
    expect(await failedFields({})).toEqual(
      expect.arrayContaining(["projectId", "number", "title", "description", "category", "severity"]),
    );
  });

  test("rejects values that are too short, too long or not allowed", async () => {
    const fields = await failedFields({
      ...valid(),
      number: 0,
      title: "a",
      description: "x".repeat(DESCRIPTION_MAX_LENGTH + 1),
      category: "Cosmetic",
      severity: "Urgent",
      status: "closed",
      source: "ai",
    });

    expect(fields).toEqual(
      expect.arrayContaining(["number", "title", "description", "category", "severity", "status", "source"]),
    );
  });

  test("rejects a title that is too long", async () => {
    expect(await failedFields({ ...valid(), title: "x".repeat(TITLE_MAX_LENGTH + 1) })).toEqual(["title"]);
  });

  test("rejects an affected URL that is not a URL", async () => {
    expect(await failedFields({ ...valid(), affectedUrl: "not a url" })).toEqual(["affectedUrl"]);
  });

  test("saves nothing for an empty optional text", () => {
    const incident = new IncidentModel({ ...valid(), affectedUrl: "  ", stepsToReproduce: "" });

    expect(incident.affectedUrl).toBeUndefined();
    expect(incident.stepsToReproduce).toBeUndefined();
  });

  test("accepts a resolved incident with a date, a note and its history", async () => {
    const resolved = {
      ...valid(),
      status: "resolved",
      resolvedAt: new Date(),
      resolutionNote: "Fixed the handler",
      statusHistory: [{ previousStatus: "open", newStatus: "resolved", note: "Fixed the handler" }],
    };

    expect(await failedFields(resolved)).toEqual([]);
  });

  test("rejects a resolution date or note on an incident that is not resolved", async () => {
    const fields = await failedFields({ ...valid(), resolvedAt: new Date(), resolutionNote: "Done" });

    expect(fields).toEqual(expect.arrayContaining(["resolvedAt", "resolutionNote"]));
  });

  test("rejects a resolution note that is too long", async () => {
    const fields = await failedFields({
      ...valid(),
      status: "resolved",
      resolutionNote: "x".repeat(RESOLUTION_NOTE_MAX_LENGTH + 1),
    });

    expect(fields).toEqual(["resolutionNote"]);
  });

  test("rejects a history record with a wrong status", async () => {
    const fields = await failedFields({ ...valid(), statusHistory: [{ previousStatus: "open", newStatus: "done" }] });

    expect(fields).toEqual(["statusHistory.0.newStatus"]);
  });

  test.each(["user", "system"])("accepts a history record triggered by %s", async (triggeredBy) => {
    const statusHistory = [{ previousStatus: "resolved", newStatus: "open", triggeredBy }];

    expect(await failedFields({ ...valid(), statusHistory })).toEqual([]);
    expect(new IncidentModel({ ...valid(), statusHistory }).statusHistory[0]?.triggeredBy).toBe(triggeredBy);
  });

  test("an old history record without triggeredBy stays valid and stays without it", async () => {
    const statusHistory = [{ previousStatus: "resolved", newStatus: "open" }];

    expect(await failedFields({ ...valid(), statusHistory })).toEqual([]);
    const json: unknown = JSON.parse(JSON.stringify(new IncidentModel({ ...valid(), statusHistory })));
    expect(json).not.toHaveProperty("statusHistory.0.triggeredBy");
  });

  test("rejects an unknown triggeredBy", async () => {
    const statusHistory = [{ previousStatus: "resolved", newStatus: "open", triggeredBy: "robot" }];

    expect(await failedFields({ ...valid(), statusHistory })).toEqual(["statusHistory.0.triggeredBy"]);
  });

  test("sends id instead of _id, also in the history, and no version key", () => {
    const incident = new IncidentModel({
      ...valid(),
      statusHistory: [{ previousStatus: "open", newStatus: "investigating" }],
    });

    const json = incident.toJSON() as unknown as Record<string, unknown> & { statusHistory: object[] };

    expect(json.id).toBe(String(incident._id));
    expect(json).not.toHaveProperty("_id");
    expect(json).not.toHaveProperty("__v");
    expect(json.statusHistory[0]).toHaveProperty("id");
    expect(json.statusHistory[0]).not.toHaveProperty("_id");
  });

  test("has a unique index on project and number", () => {
    const indexes = IncidentModel.schema.indexes();

    expect(indexes).toContainEqual([{ projectId: 1, number: 1 }, expect.objectContaining({ unique: true })]);
  });
});

describe("automatic incident", () => {
  const eventFields = () => ({
    fingerprint: "a".repeat(64),
    occurrenceCount: 1,
    firstSeenAt: new Date("2026-12-01T10:00:00.000Z"),
    lastSeenAt: new Date("2026-12-01T11:00:00.000Z"),
    latestEventId: "64b7f0c2a1b2c3d4e5f60720",
  });
  const automatic = () => ({ ...valid(), source: "automatic", ...eventFields() });

  test("accepts an automatic incident with all the event fields", async () => {
    expect(await failedFields(automatic())).toEqual([]);
  });

  test.each(Object.keys(eventFields()))("needs %s", async (field) => {
    expect(await failedFields({ ...automatic(), [field]: undefined })).toEqual([field]);
  });

  test("rejects an occurrence count below 1", async () => {
    expect(await failedFields({ ...automatic(), occurrenceCount: 0 })).toEqual(["occurrenceCount"]);
  });

  test("a manual incident does not need the event fields and does not get them", async () => {
    const manual = { ...valid(), source: "manual" };

    expect(await failedFields(manual)).toEqual([]);
    const json = new IncidentModel(manual).toJSON();
    for (const field of Object.keys(eventFields())) expect(json).not.toHaveProperty(field);
  });

  test("sends the dates and the event id as text", () => {
    const json: unknown = JSON.parse(JSON.stringify(new IncidentModel(automatic())));

    expect(json).toMatchObject({
      source: "automatic",
      occurrenceCount: 1,
      firstSeenAt: "2026-12-01T10:00:00.000Z",
      lastSeenAt: "2026-12-01T11:00:00.000Z",
      latestEventId: "64b7f0c2a1b2c3d4e5f60720",
    });
  });
});

describe("clearing an optional field", () => {
  test("assigning undefined removes the text and the resolution", () => {
    const incident = new IncidentModel({
      ...valid(),
      status: "resolved",
      resolvedAt: new Date(),
      resolutionNote: "Done",
    });

    incident.resolutionNote = undefined;
    incident.affectedUrl = undefined;
    incident.resolvedAt = undefined;

    expect(incident.resolutionNote).toBeUndefined();
    expect(incident.affectedUrl).toBeUndefined();
    expect(incident.resolvedAt).toBeUndefined();
  });
});
