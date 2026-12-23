import request from "supertest";
import { afterEach, describe, expect, test, vi } from "vitest";
import app from "../../../../src/app";
import ApiKeyModel from "../../../../src/modules/apiKeys/apiKeys.model";
import EventModel from "../../../../src/modules/events/events.model";
import IncidentModel from "../../../../src/modules/incidents/incidents.model";
import ProjectModel from "../../../../src/modules/projects/projects.model";

// The real app with the real wiring in app.ts. Only the database calls are replaced, and the transaction just runs the work.
vi.mock("../../../../src/shared/database/transaction", () => ({
  runInTransaction: (work: (session?: unknown) => Promise<unknown>) => work(undefined),
}));
afterEach(() => vi.restoreAllMocks());

const ID = "64b7f0c2a1b2c3d4e5f60718";

describe("DELETE /api/projects/:id", () => {
  test("also deletes the incidents, the API keys and the events of the project", async () => {
    vi.spyOn(ProjectModel, "findByIdAndDelete").mockResolvedValue({} as never);
    const deleteMany = vi.spyOn(IncidentModel, "deleteMany").mockResolvedValue({ deletedCount: 2 } as never);
    const deleteKeys = vi.spyOn(ApiKeyModel, "deleteMany").mockResolvedValue({ deletedCount: 1 } as never);
    const deleteEvents = vi.spyOn(EventModel, "deleteMany").mockResolvedValue({ deletedCount: 3 } as never);

    const response = await request(app).delete(`/api/projects/${ID}`);

    expect(response.status).toBe(204);
    expect(deleteMany).toHaveBeenCalledWith({ projectId: ID }, { session: undefined });
    expect(deleteKeys).toHaveBeenCalledWith({ projectId: ID }, { session: undefined });
    expect(deleteEvents).toHaveBeenCalledWith({ projectId: ID }, { session: undefined });
  });

  test("deletes no incidents, API keys or events when the project does not exist", async () => {
    vi.spyOn(ProjectModel, "findByIdAndDelete").mockResolvedValue(null);
    const deleteMany = vi.spyOn(IncidentModel, "deleteMany");
    const deleteKeys = vi.spyOn(ApiKeyModel, "deleteMany");
    const deleteEvents = vi.spyOn(EventModel, "deleteMany");

    const response = await request(app).delete(`/api/projects/${ID}`);

    expect(response.status).toBe(404);
    expect(deleteMany).not.toHaveBeenCalled();
    expect(deleteKeys).not.toHaveBeenCalled();
    expect(deleteEvents).not.toHaveBeenCalled();
  });
});

describe("deleting an environment", () => {
  const ENV_ID = "64b7f0c2a1b2c3d4e5f60719";
  const OTHER_ID = "64b7f0c2a1b2c3d4e5f60720";

  const loadProject = () => {
    const project = new ProjectModel({
      name: "Shop",
      description: "Orders",
      environments: [
        { _id: ENV_ID, name: "Staging" },
        { _id: OTHER_ID, name: "QA" },
      ],
    });
    vi.spyOn(project, "save").mockResolvedValue(project);
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(project);
  };

  test("DELETE on the environment makes it unknown in the incidents", async () => {
    loadProject();
    const updateMany = vi.spyOn(IncidentModel, "updateMany").mockResolvedValue({ modifiedCount: 1 } as never);
    const updateEvents = vi.spyOn(EventModel, "updateMany").mockResolvedValue({ modifiedCount: 1 } as never);

    const response = await request(app).delete(`/api/projects/${ID}/environments/${ENV_ID}`);

    expect(response.status).toBe(204);
    expect(updateMany).toHaveBeenCalledWith(
      { projectId: ID, environmentId: { $in: [ENV_ID] } },
      { $set: { environmentId: null } },
      { timestamps: false },
    );
    expect(updateEvents).toHaveBeenCalledWith({ projectId: ID, environmentId: { $in: [ENV_ID] } }, { $set: { environmentId: null } });
  });

  test("a project update that leaves an environment out does the same", async () => {
    loadProject();
    const updateMany = vi.spyOn(IncidentModel, "updateMany").mockResolvedValue({ modifiedCount: 1 } as never);
    const updateEvents = vi.spyOn(EventModel, "updateMany").mockResolvedValue({ modifiedCount: 1 } as never);

    const response = await request(app)
      .patch(`/api/projects/${ID}`)
      .send({ environments: [{ id: OTHER_ID, name: "QA" }] });

    expect(response.status).toBe(200);
    expect(updateMany).toHaveBeenCalledWith(
      { projectId: ID, environmentId: { $in: [ENV_ID] } },
      { $set: { environmentId: null } },
      { timestamps: false },
    );
    expect(updateEvents).toHaveBeenCalledWith({ projectId: ID, environmentId: { $in: [ENV_ID] } }, { $set: { environmentId: null } });
  });

  test("renaming an environment leaves the incidents alone", async () => {
    loadProject();
    const updateMany = vi.spyOn(IncidentModel, "updateMany");

    await request(app).patch(`/api/projects/${ID}/environments/${ENV_ID}`).send({ name: "Pre-production" });

    expect(updateMany).not.toHaveBeenCalled();
  });
});
