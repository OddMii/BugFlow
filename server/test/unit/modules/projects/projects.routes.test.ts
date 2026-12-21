import request from "supertest";
import { beforeEach, describe, expect, test, vi } from "vitest";
import app from "../../../../src/app";
import * as service from "../../../../src/modules/projects/projects.service";
import { ConflictError, NotFoundError } from "../../../../src/shared/http/httpErrors";

// The service is replaced, so these tests check only the HTTP side: validation, status codes and answers.
vi.mock("../../../../src/modules/projects/projects.service");

const ID = "64b7f0c2a1b2c3d4e5f60718";
const project = { id: ID, name: "Shop API", description: "Orders" };
const body = { name: "Shop API", description: "Orders" };

beforeEach(() => vi.resetAllMocks());

describe("GET /api/projects", () => {
  test("returns the list, sorted by last updated by default", async () => {
    vi.mocked(service.listProjects).mockResolvedValue([project] as never);

    const response = await request(app).get("/api/projects");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([project]);
    expect(service.listProjects).toHaveBeenCalledWith({ sort: "updated" });
  });

  test("passes the search text and the sort", async () => {
    vi.mocked(service.listProjects).mockResolvedValue([] as never);

    await request(app).get("/api/projects").query({ search: " shop ", sort: "name-asc" });

    expect(service.listProjects).toHaveBeenCalledWith({ search: "shop", sort: "name-asc" });
  });

  test("rejects an unknown sort", async () => {
    const response = await request(app).get("/api/projects").query({ sort: "random" });

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe("query.sort");
  });
});

describe("POST /api/projects", () => {
  test("creates a project and answers 201", async () => {
    vi.mocked(service.createProject).mockResolvedValue(project as never);

    const response = await request(app).post("/api/projects").send(body);

    expect(response.status).toBe(201);
    expect(response.body).toEqual(project);
  });

  test("trims the text and drops fields that are not allowed", async () => {
    vi.mocked(service.createProject).mockResolvedValue(project as never);

    await request(app).post("/api/projects").send({ name: "  Shop  ", description: "Orders", incidentCounter: 99 });

    expect(service.createProject).toHaveBeenCalledWith({ name: "Shop", description: "Orders" });
  });

  test("names every field that is wrong", async () => {
    const response = await request(app)
      .post("/api/projects")
      .send({ name: "a", websiteUrl: "ftp://x.com", icon: "rocket", environments: [{ name: "" }] });

    expect(response.status).toBe(400);
    const fields = response.body.error.details.map((detail: { field: string }) => detail.field);
    expect(fields).toEqual(
      expect.arrayContaining(["body.name", "body.description", "body.websiteUrl", "body.icon", "body.environments.0.name"]),
    );
    expect(service.createProject).not.toHaveBeenCalled();
  });

  test("rejects more than 5 environments", async () => {
    const environments = Array.from({ length: 6 }, (_, index) => ({ name: `Env ${index}` }));

    const response = await request(app).post("/api/projects").send({ ...body, environments });

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe("body.environments");
  });

  test("answers 409 when the name is already used", async () => {
    vi.mocked(service.createProject).mockRejectedValue(
      Object.assign(new Error("duplicate"), { name: "MongoServerError", code: 11000, keyPattern: { name: 1 } }),
    );

    const response = await request(app).post("/api/projects").send(body);

    expect(response.status).toBe(409);
    expect(response.body.error.details).toEqual([{ field: "name", message: "Is already in use" }]);
  });
});

