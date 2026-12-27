import { Types } from "mongoose";
import { describe, expect, test } from "vitest";
import EventModel, { EVENT_MESSAGE_MAX_LENGTH } from "../../../../src/modules/events/events.model";
import { normalizeError } from "../../../../src/shared/http/normalizeError";

const valid = () => ({
  projectId: new Types.ObjectId(),
  apiKeyId: new Types.ObjectId(),
  type: "error",
  message: "Connection failed",
});

// Checks the schema rules without a database. Returns the names of the fields that failed.
const failedFields = async (data: object) => {
  const error = await new EventModel(data).validate().then(
    () => undefined,
    (thrown: unknown) => thrown,
  );
  return error === undefined ? [] : (normalizeError(error).details ?? []).map((detail) => detail.field);
};

describe("event model", () => {
  test("accepts an event with only the required fields", async () => {
    expect(await failedFields(valid())).toEqual([]);
  });

  test.each(["projectId", "apiKeyId", "type", "message"])("requires %s", async (field) => {
    const data: Record<string, unknown> = valid();
    delete data[field];
    expect(await failedFields(data)).toContain(field);
  });

  test("accepts all the optional fields", async () => {
    const full = {
      ...valid(),
      errorName: "DatabaseError",
      stackTrace: "Error at checkout.ts:42",
      environmentId: new Types.ObjectId(),
      environment: "production",
      service: "checkout-api",
      endpoint: "/api/orders",
      method: "POST",
      statusCode: 500,
      responseTime: 2500,
      appVersion: "1.2.0",
      timestamp: new Date(),
    };
    expect(await failedFields(full)).toEqual([]);
  });

  test("accepts a fingerprint and an incidentId, and leaves them out when not set", async () => {
    const incidentId = new Types.ObjectId();
    expect(await failedFields({ ...valid(), fingerprint: "abc", incidentId })).toEqual([]);
    expect(new EventModel({ ...valid(), fingerprint: "abc", incidentId }).toObject()).toMatchObject({ fingerprint: "abc", incidentId });

    const without = new EventModel(valid()).toObject();
    expect(without).not.toHaveProperty("fingerprint");
    expect(without).not.toHaveProperty("incidentId");
  });

  test("rejects an incidentId that is not an id", async () => {
    expect(await failedFields({ ...valid(), incidentId: "BUG-001" })).toContain("incidentId");
  });

  test("rejects an unknown type", async () => {
    expect(await failedFields({ ...valid(), type: "warning" })).toContain("type");
  });

  test("rejects a message that is too long", async () => {
    expect(await failedFields({ ...valid(), message: "x".repeat(EVENT_MESSAGE_MAX_LENGTH + 1) })).toContain("message");
  });

  test("sets timestamp and receivedAt, and environmentId is null by default", () => {
    const event = new EventModel(valid());
    expect(event.timestamp).toBeInstanceOf(Date);
    expect(event.receivedAt).toBeInstanceOf(Date);
    expect(event.environmentId).toBeNull();
  });

  test("is stored in the events collection", () => {
    expect(EventModel.collection.name).toBe("events");
  });

  test("has indexes for project and key, newest first", () => {
    const indexes = EventModel.schema.indexes().map(([fields]) => fields);
    expect(indexes).toContainEqual({ projectId: 1, receivedAt: -1 });
    expect(indexes).toContainEqual({ apiKeyId: 1, receivedAt: -1 });
  });

  test("has an index for the events of an incident that also covers the tie-break", () => {
    expect(EventModel.schema.indexes().map(([fields]) => fields)).toContainEqual({ incidentId: 1, receivedAt: -1, _id: -1 });
  });

  test("has an index for project and fingerprint that is not unique", () => {
    const index = EventModel.schema.indexes().find(([fields]) => "fingerprint" in fields);
    expect(index?.[0]).toEqual({ projectId: 1, fingerprint: 1 });
    expect(index?.[1]?.unique).toBeFalsy();
  });
});
