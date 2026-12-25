import { describe, expect, it } from "vitest";
import { normalizeEndpoint, normalizeMessage } from "../../../../src/modules/events/events.normalize";

describe("normalizeMessage", () => {
  it.each([
    ["User 123 not found", "User :id not found"],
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
});

describe("normalizeEndpoint", () => {
  it("keeps only the path, with ids replaced", () => {
    expect(normalizeEndpoint(`https://api.example.com/users/${"f".repeat(24)}/orders/7/?q=1#top`)).toBe("/users/:id/orders/:id");
  });

  it("keeps version segments", () => {
    expect(normalizeEndpoint("api/v2/items")).toBe("/api/v2/items");
  });
});