describe("GET /api/projects/:id", () => {
  test("returns the project", async () => {
    vi.mocked(service.getProject).mockResolvedValue(project as never);

    const response = await request(app).get(`/api/projects/${ID}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(project);
  });

  test("answers 404 when there is no such project", async () => {
    vi.mocked(service.getProject).mockRejectedValue(new NotFoundError("Project"));

    const response = await request(app).get(`/api/projects/${ID}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  test("answers 400 when the id is not valid", async () => {
    const response = await request(app).get("/api/projects/abc");

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe("params.id");
    expect(service.getProject).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/projects/:id", () => {
  test("changes only the fields that are sent", async () => {
    vi.mocked(service.updateProject).mockResolvedValue(project as never);

    const response = await request(app).patch(`/api/projects/${ID}`).send({ description: "New text" });

    expect(response.status).toBe(200);
    expect(service.updateProject).toHaveBeenCalledWith(ID, { description: "New text" });
  });

  test("accepts environments with and without an id", async () => {
    vi.mocked(service.updateProject).mockResolvedValue(project as never);
    const environments = [{ id: ID, name: "Production" }, { name: "QA" }];

    await request(app).patch(`/api/projects/${ID}`).send({ environments });

    expect(service.updateProject).toHaveBeenCalledWith(ID, { environments });
  });

  test("rejects an empty body", async () => {
    const response = await request(app).patch(`/api/projects/${ID}`).send({});

    expect(response.status).toBe(400);
    expect(service.updateProject).not.toHaveBeenCalled();
  });

  test("rejects a value that is wrong", async () => {
    const response = await request(app).patch(`/api/projects/${ID}`).send({ name: "x" });

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe("body.name");
  });

  test("answers 404 when there is no such project", async () => {
    vi.mocked(service.updateProject).mockRejectedValue(new NotFoundError("Project"));

    const response = await request(app).patch(`/api/projects/${ID}`).send({ name: "New name" });

    expect(response.status).toBe(404);
  });
});

describe("DELETE /api/projects/:id", () => {
  test("deletes the project and answers 204 with no body", async () => {
    vi.mocked(service.deleteProject).mockResolvedValue(undefined);

    const response = await request(app).delete(`/api/projects/${ID}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe("");
    expect(service.deleteProject).toHaveBeenCalledWith(ID);
  });

  test("answers 404 when there is no such project", async () => {
    vi.mocked(service.deleteProject).mockRejectedValue(new NotFoundError("Project"));

    expect((await request(app).delete(`/api/projects/${ID}`)).status).toBe(404);
  });

  test("answers 400 when the id is not valid", async () => {
    expect((await request(app).delete("/api/projects/123")).status).toBe(400);
  });
});

describe("environments", () => {
  const ENV_ID = "64b7f0c2a1b2c3d4e5f60719";
  const environment = { id: ENV_ID, name: "Staging" };
  const url = `/api/projects/${ID}/environments`;

  test("GET lists them", async () => {
    vi.mocked(service.listEnvironments).mockResolvedValue([environment] as never);

    const response = await request(app).get(url);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([environment]);
  });

  test("POST adds one, trims the name and answers 201", async () => {
    vi.mocked(service.addEnvironment).mockResolvedValue(environment as never);

    const response = await request(app).post(url).send({ name: "  Staging  " });

    expect(response.status).toBe(201);
    expect(service.addEnvironment).toHaveBeenCalledWith(ID, { name: "Staging" });
  });

  test("POST rejects an empty or too long name", async () => {
    for (const name of ["   ", "x".repeat(51)]) {
      const response = await request(app).post(url).send({ name });
      expect(response.status).toBe(400);
      expect(response.body.error.details[0].field).toBe("body.name");
    }
    expect(service.addEnvironment).not.toHaveBeenCalled();
  });

  test("POST answers 409 when the service reports a conflict", async () => {
    vi.mocked(service.addEnvironment).mockRejectedValue(new ConflictError("Environment name is already in use"));

    expect((await request(app).post(url).send({ name: "QA" })).status).toBe(409);
  });

  test("POST answers 404 when there is no such project", async () => {
    vi.mocked(service.addEnvironment).mockRejectedValue(new NotFoundError("Project"));

    expect((await request(app).post(url).send({ name: "QA" })).status).toBe(404);
  });

  test("PATCH renames one", async () => {
    vi.mocked(service.renameEnvironment).mockResolvedValue(environment as never);

    const response = await request(app).patch(`${url}/${ENV_ID}`).send({ name: "Pre-production" });

    expect(response.status).toBe(200);
    expect(service.renameEnvironment).toHaveBeenCalledWith(ID, ENV_ID, { name: "Pre-production" });
  });

  test("PATCH answers 404 for an unknown environment", async () => {
    vi.mocked(service.renameEnvironment).mockRejectedValue(new NotFoundError("Environment"));

    expect((await request(app).patch(`${url}/${ENV_ID}`).send({ name: "QA" })).status).toBe(404);
  });

  test("PATCH and DELETE reject an id that is not valid", async () => {
    const patch = await request(app).patch(`${url}/abc`).send({ name: "QA" });
    const remove = await request(app).delete(`${url}/abc`);

    expect(patch.status).toBe(400);
    expect(patch.body.error.details[0].field).toBe("params.environmentId");
    expect(remove.status).toBe(400);
  });

  test("DELETE removes one and answers 204 with no body", async () => {
    vi.mocked(service.deleteEnvironment).mockResolvedValue(undefined);

    const response = await request(app).delete(`${url}/${ENV_ID}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe("");
    expect(service.deleteEnvironment).toHaveBeenCalledWith(ID, ENV_ID);
  });
});
