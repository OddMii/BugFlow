import { describe, expect, it } from "vitest";
import { normalizeEndpoint, normalizeMessage } from "../../../../src/modules/events/events.normalize";

describe("normalizeMessage", () => {
  it.each([
    ["User 123 not found", "User :id not found"],
    ["User 456 not found", "User :id not found"],
    ["Order 789 failed", "Order :id failed"],
    ["Product 42 unavailable", "Product :id unavailable"],
    ["HTTP 404 error", "HTTP 404 error"],
    ["HTTP 500 error", "HTTP 500 error"],
    ["  Request   timeout  ", "Request timeout"],
    ["Order 987 not found", "Order :id not found"],
    ["Order 456 not found", "Order :id not found"],
    ["Status 500", "Status 500"],
    ["Database connection failed", "Database connection failed"],
    ["Product 456 is unavailable", "Product :id is unavailable"],
    ["User 550e8400-e29b-41d4-a716-446655440000 not found", "User :uuid not found"],
    ["Database   connection failed", "Database connection failed"],
    ["Request failed with status 404", "Request failed with status 404"],
  ])("%s -> %s", (original, normalized) => {
    expect(normalizeMessage(original)).toBe(normalized);
  });

  it.each([
    ["User 123 not found", "User 98765 not found"],
    ["Order 1 failed for User 2", "Order 30 failed for User 40"],
    ["Job 550e8400-e29b-41d4-a716-446655440000 failed", "Job 6BA7B810-9DAD-11D1-80B4-00C04FD430C8 failed"],
    ["Product 7   is unavailable", " Product 8 is unavailable\n"],
  ])("gives the same text for two occurrences: %s", (first, second) => {
    expect(normalizeMessage(first)).toBe(normalizeMessage(second));
  });

  it.each([
    ["HTTP 404 for User 12", "HTTP 404 for User :id"],
    ["Order 500 failed with status code 500", "Order :id failed with status code 500"],
    ["User 7 got 429 Too Many Requests", "User :id got 429 Too Many Requests"],
    ["Expected 200 but received 503", "Expected 200 but received 503"],
  ])("keeps status codes: %s", (original, normalized) => {
    expect(normalizeMessage(original)).toBe(normalized);
  });

  it("replaces every id, in any case and before punctuation", () => {
    expect(normalizeMessage("user 1 cannot open ORDER 22.")).toBe("user :id cannot open ORDER :id.");
  });

  it.each(["Timeout after 5000 ms", "Port 3000 in use", "OAuth2 failed", "Superuser 5 failed", "Product 2.5 failed", "User 12ab failed", "User a@b.com failed"])(
    "leaves other values alone: %s",
    (message) => {
      expect(normalizeMessage(message)).toBe(message);
    },
  );

  it.each([
    ["Order:123 failed", "no space before the number"],
    ["User #123 not found", "a sign before the number"],
    ["User -5 not found", "a negative number"],
    ["Users 123 not found", "a plural is another word"],
    ["Order 2024-01-15 failed", "a date"],
    ["User not found 123", "the number is not next to the word"],
    ["Invoice 55 failed", "a word that is not on the list"],
    ["App version 1.4.0 crashed", "a version"],
    ["Retry 3 of 5 failed", "a counter"],
    ["Job 550e8400-e29b-41d4-a716 failed", "an incomplete UUID"],
  ])("keeps the number in: %s (%s)", (message) => {
    expect(normalizeMessage(message)).toBe(message);
  });

  it.each([
    ["HTTP 404 error", "HTTP 500 error"],
    ["Timeout after 1000 ms", "Timeout after 5000 ms"],
    ["User 1 not found", "Order 1 not found"],
  ])("keeps different errors apart: %s / %s", (first, second) => {
    expect(normalizeMessage(first)).not.toBe(normalizeMessage(second));
  });

  it("replaces every UUID in a message", () => {
    const uuid = "550e8400-e29b-41d4-a716-446655440000";
    expect(normalizeMessage(`Job ${uuid} of (${uuid.toUpperCase()}) failed`)).toBe("Job :uuid of (:uuid) failed");
  });

  it("turns tabs and line breaks into one space, also before an id", () => {
    expect(normalizeMessage("\tUser\t 12\r\nnot\n\nfound\n")).toBe("User :id not found");
  });

  it.each(["", "   "])("gives an empty text for an empty message: '%s'", (message) => {
    expect(normalizeMessage(message)).toBe("");
  });

  it("does not change a message that is already normalized", () => {
    expect(normalizeMessage("User :id opened :uuid")).toBe("User :id opened :uuid");
  });
});

describe("normalizeEndpoint", () => {
  it("keeps only the path, with ids replaced", () => {
    expect(normalizeEndpoint(`https://api.example.com/users/${"f".repeat(24)}/orders/7/?q=1#top`)).toBe("/users/:id/orders/:id");
  });

  it("keeps version segments", () => {
    expect(normalizeEndpoint("api/v2/items")).toBe("/api/v2/items");
  });

  it.each([
    ["/users/123", "/users/:id"],
    ["/users/550E8400-e29b-41d4-a716-446655440000", "/users/:id"],
    ["//users///7/", "/users/:id"],
    ["  /users/7  ", "/users/:id"],
    ["/users/:id", "/users/:id"],
    ["https://example.com", "/"],
    ["/", "/"],
  ])("%s -> %s", (endpoint, normalized) => {
    expect(normalizeEndpoint(endpoint)).toBe(normalized);
  });

  it.each(["/users/dana", "/orders/12ab", "/files/report-2024"])("keeps parts that are not ids: %s", (endpoint) => {
    expect(normalizeEndpoint(endpoint)).toBe(endpoint);
  });
});
