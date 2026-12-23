import assert from "node:assert/strict";
import { test } from "node:test";
import { config } from "../src/config.js";
import { reportError } from "../src/services/bugflowReporter.js";

// Needs BugFlow running and a real key in .env. It writes one event to that project.
const api = (path: string) => `${config.bugflowUrl}/api${path}`;

const getJson = async (path: string, headers: Record<string, string> = {}) => {
  const response = await fetch(api(path), { headers });
  assert.equal(response.status, 200, `GET ${path} answered ${response.status}`);
  return response.json() as Promise<any>;
};

test("one reportError() call creates one event in BugFlow", async () => {
  const { projectId } = await getJson("/api-keys/verify", { "x-api-key": config.bugflowApiKey });
  const before = (await getJson(`/projects/${projectId}/events/stats`)).totalEvents;
  const message = `manual check ${Date.now()}`;

  const sent = await reportError(new Error(message), { endpoint: "/manual", method: "GET", statusCode: 500 });
  assert.equal(sent, true);

  const events = await getJson(`/projects/${projectId}/events?limit=1`);
  assert.equal(events[0].message, message);
  assert.equal(events[0].errorName, "Error");
  assert.equal(events[0].endpoint, "/manual");
  assert.equal(events[0].statusCode, 500);
  assert.equal(events[0].stackTrace, undefined);

  const after = (await getJson(`/projects/${projectId}/events/stats`)).totalEvents;
  assert.equal(after, before + 1);
});
