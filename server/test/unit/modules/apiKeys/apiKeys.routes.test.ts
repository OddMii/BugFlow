import request from "supertest";
import { beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../../src/app";
import * as service from "../../../../src/modules/apiKeys/apiKeys.service";
import { NotFoundError } from "../../../../src/shared/http/httpErrors";

// The service is replaced, so these tests check only the HTTP side.
vi.mock("../../../../src/modules/apiKeys/apiKeys.service");

const PROJECT_ID = "64b7f0c2a1b2c3d4e5f60718";
const saved = { id: "64b7f0c2a1b2c3d4e5f60999", projectId: PROJECT_ID, name: "CI", keyPrefix: "bf_abcde" };

beforeEach(() => vi.resetAllMocks());

describe("POST /api/api-keys", () => {
  test("creates a key, trims the name and returns the full key with the public data", async () => {
    vi.mocked(service.createApiKey).mockResolvedValue({ apiKey: { toJSON: () => saved }, key: "bf_secret" } as never);

    const response = await request(app).post("/api/api-keys").send({ projectId: PROJECT_ID, name: "  CI  " });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ ...saved, key: "bf_secret" });
    expect(response.body.keyHash).toBeUndefined();
    expect(service.createApiKey).toHaveBeenCalledWith(PROJECT_ID, "CI");
  });

  test.each([
    ["a missing name", { projectId: PROJECT_ID }, "body.name"],
    ["a one-letter name", { projectId: PROJECT_ID, name: "a" }, "body.name"],
    ["a blank name", { projectId: PROJECT_ID, name: "   " }, "body.name"],
    ["a 51-letter name", { projectId: PROJECT_ID, name: "x".repeat(51) }, "body.name"],
    ["a bad project id", { projectId: "123", name: "CI" }, "body.projectId"],
    ["a missing project id", { name: "CI" }, "body.projectId"],
  ])("rejects %s with 400", async (_label, body, field) => {
    const response = await request(app).post("/api/api-keys").send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.details.map((d: { field: string }) => d.field)).toContain(field);
    expect(service.createApiKey).not.toHaveBeenCalled();
  });

  test("accepts names of 2 and 50 characters", async () => {
    vi.mocked(service.createApiKey).mockResolvedValue({ apiKey: { toJSON: () => saved }, key: "k" } as never);
    for (const name of ["ab", "x".repeat(50)]) {
      const response = await request(app).post("/api/api-keys").send({ projectId: PROJECT_ID, name });
      expect(response.status).toBe(201);
    }
  });

  test("answers 404 when the project does not exist", async () => {
    vi.mocked(service.createApiKey).mockRejectedValue(new NotFoundError("Project"));

    const response = await request(app).post("/api/api-keys").send({ projectId: PROJECT_ID, name: "CI" });

    expect(response.status).toBe(404);
  });
});

describe("POST /api/api-keys/:id/revoke", () => {
  const KEY_ID = "64b7f0c2a1b2c3d4e5f60999";
  const url = (id = KEY_ID, qs = `?projectId=${PROJECT_ID}`) => `/api/api-keys/${id}/revoke${qs}`;

  test("revokes the key and returns its public data", async () => {
    const revoked = { ...saved, revokedAt: "2026-01-02T00:00:00.000Z" };
    vi.mocked(service.revokeApiKey).mockResolvedValue(revoked as never);

    const response = await request(app).post(url());

    expect(response.status).toBe(200);
    expect(response.body).toEqual(revoked);
    expect(service.revokeApiKey).toHaveBeenCalledWith(PROJECT_ID, KEY_ID);
  });

  test.each([
    ["a bad key id", url("123")],
    ["a missing projectId", url(KEY_ID, "")],
    ["a bad projectId", url(KEY_ID, "?projectId=123")],
  ])("rejects %s with 400", async (_label, path) => {
    const response = await request(app).post(path);
    expect(response.status).toBe(400);
    expect(service.revokeApiKey).not.toHaveBeenCalled();
  });

  test("answers 404 for an unknown key", async () => {
    vi.mocked(service.revokeApiKey).mockRejectedValue(new NotFoundError("API key"));
    expect((await request(app).post(url())).status).toBe(404);
  });
});

describe("POST /api/projects/:projectId/api-keys/:keyId/revoke", () => {
  const KEY_ID = "64b7f0c2a1b2c3d4e5f60999";
  const url = (projectId = PROJECT_ID, keyId = KEY_ID) => `/api/projects/${projectId}/api-keys/${keyId}/revoke`;

  test("revokes the key and returns its public data", async () => {
    const revoked = { ...saved, revokedAt: "2026-01-02T00:00:00.000Z" };
    vi.mocked(service.revokeApiKey).mockResolvedValue(revoked as never);

    const response = await request(app).post(url());

    expect(response.status).toBe(200);
    expect(response.body).toEqual(revoked);
    expect(service.revokeApiKey).toHaveBeenCalledWith(PROJECT_ID, KEY_ID);
  });

  test.each([
    ["a bad project id", url("123")],
    ["a bad key id", url(PROJECT_ID, "123")],
  ])("rejects %s with 400", async (_label, path) => {
    expect((await request(app).post(path)).status).toBe(400);
    expect(service.revokeApiKey).not.toHaveBeenCalled();
  });

  test("answers 404 for an unknown key", async () => {
    vi.mocked(service.revokeApiKey).mockRejectedValue(new NotFoundError("API key"));
    expect((await request(app).post(url())).status).toBe(404);
  });
});

describe("GET /api/api-keys", () => {
  test("returns the keys of the project", async () => {
    const keys = [{ ...saved, createdAt: "2026-01-01T00:00:00.000Z" }];
    vi.mocked(service.listApiKeys).mockResolvedValue(keys);

    const response = await request(app).get(`/api/api-keys?projectId=${PROJECT_ID}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(keys);
    expect(service.listApiKeys).toHaveBeenCalledWith(PROJECT_ID);
  });

  test.each([["a missing", ""], ["a bad", "?projectId=123"]])("rejects %s projectId with 400", async (_l, qs) => {
    const response = await request(app).get(`/api/api-keys${qs}`);
    expect(response.status).toBe(400);
    expect(service.listApiKeys).not.toHaveBeenCalled();
  });

  test("answers 404 for an unknown project", async () => {
    vi.mocked(service.listApiKeys).mockRejectedValue(new NotFoundError("Project"));
    const response = await request(app).get(`/api/api-keys?projectId=${PROJECT_ID}`);
    expect(response.status).toBe(404);
  });
});
