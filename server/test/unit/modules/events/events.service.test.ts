import { afterEach, describe, expect, test, vi } from "vitest";
import EventModel from "../../../../src/modules/events/events.model";
import { createEvent, deleteEventsOfProject } from "../../../../src/modules/events/events.service";
import { NotFoundError } from "../../../../src/shared/http/httpErrors";
import * as projects from "../../../../src/modules/projects";

vi.mock("../../../../src/modules/projects");

const integration = { id: "64b7f0c2a1b2c3d4e5f60999", projectId: "64b7f0c2a1b2c3d4e5f60718" };
const savedAt = new Date("2026-12-23T10:00:00.000Z");
const echo = (data: object) => Promise.resolve({ _id: "64b7f0c2a1b2c3d4e5f60aaa", timestamp: savedAt, ...data });

afterEach(() => vi.restoreAllMocks());

describe("createEvent", () => {
  test("takes the project and the key from the integration, not from the input", async () => {
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    await createEvent(integration, { type: "error", message: "Boom" });

    expect(create.mock.calls[0]?.[0]).toMatchObject({ projectId: integration.projectId, apiKeyId: integration.id, message: "Boom" });
    expect(create.mock.calls[0]?.[0]).toHaveProperty("receivedAt", expect.any(Date));
  });

  test("overrides a projectId and an apiKeyId that come inside the input", async () => {
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);
    const forged = { type: "error", message: "Boom", projectId: "64b7f0c2a1b2c3d4e5f6ffff", apiKeyId: "64b7f0c2a1b2c3d4e5f6eeee" };

    await createEvent(integration, forged as never);

    expect(create.mock.calls[0]?.[0]).toMatchObject({ projectId: integration.projectId, apiKeyId: integration.id });
  });

  test("checks the project and saves nothing when it is gone", async () => {
    vi.mocked(projects.assertProjectExists).mockRejectedValueOnce(new NotFoundError("Project"));
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    await expect(createEvent(integration, { type: "error", message: "Boom" })).rejects.toBeInstanceOf(NotFoundError);

    expect(projects.assertProjectExists).toHaveBeenCalledWith(integration.projectId);
    expect(create).not.toHaveBeenCalled();
  });

  test("answers only with the id and a receipt, not the saved event", async () => {
    vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    const answer = await createEvent(integration, { type: "error", message: "Boom", stackTrace: "trace" });

    expect(answer).toEqual({ id: "64b7f0c2a1b2c3d4e5f60aaa", status: "received" });
  });

  test("links the environment by name", async () => {
    vi.mocked(projects.findEnvironmentIdByName).mockResolvedValue("64b7f0c2a1b2c3d4e5f60bbb");
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    await createEvent(integration, { type: "error", message: "Boom", environment: "production" });

    expect(projects.findEnvironmentIdByName).toHaveBeenCalledWith(integration.projectId, "production");
    expect(create.mock.calls[0]?.[0]).toMatchObject({ environmentId: "64b7f0c2a1b2c3d4e5f60bbb", environment: "production" });
  });

  test("environmentId is null when the name is unknown or not sent", async () => {
    vi.mocked(projects.findEnvironmentIdByName).mockResolvedValue(null);
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    await createEvent(integration, { type: "error", message: "a", environment: "qa" });
    await createEvent(integration, { type: "error", message: "b" });

    expect(create.mock.calls[0]?.[0]).toHaveProperty("environmentId", null);
    expect(create.mock.calls[1]?.[0]).toHaveProperty("environmentId", null);
    expect(projects.findEnvironmentIdByName).toHaveBeenCalledOnce();
  });
});

test("deleteEventsOfProject deletes only the events of that project", async () => {
  const deleteMany = vi.spyOn(EventModel, "deleteMany").mockResolvedValue({} as never);

  await deleteEventsOfProject(integration.projectId);

  expect(deleteMany.mock.calls[0]?.[0]).toEqual({ projectId: integration.projectId });
});
