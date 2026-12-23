import { describe, expect, test } from "vitest";
import { EVENT_MESSAGE_MAX_LENGTH } from "../../../../src/modules/events/events.model";
import { REDACTED } from "../../../../src/modules/events/events.sanitize";
import { createEventBody } from "../../../../src/modules/events/events.schemas";

const valid = { type: "error", message: "Something failed" };

describe("createEventBody: accepted input", () => {
  test("valid event with only the required fields", () => {
    expect(createEventBody.safeParse(valid).success).toBe(true);
  });

  test("missing optional fields are accepted and not added", () => {
    const result = createEventBody.parse(valid);
    expect(Object.keys(result).sort()).toEqual(["message", "type"]);
  });

  test("valid event with every optional field", () => {
    const full = {
      ...valid,
      errorName: "TypeError",
      stackTrace: "at app.ts:1",
      environment: "production",
      service: "api",
      endpoint: "/users",
      method: "post",
      statusCode: 500,
      responseTime: 0,
      appVersion: "1.2.3",
      timestamp: "2026-01-01T10:00:00.000Z",
    };
    expect(createEventBody.parse(full)).toMatchObject({ ...full, method: "POST" });
  });

  test("message of exactly the maximum length is accepted", () => {
    expect(createEventBody.safeParse({ ...valid, message: "a".repeat(EVENT_MESSAGE_MAX_LENGTH) }).success).toBe(true);
  });

  test("timestamp with a time zone offset is accepted", () => {
    expect(createEventBody.safeParse({ ...valid, timestamp: "2026-01-01T10:00:00+02:00" }).success).toBe(true);
  });

  test.each([100, 599])("status code %i is accepted", (statusCode) => {
    expect(createEventBody.safeParse({ ...valid, statusCode }).success).toBe(true);
  });

  test("message is trimmed", () => {
    expect(createEventBody.parse({ ...valid, message: "  hi  " }).message).toBe("hi");
  });
});

describe("createEventBody: rejected input", () => {
  test.each([
    ["missing message", { type: "error" }],
    ["missing type", { message: "x" }],
    ["empty message", { ...valid, message: "" }],
    ["message of only spaces", { ...valid, message: "   " }],
    ["message that is not text", { ...valid, message: 42 }],
    ["unsupported event type", { ...valid, type: "info" }],
    ["message over the maximum length", { ...valid, message: "a".repeat(EVENT_MESSAGE_MAX_LENGTH + 1) }],
    ["status code below 100", { ...valid, statusCode: 99 }],
    ["status code above 599", { ...valid, statusCode: 600 }],
    ["status code that is not a whole number", { ...valid, statusCode: 200.5 }],
    ["status code sent as text", { ...valid, statusCode: "500" }],
    ["negative response time", { ...valid, responseTime: -1 }],
    ["response time sent as text", { ...valid, responseTime: "10" }],
    ["invalid timestamp", { ...valid, timestamp: "yesterday" }],
    ["timestamp that is only a date", { ...valid, timestamp: "2026-01-01" }],
    ["impossible timestamp", { ...valid, timestamp: "2026-13-45T10:00:00Z" }],
    ["unknown HTTP method", { ...valid, method: "FETCH" }],
    ["client-provided projectId", { ...valid, projectId: "64b7f0c2a1b2c3d4e5f60718" }],
    ["client-provided apiKeyId", { ...valid, apiKeyId: "64b7f0c2a1b2c3d4e5f60999" }],
    ["errorName over 100 characters", { ...valid, errorName: "a".repeat(101) }],
    ["stackTrace over 20000 characters", { ...valid, stackTrace: "a".repeat(20001) }],
    ["environment over 50 characters", { ...valid, environment: "a".repeat(51) }],
    ["service over 100 characters", { ...valid, service: "a".repeat(101) }],
    ["endpoint over 500 characters", { ...valid, endpoint: "a".repeat(501) }],
    ["appVersion over 50 characters", { ...valid, appVersion: "a".repeat(51) }],
  ])("%s", (_name, body) => {
    expect(createEventBody.safeParse(body).success).toBe(false);
  });

  test("the body is not an object", () => {
    expect(createEventBody.safeParse("text").success).toBe(false);
    expect(createEventBody.safeParse(null).success).toBe(false);
  });
});

describe("createEventBody: sanitizing", () => {
  test.each(["message", "errorName", "stackTrace", "environment", "service", "endpoint", "appVersion"])(
    "removes secrets from %s",
    (field) => {
      const result: Record<string, unknown> = createEventBody.parse({ ...valid, [field]: "failed password=hunter2" });
      expect(result[field]).toBe(`failed password=${REDACTED}`);
    },
  );

  test("checks the length of what was sent, before the secret is shortened", () => {
    const message = `password=${"a".repeat(EVENT_MESSAGE_MAX_LENGTH)}`;
    expect(createEventBody.safeParse({ ...valid, message }).success).toBe(false);
  });
});
