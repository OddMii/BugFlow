import { afterEach, describe, expect, test, vi } from "vitest";
import EventModel from "../../../../src/modules/events/events.model";
import { CONNECTED_WITHIN_MS, clearDeletedEnvironments, createEvent, deleteEventsOfProject, getConnectionStatus, listRecentEvents } from "../../../../src/modules/events/events.service";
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

test("createEvent sets timestamp to receivedAt when the sender gave none, and keeps the sender's one", async () => {
  const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

  await createEvent(integration, { type: "error", message: "a" });
  await createEvent(integration, { type: "error", message: "b", timestamp: "2026-12-22T14:00:00.000Z" });

  const first = create.mock.calls[0]?.[0] as { timestamp: Date; receivedAt: Date };
  const second = create.mock.calls[1]?.[0] as { timestamp: string };
  expect(first.timestamp).toBe(first.receivedAt);
  expect(second.timestamp).toBe("2026-12-22T14:00:00.000Z");
});

test("createEvent saves a repeated error as separate events", async () => {
  const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

  for (let i = 0; i < 100; i++) await createEvent(integration, { type: "error", message: "same" });

  expect(create).toHaveBeenCalledTimes(100);
});

test("clearDeletedEnvironments unlinks only the removed environments of that project and keeps the name", async () => {
  const updateMany = vi.spyOn(EventModel, "updateMany").mockResolvedValue({} as never);

  await clearDeletedEnvironments(integration.projectId, ["64b7f0c2a1b2c3d4e5f60bbb"]);

  expect(updateMany).toHaveBeenCalledWith(
    { projectId: integration.projectId, environmentId: { $in: ["64b7f0c2a1b2c3d4e5f60bbb"] } },
    { $set: { environmentId: null } },
  );
});

describe("getConnectionStatus", () => {
  const now = new Date("2026-12-23T12:00:00.000Z");
  const ago = (ms: number) => new Date(now.getTime() - ms);

  test("is waiting when no event was received", () => {
    expect(getConnectionStatus(null, now)).toBe("waiting");
  });

  test("is connected for an event inside 24 hours, also exactly 24 hours", () => {
    expect(getConnectionStatus(ago(1000), now)).toBe("connected");
    expect(getConnectionStatus(ago(CONNECTED_WITHIN_MS), now)).toBe("connected");
  });

  test("is inactive for an older event", () => {
    expect(getConnectionStatus(ago(CONNECTED_WITHIN_MS + 1), now)).toBe("inactive");
  });
});

describe("listRecentEvents", () => {
  const stored = {
    _id: "64b7f0c2a1b2c3d4e5f60aaa", projectId: integration.projectId, apiKeyId: integration.id, type: "error", message: "Boom",
    environmentId: null, timestamp: savedAt, receivedAt: savedAt,
  };

  test("sorts newest first, limits, and filters by project", async () => {
    const lean = vi.fn().mockResolvedValue([stored]);
    const limit = vi.fn().mockReturnValue({ lean });
    const sort = vi.fn().mockReturnValue({ limit });
    const find = vi.spyOn(EventModel, "find").mockReturnValue({ sort } as never);

    const events = await listRecentEvents(integration.projectId, 5);

    expect(find).toHaveBeenCalledWith({ projectId: integration.projectId });
    expect(sort).toHaveBeenCalledWith({ receivedAt: -1, _id: -1 });
    expect(limit).toHaveBeenCalledWith(5);
    expect(events).toEqual([expect.objectContaining({ id: stored._id, environmentId: null, receivedAt: savedAt.toISOString() })]);
  });

  test("is a 404 for an unknown project", async () => {
    vi.mocked(projects.assertProjectExists).mockRejectedValueOnce(new NotFoundError("Project"));
    const find = vi.spyOn(EventModel, "find");

    await expect(listRecentEvents(integration.projectId, 5)).rejects.toBeInstanceOf(NotFoundError);
    expect(find).not.toHaveBeenCalled();
  });
});
