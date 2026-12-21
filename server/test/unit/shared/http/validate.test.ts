import express from "express";
import request from "supertest";
import { expect, test, vi } from "vitest";
import { z } from "zod";
import { errorHandler, notFoundHandler } from "../../../../src/shared/http/errorHandler";
import { validate } from "../../../../src/shared/http/validate";

const paramsSchema = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, "Must be a 24-character id") });
const querySchema = z.object({ page: z.coerce.number().int().min(1).default(1) });
const bodySchema = z.object({ name: z.string().trim().min(1).max(20) });
const ID = "507f1f77bcf86cd799439011";

// An app with one route that uses all three checks. `reached` records what the handler received.
const buildApp = () => {
  const reached = vi.fn();
  const app = express();
  app.use(express.json());
  app.post(
    "/projects/:id",
    validate({ params: paramsSchema, query: querySchema, body: bodySchema }),
    (req, res) => {
      // These typed reads fail the type check if the types are not taken from the schemas.
      const page: number = req.query.page;
      const name: string = req.body.name;
      reached({ id: req.params.id, page, name, body: req.body });
      res.json({ page, name });
    },
  );
  app.use(notFoundHandler);
  app.use(errorHandler);
  return { app, reached };
};

test("hands the handler parsed values: converted, trimmed, and without unknown keys", async () => {
  const { app, reached } = buildApp();

  const response = await request(app).post(`/projects/${ID}?page=3`).send({ name: "  Acme  ", isAdmin: true });

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ page: 3, name: "Acme" });
  expect(reached).toHaveBeenCalledWith({ id: ID, page: 3, name: "Acme", body: { name: "Acme" } });
});

test("applies a default for a query value that was left out", async () => {
  const { app } = buildApp();

  const response = await request(app).post(`/projects/${ID}`).send({ name: "Acme" });

  expect(response.body.page).toBe(1);
});

test("rejects a bad body and never calls the handler", async () => {
  const { app, reached } = buildApp();

  const response = await request(app).post(`/projects/${ID}`).send({ name: "" });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe("VALIDATION_ERROR");
  expect(response.body.error.details).toEqual([{ field: "body.name", message: expect.any(String) }]);
  expect(reached).not.toHaveBeenCalled();
});

test("rejects a bad id in the path", async () => {
  const { app, reached } = buildApp();

  const response = await request(app).post("/projects/not-an-id").send({ name: "Acme" });

  expect(response.status).toBe(400);
  expect(response.body.error.details).toEqual([{ field: "params.id", message: "Must be a 24-character id" }]);
  expect(reached).not.toHaveBeenCalled();
});

test("rejects a bad query value", async () => {
  const { app } = buildApp();

  const response = await request(app).post(`/projects/${ID}?page=0`).send({ name: "Acme" });

  expect(response.status).toBe(400);
  expect(response.body.error.details.map((detail: { field: string }) => detail.field)).toEqual(["query.page"]);
});

test("reports the problems of params, body and query together", async () => {
  const { app } = buildApp();

  const response = await request(app).post("/projects/abc?page=x").send({ name: 5 });

  expect(response.body.error.details.map((detail: { field: string }) => detail.field)).toEqual([
    "params.id",
    "body.name",
    "query.page",
  ]);
});

test("rejects a request with no body", async () => {
  const { app } = buildApp();

  const response = await request(app).post(`/projects/${ID}`);

  expect(response.status).toBe(400);
  expect(response.body.error.details).toEqual([{ field: "body", message: expect.any(String) }]);
});

test("does not repeat a rejected value in the answer", async () => {
  const app = express();
  app.use(express.json());
  app.post("/users", validate({ body: z.object({ password: z.string().min(20) }) }), (req, res) => res.json({}));
  app.use(errorHandler);

  const response = await request(app).post("/users").send({ password: "s3cr3t-pw" });

  expect(response.status).toBe(400);
  expect(response.text).not.toContain("s3cr3t-pw");
});

test("rejects an unknown key when the schema is strict", async () => {
  const app = express();
  app.use(express.json());
  app.post("/things", validate({ body: z.strictObject({ name: z.string() }) }), (req, res) => res.json({}));
  app.use(errorHandler);

  const response = await request(app).post("/things").send({ name: "a", extra: 1 });

  expect(response.status).toBe(400);
});

test("supports a schema with an async check", async () => {
  const app = express();
  app.use(express.json());
  const unique = z.object({ name: z.string().refine(async (name) => name !== "taken", "Already in use") });
  app.post("/things", validate({ body: unique }), (req, res) => res.json({}));
  app.use(errorHandler);

  const taken = await request(app).post("/things").send({ name: "taken" });
  const free = await request(app).post("/things").send({ name: "free" });

  expect(taken.status).toBe(400);
  expect(free.status).toBe(200);
});

test("leaves a source alone when it has no schema", async () => {
  const app = express();
  app.use(express.json());
  app.post("/free", validate({ body: bodySchema }), (req, res) => res.json({ query: req.query }));
  app.use(errorHandler);

  const response = await request(app).post("/free?anything=goes").send({ name: "a" });

  expect(response.body.query).toEqual({ anything: "goes" });
});
