import { afterEach, describe, expect, test, vi } from "vitest";
import { createFingerprint } from "../../../../src/modules/events/events.fingerprint";
import EventModel from "../../../../src/modules/events/events.model";
import { clearDeletedEnvironments, createEvent, deleteEventsOfProject, getConnectionStatus, listIncidentEvents, listRecentEvents, unlinkEventsOfIncident } from "../../../../src/modules/events/events.service";
import { NotFoundError } from "../../../../src/shared/http/httpErrors";
import * as incidents from "../../../../src/modules/incidents";
import * as transaction from "../../../../src/shared/database/transaction";
import * as projects from "../../../../src/modules/projects";

vi.mock("../../../../src/modules/projects");
vi.mock("../../../../src/modules/incidents");
// By default the work runs like on a database without transactions.
vi.mock("../../../../src/shared/database/transaction", () => ({
  runInTransaction: vi.fn((work: (session?: unknown) => Promise<unknown>) => work(undefined)),
}));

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

  test("answers only with a receipt, not the saved event", async () => {
    vi.mocked(incidents.upsertAutomaticIncident).mockResolvedValueOnce(null);
    vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    const answer = await createEvent(integration, { type: "error", message: "Boom", stackTrace: "trace" });

    expect(answer).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{24}$/), status: "received", receivedAt: expect.stringMatching(/^\d{4}-.*Z$/), incidentId: null,
    });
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

  test("gives the event to the incidents module, with both messages", async () => {
    vi.mocked(projects.findEnvironmentIdByName).mockResolvedValueOnce("64b7f0c2a1b2c3d4e5f60bbb");
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);

    await createEvent(integration, { type: "error", message: "User 123 not found", environment: "production", statusCode: 503 });

    const saved = create.mock.calls[0]?.[0] as unknown as { _id: string; fingerprint: string; receivedAt: Date };
    expect(incidents.upsertAutomaticIncident).toHaveBeenLastCalledWith({
      id: saved._id,
      projectId: integration.projectId,
      environmentId: "64b7f0c2a1b2c3d4e5f60bbb",
      fingerprint: saved.fingerprint,
      message: "User 123 not found",
      normalizedMessage: "User :id not found",
      statusCode: 503,
      receivedAt: saved.receivedAt,
    });
  });

  test("saves the event without an incident when the incident cannot be created or updated", async () => {
    const create = vi.spyOn(EventModel, "create").mockImplementation(echo as never);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(incidents.upsertAutomaticIncident).mockRejectedValueOnce(new Error("database down"));

    const answer = await createEvent(integration, { type: "error", message: "Boom" });

    expect(answer.status).toBe("received");
    expect(create).toHaveBeenCalledOnce();
    expect(create.mock.calls[0]?.[0]).not.toHaveProperty("incidentId");
    expect(log).toHaveBeenCalledOnce();
  });

  describe("saving with the incident", () => {
    const incidentId = "64b7f0c2a1b2c3d4e5f60ccc";
    const input = { type: "error" as const, message: "Boom" };
    const down = new Error("database down");
    const setup = () => {
      vi.mocked(incidents.upsertAutomaticIncident).mockReset().mockResolvedValue(incidentId);
      vi.mocked(incidents.incidentExists).mockReset().mockResolvedValue(true);
      return {
        create: vi.spyOn(EventModel, "create").mockImplementation(echo as never),
        updateOne: vi.spyOn(EventModel, "updateOne").mockResolvedValue({} as never),
        log: vi.spyOn(console, "error").mockImplementation(() => {}),
      };
    };
    afterEach(() => {
      vi.mocked(incidents.upsertAutomaticIncident).mockReset();
      vi.mocked(incidents.incidentExists).mockReset();
    });

    test("finds the incident first, then saves the event once with its id", async () => {
      const { create, updateOne } = setup();

      const { id } = await createEvent(integration, input);

      expect(create).toHaveBeenCalledOnce();
      expect(create.mock.calls[0]?.[0]).toMatchObject({ _id: id, incidentId });
      expect(vi.mocked(incidents.upsertAutomaticIncident).mock.invocationCallOrder[0]).toBeLessThan(create.mock.invocationCallOrder[0] ?? 0);
      expect(updateOne).not.toHaveBeenCalled();
    });

    test("saves no link when there is no incident", async () => {
      const { create } = setup();
      vi.mocked(incidents.upsertAutomaticIncident).mockResolvedValue(null);

      await createEvent(integration, input);

      expect(create.mock.calls[0]?.[0]).not.toHaveProperty("incidentId");
      expect(incidents.incidentExists).not.toHaveBeenCalled();
    });

    test("does not count an event that cannot be saved", async () => {
      const { create } = setup();

      await expect(createEvent(integration, { ...input, message: "x".repeat(2001) })).rejects.toHaveProperty("name", "ValidationError");

      expect(incidents.upsertAutomaticIncident).not.toHaveBeenCalled();
      expect(create).not.toHaveBeenCalled();
    });

    test("tries a failed save again with the same id, without counting the event twice", async () => {
      const { create } = setup();
      create.mockRejectedValueOnce(down).mockRejectedValueOnce(down);

      const { id } = await createEvent(integration, input);

      expect(create.mock.calls.map(([event]) => (event as unknown as { _id: string })._id)).toEqual([id, id, id]);
      expect(incidents.upsertAutomaticIncident).toHaveBeenCalledOnce();
    });

    test("accepts a repeated save that finds the event already there", async () => {
      const { create } = setup();
      create.mockRejectedValueOnce(down).mockRejectedValueOnce(Object.assign(new Error("E11000"), { code: 11000 }));

      expect((await createEvent(integration, input)).status).toBe("received");
      expect(create).toHaveBeenCalledTimes(2);
    });

    test("fails when the event cannot be saved after every try", async () => {
      const { create } = setup();
      create.mockRejectedValue(down);

      await expect(createEvent(integration, input)).rejects.toBe(down);
      expect(create).toHaveBeenCalledTimes(3);
    });

    test("removes the link when the incident was deleted in the meantime, also after a failed check", async () => {
      const { updateOne } = setup();
      vi.mocked(incidents.incidentExists).mockRejectedValueOnce(down).mockResolvedValueOnce(false);

      const { id } = await createEvent(integration, input);

      expect(updateOne.mock.calls).toEqual([[{ _id: id, incidentId }, { $unset: { incidentId: "" } }]]);
    });

    test("logs once and still answers with a receipt when the incident cannot be checked", async () => {
      const { log } = setup();
      vi.mocked(incidents.incidentExists).mockRejectedValue(down);

      expect((await createEvent(integration, input)).status).toBe("received");
      expect(incidents.incidentExists).toHaveBeenCalledTimes(3);
      expect(log).toHaveBeenCalledOnce();
    });
  });

  describe("in a transaction", () => {
    const incidentId = "64b7f0c2a1b2c3d4e5f60ccc";
    const input = { type: "error" as const, message: "Boom" };
    const down = new Error("database down");
    const duplicate = Object.assign(new Error("E11000"), { code: 11000 });
    const session = "session";
    const setup = () => {
      vi.mocked(transaction.runInTransaction).mockReset().mockImplementation((work) => work(session as never));
      vi.mocked(incidents.upsertAutomaticIncident).mockReset().mockResolvedValue(incidentId);
      vi.mocked(incidents.incidentExists).mockReset();
      return {
        create: vi.spyOn(EventModel, "create").mockResolvedValue([] as never),
        log: vi.spyOn(console, "error").mockImplementation(() => {}),
      };
    };
    afterEach(() => {
      vi.mocked(transaction.runInTransaction).mockReset().mockImplementation((work) => work(undefined));
      vi.mocked(incidents.upsertAutomaticIncident).mockReset();
    });

    test("updates the incident and saves the event with the same session", async () => {
      const { create } = setup();

      const answer = await createEvent(integration, input);

      expect(answer.incidentId).toBe(incidentId);
      expect(incidents.upsertAutomaticIncident).toHaveBeenCalledWith(expect.objectContaining({ id: answer.id }), session);
      expect(create.mock.calls).toEqual([[[expect.objectContaining({ _id: answer.id, incidentId })], { session }]]);
    });

    test("fails when the event cannot be saved, without saving it outside the transaction", async () => {
      const { create } = setup();
      create.mockRejectedValue(down);

      await expect(createEvent(integration, input)).rejects.toBe(down);
      expect(create).toHaveBeenCalledOnce();
    });

    test("saves the event without an incident when the incident step fails", async () => {
      const { create, log } = setup();
      vi.mocked(incidents.upsertAutomaticIncident).mockRejectedValue(down);

      expect((await createEvent(integration, input)).incidentId).toBeNull();
      expect(create).toHaveBeenCalledOnce();
      expect(create.mock.calls[0]?.[0]).not.toHaveProperty("incidentId");
      expect(log).toHaveBeenCalledOnce();
    });

    test("starts a new transaction when another event just opened the same incident", async () => {
      const { create, log } = setup();
      vi.mocked(incidents.upsertAutomaticIncident).mockRejectedValueOnce(duplicate);

      expect((await createEvent(integration, input)).incidentId).toBe(incidentId);
      expect(transaction.runInTransaction).toHaveBeenCalledTimes(2);
      expect(create).toHaveBeenCalledOnce();
      expect(log).not.toHaveBeenCalled();
    });

    test("saves the event once when the database refuses the transaction", async () => {
      const { create } = setup();
      // The first call is refused, then the work runs again without a session.
      vi.mocked(transaction.runInTransaction).mockImplementation(async (work) => {
        await work(session as never).catch(() => undefined);
        return work(undefined);
      });
      vi.mocked(incidents.upsertAutomaticIncident).mockRejectedValueOnce(new Error("no transactions"));
      vi.mocked(incidents.incidentExists).mockResolvedValue(true);

      expect((await createEvent(integration, input)).incidentId).toBe(incidentId);
      expect(create).toHaveBeenCalledOnce();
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

  await expect(listIncidentEvents("64b7f0c2a1b2c3d4e5f60ccc", 1, 20, "newest")).rejects.toBeInstanceOf(NotFoundError);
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
    vi.mocked(incidents.findIncidentNumbers).mockResolvedValueOnce(new Map());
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

  test("adds the BUG number, asks once per incident, and leaves out the link of an incident that is gone", async () => {
    const [known, gone] = ["64b7f0c2a1b2c3d4e5f60ccc", "64b7f0c2a1b2c3d4e5f60ddd"];
    const rows = [{ ...stored, incidentId: known }, { ...stored, incidentId: known }, { ...stored, incidentId: gone }, stored];
    vi.spyOn(EventModel, "find").mockReturnValue({ sort: () => ({ limit: () => ({ lean: () => Promise.resolve(rows) }) }) } as never);
    vi.mocked(incidents.findIncidentNumbers).mockResolvedValueOnce(new Map([[known, 7]]));

    const events = await listRecentEvents(integration.projectId, 5);

    expect(incidents.findIncidentNumbers).toHaveBeenLastCalledWith([known, gone]);
    expect(events.map(({ incidentId, incidentNumber }) => [incidentId, incidentNumber])).toEqual([
      [known, 7], [known, 7], [undefined, undefined], [undefined, undefined],
    ]);
  });

  test("is a 404 for an unknown project", async () => {
    vi.mocked(projects.assertProjectExists).mockRejectedValueOnce(new NotFoundError("Project"));
    const find = vi.spyOn(EventModel, "find");

    await expect(listRecentEvents(integration.projectId, 5)).rejects.toBeInstanceOf(NotFoundError);
    expect(find).not.toHaveBeenCalled();
  });
});
