import { afterEach, describe, expect, test, vi } from "vitest";
import { createFingerprint } from "../../../../src/modules/events/events.fingerprint";
import EventModel from "../../../../src/modules/events/events.model";
import { clearDeletedEnvironments, createEvent, deleteEventsOfProject, getConnectionStatus, listIncidentEvents, listRecentEvents, unlinkEventsOfIncident } from "../../../../src/modules/events/events.service";
import { NotFoundError } from "../../../../src/shared/http/httpErrors";
import * as incidents from "../../../../src/modules/incidents";
import * as projects from "../../../../src/modules/projects";

vi.mock("../../../../src/modules/projects");
vi.mock("../../../../src/modules/incidents");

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

  test("saves the message as it was sent, not the normalized one", async () => {
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    await createEvent(integration, { type: "error", message: "User 123  not found" });

    expect(create.mock.calls[0]?.[0]).toHaveProperty("message", "User 123  not found");
  });

  test("saves the fingerprint of the event, using the environment id that was found", async () => {
    const environmentId = "64b7f0c2a1b2c3d4e5f60bbb";
    vi.mocked(projects.findEnvironmentIdByName).mockResolvedValueOnce(environmentId);
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);
    const input = { type: "error" as const, message: "User 123 not found", environment: "production", service: "api", endpoint: "/users/123", method: "GET" };

    await createEvent(integration, input);

    const expected = createFingerprint({ ...input, projectId: integration.projectId, environmentId });
    expect(create.mock.calls[0]?.[0]).toHaveProperty("fingerprint", expected);
    expect(create.mock.calls[0]?.[0]).not.toHaveProperty("incidentId");
  });

  test("gives the saved event to the incidents module, with both messages", async () => {
    vi.mocked(projects.findEnvironmentIdByName).mockResolvedValueOnce("64b7f0c2a1b2c3d4e5f60bbb");
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    await createEvent(integration, { type: "error", message: "User 123 not found", environment: "production", statusCode: 503 });

    const saved = create.mock.calls[0]?.[0] as unknown as { fingerprint: string; receivedAt: Date };
    expect(incidents.upsertAutomaticIncident).toHaveBeenLastCalledWith({
      id: "64b7f0c2a1b2c3d4e5f60aaa",
      projectId: integration.projectId,
      environmentId: "64b7f0c2a1b2c3d4e5f60bbb",
      fingerprint: saved.fingerprint,
      message: "User 123 not found",
      normalizedMessage: "User :id not found",
      statusCode: 503,
      receivedAt: saved.receivedAt,
    });
  });

  test("still answers with a receipt when the incident cannot be created or updated", async () => {
    vi.spyOn(EventModel, "create").mockImplementation(echo as never);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(incidents.upsertAutomaticIncident).mockRejectedValueOnce(new Error("database down"));

    const answer = await createEvent(integration, { type: "error", message: "Boom" });

    expect(answer.status).toBe("received");
    expect(log).toHaveBeenCalledOnce();
  });

  describe("linking to the incident", () => {
    const incidentId = "64b7f0c2a1b2c3d4e5f60ccc";
    const eventId = "64b7f0c2a1b2c3d4e5f60aaa";
    const setup = () => {
      vi.spyOn(EventModel, "create").mockImplementation(echo as never);
      return vi.spyOn(EventModel, "updateOne").mockResolvedValue({} as never);
    };

    test("saves the incident id on the event", async () => {
      const updateOne = setup();
      vi.mocked(incidents.upsertAutomaticIncident).mockResolvedValueOnce(incidentId);
      vi.mocked(incidents.incidentExists).mockResolvedValueOnce(true);

      await createEvent(integration, { type: "error", message: "Boom" });

      expect(updateOne.mock.calls).toEqual([[{ _id: eventId }, { $set: { incidentId } }]]);
    });

    test("removes the link when the incident was deleted in the meantime", async () => {
      const updateOne = setup();
      vi.mocked(incidents.upsertAutomaticIncident).mockResolvedValueOnce(incidentId);
      vi.mocked(incidents.incidentExists).mockResolvedValueOnce(false);

      await createEvent(integration, { type: "error", message: "Boom" });

      expect(updateOne).toHaveBeenLastCalledWith({ _id: eventId, incidentId }, { $unset: { incidentId: "" } });
    });

    test("saves no link when there is no incident", async () => {
      const updateOne = setup();
      vi.mocked(incidents.upsertAutomaticIncident).mockResolvedValueOnce(null);

      await createEvent(integration, { type: "error", message: "Boom" });

      expect(updateOne).not.toHaveBeenCalled();
    });

    test("tries the link again after a failure, without counting the event twice", async () => {
      const updateOne = setup().mockRejectedValueOnce(new Error("database down")).mockRejectedValueOnce(new Error("database down"));
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.mocked(incidents.upsertAutomaticIncident).mockClear().mockResolvedValueOnce(incidentId);
      vi.mocked(incidents.incidentExists).mockResolvedValueOnce(true);

      await createEvent(integration, { type: "error", message: "Boom" });

      expect(updateOne.mock.calls).toEqual(Array(3).fill([{ _id: eventId }, { $set: { incidentId } }]));
      expect(incidents.upsertAutomaticIncident).toHaveBeenCalledOnce();
      expect(log).not.toHaveBeenCalled();
    });

    test("tries again when checking the incident fails", async () => {
      const updateOne = setup();
      vi.mocked(incidents.upsertAutomaticIncident).mockResolvedValueOnce(incidentId);
      vi.mocked(incidents.incidentExists).mockRejectedValueOnce(new Error("database down")).mockResolvedValueOnce(false);

      await createEvent(integration, { type: "error", message: "Boom" });

      expect(updateOne).toHaveBeenLastCalledWith({ _id: eventId, incidentId }, { $unset: { incidentId: "" } });
    });

    test("logs once and still answers with a receipt when every try fails", async () => {
      const updateOne = setup().mockRejectedValue(new Error("database down"));
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      vi.mocked(incidents.upsertAutomaticIncident).mockResolvedValueOnce(incidentId);

      expect((await createEvent(integration, { type: "error", message: "Boom" })).status).toBe("received");
      expect(updateOne).toHaveBeenCalledTimes(3);
      expect(log).toHaveBeenCalledOnce();
    });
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

test("unlinkEventsOfIncident removes only the link, in the given session", async () => {
  const updateMany = vi.spyOn(EventModel, "updateMany").mockResolvedValue({} as never);

  await unlinkEventsOfIncident("64b7f0c2a1b2c3d4e5f60ccc", "session" as never);

  expect(updateMany).toHaveBeenCalledWith(
    { incidentId: "64b7f0c2a1b2c3d4e5f60ccc" }, { $unset: { incidentId: "" } }, { session: "session" },
  );
});

test("listIncidentEvents is a 404 for an unknown incident", async () => {
  vi.mocked(incidents.assertIncidentExists).mockRejectedValueOnce(new NotFoundError("Incident"));
  const find = vi.spyOn(EventModel, "find");

  await expect(listIncidentEvents("64b7f0c2a1b2c3d4e5f60ccc", 1, 20)).rejects.toBeInstanceOf(NotFoundError);
  expect(find).not.toHaveBeenCalled();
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
  test("is offline without active keys, even when events came before", () => {
    expect(getConnectionStatus(0, false)).toBe("offline");
    expect(getConnectionStatus(0, true)).toBe("offline");
  });

  test("is awaiting_first_event with an active key and no event through an active key", () => {
    expect(getConnectionStatus(1, false)).toBe("awaiting_first_event");
  });

  test("is connected when an event came through an active key, however long ago", () => {
    expect(getConnectionStatus(2, true)).toBe("connected");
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
