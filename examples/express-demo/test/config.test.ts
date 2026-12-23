import assert from "node:assert/strict";
import { test } from "node:test";

// config.ts validates when it loads, so give it valid values first.
process.env.BUGFLOW_URL ??= "http://localhost:5000";
process.env.BUGFLOW_API_KEY ??= "bf_test_key";
const parseEnv: typeof import("../src/config.js").parseEnv = (source) => require("../src/config.js").parseEnv(source);

const valid = { BUGFLOW_URL: "http://localhost:5000", BUGFLOW_API_KEY: "bf_abc" };

test("accepts valid settings and applies defaults", () => {
  const env = parseEnv(valid);
  assert.equal(env.PORT, 5001);
  assert.equal(env.NODE_ENV, "development");
});

test("rejects a missing API key", () => {
  assert.throws(() => parseEnv({ BUGFLOW_URL: valid.BUGFLOW_URL }), /BUGFLOW_API_KEY/);
});

test("rejects the placeholder key", () => {
  assert.throws(() => parseEnv({ ...valid, BUGFLOW_API_KEY: "YOUR_API_KEY" }), /BUGFLOW_API_KEY/);
});

test("rejects a missing or invalid URL", () => {
  assert.throws(() => parseEnv({ BUGFLOW_API_KEY: "bf_abc" }), /BUGFLOW_URL/);
  assert.throws(() => parseEnv({ ...valid, BUGFLOW_URL: "not a url" }), /BUGFLOW_URL/);
});

test("rejects an invalid port", () => {
  assert.throws(() => parseEnv({ ...valid, PORT: "99999" }), /PORT/);
});
