import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test } from "node:test";

// A fake BugFlow that keeps what it gets, so no real server or key is needed.
let events: Record<string, unknown>[] = [];
const bugflow = createServer(async (req, res) => {
  let body = "";
  for await (const chunk of req) body += chunk;
  events.push(JSON.parse(body));
  res.writeHead(201).end();
});
let demo: Server;

const listen = (server: Server) => new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
const urlOf = (server: Server) => `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

before(async () => {
  await listen(bugflow);
  // Set before the app is loaded: .env does not replace existing variables.
  process.env.BUGFLOW_URL = urlOf(bugflow);
  process.env.BUGFLOW_API_KEY = "bf_test";
  const { app } = await import("../src/app.js");
  demo = createServer(app);
  await listen(demo);
});

beforeEach(() => {
  events = [];
});

after(() => {
  for (const server of [demo, bugflow]) {
    server?.close();
    server?.closeAllConnections();
  }
});

// The demo answers before its report arrives, so wait for the event.
const waitForEvent = async () => {
  for (let i = 0; i < 100 && events.length === 0; i++) await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(events.length, 1);
  return events[0];
};

const cases = [
  { path: "/api/demo/users/123", status: 404, message: "User 123 not found", endpoint: "/api/demo/users/:id" },
  { path: "/api/demo/users/456", status: 404, message: "User 456 not found", endpoint: "/api/demo/users/:id" },
  { path: "/api/demo/orders/123?page=2", status: 404, message: "Order 123 not found", endpoint: "/api/demo/orders/:id" },
];

for (const { path, status, message, endpoint } of cases) {
  test(`${path} answers ${status} and reports ${endpoint}`, async () => {
    const response = await fetch(`${urlOf(demo)}${path}`);
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { error: message });

    const event = await waitForEvent();
    assert.equal(event.message, message);
    assert.equal(event.endpoint, endpoint);
    assert.equal(event.statusCode, status);
    assert.equal(event.errorName, "NotFoundError");
    assert.equal(event.method, "GET");
  });
}

test("a fixed route still reports its full path and hides the 500 message", async () => {
  const response = await fetch(`${urlOf(demo)}/api/demo/database-error`);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: "Internal server error" });
  assert.equal((await waitForEvent()).endpoint, "/api/demo/database-error");
});

test("an error outside a route reports the real path without the query", async () => {
  // "%E0" cannot be decoded, so Express fails before any route runs.
  await fetch(`${urlOf(demo)}/api/demo/users/%E0?token=x`);
  const { endpoint } = await waitForEvent();
  assert.ok(!String(endpoint).includes("token"));
});
