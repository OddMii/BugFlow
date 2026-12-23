import { describe, expect, test } from "vitest";
import { REDACTED, redactSecrets } from "../../../../src/modules/events/events.sanitize";

describe("redactSecrets", () => {
  test.each([
    ["password=hunter2 failed", "hunter2"],
    ["login failed {\"password\": \"hunter2\"}", "hunter2"],
    ["GET /cb?token=abc123&x=1", "abc123"],
    ["Authorization: Bearer abc.def.ghi", "abc.def.ghi"],
    ["header Bearer sk_live_12345678", "sk_live_12345678"],
    ["x-api-key: 9f8e7d6c5b4a", "9f8e7d6c5b4a"],
    ["jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl here", "eyJhbGciOiJIUzI1NiJ9"],
    ["key bf_AbCdEfGhIjKlMnOpQrStUvWxYz012345", "bf_AbCdEfGhIjKlMnOpQrStUvWxYz012345"],
    ["connect mongodb://admin:s3cret@db.local/app", "s3cret"],
    ["user_password: 'p@ss word'", "p@ss word"],
  ])("removes the secret from %s", (text, secret) => {
    const result = redactSecrets(text);

    expect(result).not.toContain(secret);
    expect(result).toContain(REDACTED);
  });

  test("keeps the rest of the text", () => {
    expect(redactSecrets("GET /cb?token=abc&page=2")).toBe(`GET /cb?token=${REDACTED}&page=2`);
  });

  test("leaves text without secrets unchanged", () => {
    const text = "TypeError: Cannot read properties of undefined\n    at auth.ts:42:7";
    expect(redactSecrets(text)).toBe(text);
  });
});
