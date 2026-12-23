import express from "express";
import request from "supertest";
import { describe, expect, test } from "vitest";
import { createEventIpLimiter, createEventKeyLimiter } from "../../../../src/shared/http/rateLimiter";
import { errorHandler } from "../../../../src/shared/http/errorHandler";

const LIMITED = { code: "RATE_LIMIT_EXCEEDED", message: "Too many requests" };

describe("createEventIpLimiter", () => {
  const makeApp = () => {
    const app = express();
    app.use(createEventIpLimiter({ limit: 2, windowMs: 60_000 }));
    app.get("/", (_req, res) => void res.json({ ok: true }));
    app.use(errorHandler);
    return app;
  };

  test("answers 429 in the API error shape after the limit", async () => {
    const app = makeApp();
    await request(app).get("/").expect(200);
    await request(app).get("/").expect(200);

    const response = await request(app).get("/");

    expect(response.status).toBe(429);
    expect(response.body).toEqual({ error: LIMITED });
    expect(response.headers["retry-after"]).toBeDefined();
    expect(response.headers["ratelimit-limit"]).toBe("2");
  });
});

describe("createEventKeyLimiter", () => {
  const makeApp = () => {
    const app = express();
    // Stands in for requireApiKey: the key id comes from a test header.
    app.use((req, _res, next) => {
      req.integration = { id: String(req.header("x-test-key")), projectId: "p", name: "n" };
      next();
    });
    app.use(createEventKeyLimiter({ limit: 1, windowMs: 60_000 }));
    app.get("/", (_req, res) => void res.json({ ok: true }));
    app.use(errorHandler);
    return app;
  };

  test("counts each API key separately", async () => {
    const app = makeApp();
    await request(app).get("/").set("x-test-key", "a").expect(200);

    const again = await request(app).get("/").set("x-test-key", "a");
    const other = await request(app).get("/").set("x-test-key", "b");

    expect(again.status).toBe(429);
    expect(again.body).toEqual({ error: LIMITED });
    expect(other.status).toBe(200);
  });

  test("fails with a server error if it runs before the key check", async () => {
    const app = express();
    app.use(createEventKeyLimiter());
    app.use(errorHandler);

    const response = await request(app).get("/");

    expect(response.status).toBe(500);
  });
});
