import request from "supertest";
import { expect, test } from "vitest";
import app from "../../src/app";
import { env } from "../../src/env";

test("GET /api/health reports that the server is up", async () => {
  const response = await request(app).get("/api/health");

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ ok: true });
});

test("allows browser requests from the client's address only", async () => {
  const response = await request(app).get("/api/health").set("Origin", "http://other.example");

  expect(response.headers["access-control-allow-origin"]).toBe(env.CLIENT_URL);
});
