import request from "supertest";
import { expect, test } from "vitest";
import app from "../../src/app";
import { env } from "../../src/config/env";

test("allows browser requests from the client's address only", async () => {
  const response = await request(app).get("/api/health").set("Origin", "http://other.example");

  expect(response.headers["access-control-allow-origin"]).toBe(env.CLIENT_URL);
});

test("answers an unknown path with a JSON 404", async () => {
  const response = await request(app).get("/api/nothing-here");

  expect(response.status).toBe(404);
  expect(response.body).toEqual({ error: "Not found" });
});

test("answers a malformed JSON body with a JSON 400", async () => {
  const response = await request(app)
    .post("/api/health")
    .set("Content-Type", "application/json")
    .send("{ not json");

  expect(response.status).toBe(400);
  expect(response.body).toEqual({ error: "Invalid JSON body" });
});
