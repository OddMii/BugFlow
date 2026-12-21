import request from "supertest";
import { expect, test } from "vitest";
import app from "../../src/app";
import { env } from "../../src/config/env";

test("allows browser requests from the client's address", async () => {
  const [clientOrigin] = env.CLIENT_URL;
  const response = await request(app).get("/api/health").set("Origin", clientOrigin);

  expect(response.headers["access-control-allow-origin"]).toBe(clientOrigin);
});

test("sends no CORS headers to an origin that is not allowed", async () => {
  const response = await request(app).get("/api/health").set("Origin", "http://other.example");

  expect(response.headers["access-control-allow-origin"]).toBeUndefined();
});

test("answers a preflight request from the client and refuses one from another origin", async () => {
  const [clientOrigin] = env.CLIENT_URL;
  const allowed = await request(app)
    .options("/api/health")
    .set("Origin", clientOrigin)
    .set("Access-Control-Request-Method", "POST");
  const refused = await request(app)
    .options("/api/health")
    .set("Origin", "http://other.example")
    .set("Access-Control-Request-Method", "POST");

  expect(allowed.headers["access-control-allow-origin"]).toBe(clientOrigin);
  expect(refused.headers["access-control-allow-origin"]).toBeUndefined();
});

test("answers an unknown path with the JSON error shape", async () => {
  const response = await request(app).get("/api/nothing-here");

  expect(response.status).toBe(404);
  expect(response.body).toEqual({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

test("answers a malformed JSON body with a JSON 400", async () => {
  const response = await request(app)
    .post("/api/health")
    .set("Content-Type", "application/json")
    .send("{ not json");

  expect(response.status).toBe(400);
  expect(response.body).toEqual({ error: { code: "BAD_REQUEST", message: "Invalid JSON body" } });
});

test("answers a request body that is too large with 413", async () => {
  const response = await request(app)
    .post("/api/health")
    .set("Content-Type", "application/json")
    .send(JSON.stringify({ text: "x".repeat(200_000) }));

  expect(response.status).toBe(413);
  expect(response.body).toEqual({ error: { code: "PAYLOAD_TOO_LARGE", message: "Request body too large" } });
});
