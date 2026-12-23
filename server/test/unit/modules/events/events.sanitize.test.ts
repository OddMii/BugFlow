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

  // One case for every sensitive name the sanitizer knows.
  test.each([
    "password", "passwd", "pwd", "passphrase", "secret", "token", "api_key", "api-key", "apikey",
    "authorization", "credential", "cookie", "session_id", "session-id", "sessionid", "private_key",
    "access_key", "card_number", "cvv", "ssn",
  ])("redacts the value of %s with = and :", (name) => {
    expect(redactSecrets(`${name}=VALUE123 next`)).toBe(`${name}=${REDACTED} next`);
    expect(redactSecrets(`${name}: VALUE123`)).toBe(`${name}: ${REDACTED}`);
  });

  test("names are matched without case and inside longer names", () => {
    expect(redactSecrets("PASSWORD=abc")).toBe(`PASSWORD=${REDACTED}`);
    expect(redactSecrets("db_password=abc")).toBe(`db_password=${REDACTED}`);
    expect(redactSecrets("x-auth-token: abc")).toBe(`x-auth-token: ${REDACTED}`);
  });

  test("redacts quoted values, in JSON and with single quotes", () => {
    expect(redactSecrets('{"token": "a b c", "id": 1}')).toBe(`{"token": ${REDACTED}, "id": 1}`);
    expect(redactSecrets("secret='my phrase' ok")).toBe(`secret=${REDACTED} ok`);
  });

  test.each(["Bearer", "Basic", "Token"])("redacts a %s scheme after a sensitive name", (scheme) => {
    expect(redactSecrets(`authorization: ${scheme} abc123`)).toBe(`authorization: ${REDACTED}`);
  });

  test.each(["Bearer", "Basic"])("redacts a %s credential on its own", (scheme) => {
    expect(redactSecrets(`sent ${scheme} dXNlcjpwYXNz== today`)).toBe(`sent ${scheme} ${REDACTED} today`);
  });

  test("redacts a JWT on its own", () => {
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl";
    expect(redactSecrets(`got ${jwt}.`)).toBe(`got ${REDACTED}.`);
  });

  test("redacts a BugFlow API key on its own, but not a short bf_ word", () => {
    expect(redactSecrets("key bf_AbCdEfGhIjKlMnOpQrStUvWxYz012345 used")).toBe(`key ${REDACTED} used`);
    expect(redactSecrets("file bf_utils.ts")).toBe("file bf_utils.ts");
  });

  test("redacts the user and password of a URL, keeps the host", () => {
    expect(redactSecrets("postgres://admin:s3cret@db.local:5432/app")).toBe(`postgres://${REDACTED}@db.local:5432/app`);
    expect(redactSecrets("https://user:pw@example.com/x")).toBe(`https://${REDACTED}@example.com/x`);
  });

  test("redacts several secrets in one text", () => {
    expect(redactSecrets("password=a token=b secret=c")).toBe(`password=${REDACTED} token=${REDACTED} secret=${REDACTED}`);
  });

  test.each([
    "User 42 logged in from 10.0.0.1",
    "GET /api/users?page=2&sort=name returned 500",
    "https://example.com/path?x=1",
    "mongodb://db.local:27017/app",
    "Cannot read properties of undefined (reading 'name')",
    "Timeout after 3000ms while calling payment service",
    "Authentication failed for user 7",
    "Invalid session, please sign in again",
    "Order #123 total: 49.90 USD",
    "email sent to dana@example.com at 10:30",
    "",
  ])("does not change the normal message %j", (text) => {
    expect(redactSecrets(text)).toBe(text);
  });

  test("keeps the rest of the text", () => {
    expect(redactSecrets("GET /cb?token=abc&page=2")).toBe(`GET /cb?token=${REDACTED}&page=2`);
  });

  test("leaves text without secrets unchanged", () => {
    const text = "TypeError: Cannot read properties of undefined\n    at auth.ts:42:7";
    expect(redactSecrets(text)).toBe(text);
  });
});
