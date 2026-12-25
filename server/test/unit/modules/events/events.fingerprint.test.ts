import { describe, expect, it } from "vitest";
import { createFingerprint } from "../../../../src/modules/events/events.fingerprint";
import type { FingerprintInput } from "../../../../src/modules/events/events.fingerprint";
import type { Event } from "../../../../src/modules/events/events.types";

const base: FingerprintInput = {
  projectId: "a".repeat(24),
  environmentId: "b".repeat(24),
  environment: "Production",
  service: "billing",
  errorName: "TypeError",
  message: "Order 123 failed",
  endpoint: "/orders/123",
  method: "POST",
};
const print = (change: Partial<FingerprintInput> = {}) => createFingerprint({ ...base, ...change });

describe("createFingerprint", () => {
  it("is a stable SHA-256 hex text", () => {
    expect(print()).toMatch(/^[0-9a-f]{64}$/);
    expect(print()).toBe(print());
  });

  // A fixed value also catches a change of the rules, which would break the match with older events.
  it("gives the same known hash on every run", () => {
    expect(print()).toBe("7945775187933fa9fc3fe6c9d1ef58448617a0904db95ac07b26b1dd72f206d7");
  });

  it("does not depend on the order of the input fields", () => {
    const { projectId, message, ...rest } = base;
    expect(createFingerprint({ message, ...rest, projectId })).toBe(print());
  });

  it("does not change its input", () => {
    const input = Object.freeze({ ...base });
    createFingerprint(input);
    expect(input).toEqual(base);
  });

  it("treats a missing environmentId like null", () => {
    expect(print({ environmentId: undefined })).toBe(print({ environmentId: null }));
  });

  it.each<[string, Partial<FingerprintInput>]>([
    ["projectId", { projectId: "c".repeat(24) }],
    ["environmentId", { environmentId: "c".repeat(24) }],
    ["service", { service: "auth" }],
    ["errorName", { errorName: "RangeError" }],
    ["message", { message: "Payment failed" }],
    ["endpoint", { endpoint: "/users/123" }],
    ["method", { method: "GET" }],
  ])("changes with %s", (_field, change) => {
    expect(print(change)).not.toBe(print());
  });

  it("ignores the fields that are not part of it", () => {
    const extra: Partial<Event> = {
      apiKeyId: "d".repeat(24),
      timestamp: "2026-01-01T00:00:00.000Z",
      responseTime: 900,
      stackTrace: "at x",
      appVersion: "2.0.0",
      statusCode: 502,
    };
    expect(createFingerprint({ ...base, ...extra })).toBe(print());
  });

  it("ignores a renamed environment that has an id", () => {
    expect(print({ environment: "Live" })).toBe(print());
  });

  it("uses the name, without case, for an unknown environment", () => {
    const unknown = (environment?: string) => print({ environmentId: null, environment });
    expect(unknown("QA")).toBe(unknown(" qa "));
    expect(unknown("QA")).not.toBe(unknown("dev"));
    expect(unknown("QA")).not.toBe(unknown());
  });

  it("treats a missing and an empty optional field the same", () => {
    const missing = print({ service: undefined, errorName: undefined, endpoint: undefined, method: undefined });
    expect(print({ service: "", errorName: " ", endpoint: "", method: "" })).toBe(missing);
  });

  it("gives a valid fingerprint when only the required fields are sent", () => {
    expect(createFingerprint({ projectId: base.projectId, message: "Database connection failed" })).toMatch(/^[0-9a-f]{64}$/);
  });

  it("matches events that differ only in the user id", () => {
    expect(print({ message: "User 123 not found" })).toBe(print({ message: "User 456 not found" }));
  });

  it("does not mix up values of different fields", () => {
    expect(print({ service: "x", errorName: undefined })).not.toBe(print({ service: undefined, errorName: "x" }));
  });

  it("matches occurrences that differ only in ids", () => {
    expect(print({ message: "Order 987 failed", endpoint: "/orders/987?page=2" })).toBe(print());
  });

  it.each(["/api/users/123", "/api/users/456"])("matches %s with the route pattern /api/users/:id", (endpoint) => {
    expect(print({ endpoint })).toBe(print({ endpoint: "/api/users/:id" }));
  });

  it("does not mix up values when text moves from one field to the next", () => {
    expect(print({ service: "ab", errorName: "c" })).not.toBe(print({ service: "a", errorName: "bc" }));
  });

  it("keeps errors with different status numbers apart", () => {
    expect(print({ message: "Request failed with status 404" })).not.toBe(print({ message: "Request failed with status 500" }));
  });
});
