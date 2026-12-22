import request from "supertest";
import { expect } from "vitest";
import app from "../../src/app";

export const MISSING_ID = "64b7f0c2a1b2c3d4e5f60718";

export const createProject = async (overrides: object = {}) => {
  const response = await request(app)
    .post("/api/projects")
    .send({ name: "Shop API", description: "Orders", environments: [{ name: "Production" }], ...overrides });
  expect(response.status).toBe(201);
  return response.body as { id: string; environments: { id: string; name: string }[] };
};

export const incidentBody = (projectId: string, overrides: object = {}) => ({
  projectId, title: "Checkout fails", description: "Pay button does nothing", category: "Logic", severity: "High", ...overrides,
});

export const createIncident = async (projectId: string, overrides: object = {}) => {
  const response = await request(app).post("/api/incidents").send(incidentBody(projectId, overrides));
  expect(response.status).toBe(201);
  return response.body as { id: string; number: number; status: string; updatedAt: string };
};

export const changeStatus = (id: string, body: object) => request(app).post(`/api/incidents/${id}/status`).send(body);
