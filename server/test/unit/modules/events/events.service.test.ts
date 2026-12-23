import { afterEach, describe, expect, test, vi } from "vitest";
import EventModel from "../../../../src/modules/events/events.model";
import { createEvent, deleteEventsOfProject } from "../../../../src/modules/events/events.service";
import * as projects from "../../../../src/modules/projects";

vi.mock("../../../../src/modules/projects");

const integration = { id: "64b7f0c2a1b2c3d4e5f60999", projectId: "64b7f0c2a1b2c3d4e5f60718" };
const savedAt = new Date("2026-12-23T10:00:00.000Z");
const echo = (data: object) => Promise.resolve({ _id: "64b7f0c2a1b2c3d4e5f60aaa", timestamp: savedAt, ...data });

afterEach(() => vi.restoreAllMocks());

describe("createEvent", () => {
  test("takes the project and the key from the integration, not from the input", async () => {
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    const event = await createEvent(integration, { type: "error", message: "Boom" });

    expect(create.mock.calls[0]?.[0]).toMatchObject({ projectId: integration.projectId, apiKeyId: integration.id });
    expect(event).toMatchObject({ projectId: integration.projectId, apiKeyId: integration.id, message: "Boom" });
    expect(event.receivedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  test("links the environment by name", async () => {
    vi.mocked(projects.findEnvironmentIdByName).mockResolvedValue("64b7f0c2a1b2c3d4e5f60bbb");
    vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    const event = await createEvent(integration, { type: "error", message: "Boom", environment: "production" });

    expect(projects.findEnvironmentIdByName).toHaveBeenCalledWith(integration.projectId, "production");
    expect(event.environmentId).toBe("64b7f0c2a1b2c3d4e5f60bbb");
    expect(event.environment).toBe("production");
  });

  test("environmentId is null when the name is unknown or not sent", async () => {
    vi.mocked(projects.findEnvironmentIdByName).mockResolvedValue(null);
    vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    expect((await createEvent(integration, { type: "error", message: "a", environment: "qa" })).environmentId).toBeNull();
    expect((await createEvent(integration, { type: "error", message: "b" })).environmentId).toBeNull();
    expect(projects.findEnvironmentIdByName).toHaveBeenCalledOnce();
  });
});

test("deleteEventsOfProject deletes only the events of that project", async () => {
  const deleteMany = vi.spyOn(EventModel, "deleteMany").mockResolvedValue({} as never);

  await deleteEventsOfProject(integration.projectId);

  expect(deleteMany.mock.calls[0]?.[0]).toEqual({ projectId: integration.projectId });
});
