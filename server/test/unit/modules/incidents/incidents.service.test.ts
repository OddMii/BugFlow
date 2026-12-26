import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import IncidentModel from "../../../../src/modules/incidents/incidents.model";
import {
  changeIncidentStatus,
  clearDeletedEnvironments,
  createIncident,
  deleteIncident,
  deleteIncidentsOfProject,
  getIncident,
  listIncidents,
  onIncidentDeleted,
  updateIncident,
  upsertAutomaticIncident,
} from "../../../../src/modules/incidents/incidents.service";
import * as projects from "../../../../src/modules/projects";
import { ConflictError, NotFoundError, ValidationError } from "../../../../src/shared/http/httpErrors";

// There is no test database, so the model's database calls and the projects module are replaced.
vi.mock("../../../../src/modules/projects");
// The transaction just runs the work with a stand-in session.
vi.mock("../../../../src/shared/database/transaction", () => ({
  runInTransaction: (work: (session?: unknown) => Promise<unknown>) => work("session"),
}));

// Resets the replaced projects functions too, so an answer set in one test does not leak into the next.
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(projects.reserveIncidentNumber).mockResolvedValue(7);
});
afterEach(() => vi.restoreAllMocks());

const ID = "64b7f0c2a1b2c3d4e5f60801";
const PROJECT_ID = "64b7f0c2a1b2c3d4e5f60718";
const ENV_ID = "64b7f0c2a1b2c3d4e5f60719";

const existingIncident = (extra: object = {}) =>
  new IncidentModel({
    projectId: PROJECT_ID,
    number: 1,
    title: "Checkout fails",
    description: "Pay does nothing",
    category: "Functional",
    severity: "High",
    ...extra,
  });

const loadIncident = (incident = existingIncident()) => {
  const save = vi.spyOn(incident, "save").mockResolvedValue(incident);
  vi.spyOn(IncidentModel, "findById").mockResolvedValue(incident);
  return { incident, save };
};

// find() returns a query, and .sort() ends it.
const mockFind = (result: unknown[] = []) => {
  const sort = vi.fn().mockResolvedValue(result);
  const find = vi.spyOn(IncidentModel, "find").mockReturnValue({ sort } as unknown as ReturnType<typeof IncidentModel.find>);
  return { find, sort };
};

describe("upsertAutomaticIncident", () => {
  const event = {
    id: "64b7f0c2a1b2c3d4e5f60aaa", projectId: PROJECT_ID, environmentId: ENV_ID, fingerprint: "a".repeat(64),
    message: "User 1 not found", normalizedMessage: "User :id not found", receivedAt: new Date(),
  };

  const filter = { projectId: PROJECT_ID, fingerprint: event.fingerprint, source: "automatic" };
  const occurrence = {
    $inc: { occurrenceCount: 1 },
    $min: { firstSeenAt: event.receivedAt },
    $max: { lastSeenAt: event.receivedAt },
  };
  const cameBack = { status: "resolved", resolvedAt: { $lt: event.receivedAt } };
  const latestUpdate = [
    { ...filter, lastSeenAt: { $lte: event.receivedAt }, $nor: [cameBack] },
    { ...occurrence, $set: { latestEventId: event.id } },
  ];
  const lateUpdate = [{ ...filter, lastSeenAt: { $gt: event.receivedAt }, $nor: [cameBack] }, occurrence];
  const duplicateKey = Object.assign(new Error("E11000 duplicate key"), { code: 11000 });
  const matched = (matchedCount: number) => ({ matchedCount, upsertedCount: 0 }) as never;
  const upserted = { matchedCount: 0, upsertedCount: 1 } as never;
  // The id is read after the event was counted.
  const mockFound = (incident: object | null) =>
    vi.spyOn(IncidentModel, "findOne").mockReturnValue({ lean: () => Promise.resolve(incident) } as never);
  beforeEach(() => {
    mockFound({ _id: ID });
  });
  // Nothing matches while the incident does not exist: two checks with four updates each.
  const mockNoIncidentYet = () => {
    const updateOne = vi.spyOn(IncidentModel, "updateOne");
    for (let i = 0; i < 8; i++) updateOne.mockResolvedValueOnce(matched(0));
    return updateOne;
  };

  test("updates the incident of a known error and uses no BUG number", async () => {
    const updateOne = vi.spyOn(IncidentModel, "updateOne").mockResolvedValue(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne.mock.calls).toEqual([latestUpdate]);
    expect(projects.reserveIncidentNumber).not.toHaveBeenCalled();
  });

  test("gives the id of the incident, also when it was just opened", async () => {
    vi.spyOn(IncidentModel, "updateOne").mockResolvedValueOnce(matched(1));
    expect(await upsertAutomaticIncident(event)).toBe(ID);

    mockNoIncidentYet().mockResolvedValueOnce(upserted);
    expect(await upsertAutomaticIncident(event)).toBe(ID);
    expect(IncidentModel.findOne).toHaveBeenLastCalledWith(filter, { _id: 1 });
  });

  test("gives null when the incident was deleted right after the event was counted", async () => {
    vi.spyOn(IncidentModel, "updateOne").mockResolvedValue(matched(1));
    mockFound(null);

    expect(await upsertAutomaticIncident(event)).toBeNull();
  });

  test("counts an event that is not the latest without changing latestEventId", async () => {
    const updateOne = vi.spyOn(IncidentModel, "updateOne")
      .mockResolvedValueOnce(matched(0)).mockResolvedValueOnce(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne.mock.calls).toEqual([latestUpdate, lateUpdate]);
    expect(projects.reserveIncidentNumber).not.toHaveBeenCalled();
  });

  test("reopens a resolved incident and counts the event in one update", async () => {
    const updateOne = vi.spyOn(IncidentModel, "updateOne")
      .mockResolvedValueOnce(matched(0)).mockResolvedValueOnce(matched(0)).mockResolvedValueOnce(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne).toHaveBeenCalledTimes(3);
    expect(updateOne).toHaveBeenLastCalledWith(
      { ...filter, lastSeenAt: { $lte: event.receivedAt }, ...cameBack },
      {
        ...occurrence,
        $set: { status: "open", latestEventId: event.id },
        $unset: { resolvedAt: "", resolutionNote: "" },
        $push: {
          statusHistory: {
            previousStatus: "resolved", newStatus: "open", changedAt: expect.any(Date), triggeredBy: "system",
            note: "A new matching error was received.",
          },
        },
      },
    );
    expect(projects.reserveIncidentNumber).not.toHaveBeenCalled();
  });

  test("upserts an incident with the next BUG number for a new error", async () => {
    const updateOne = mockNoIncidentYet().mockResolvedValueOnce(upserted);

    await upsertAutomaticIncident(event);

    expect(updateOne).toHaveBeenLastCalledWith(
      filter,
      {
        $setOnInsert: expect.objectContaining({
          number: 7, source: "automatic", title: "User :id not found", occurrenceCount: 1,
          firstSeenAt: event.receivedAt, lastSeenAt: event.receivedAt, latestEventId: event.id,
        }),
      },
      { upsert: true, runValidators: true },
    );
  });

  test("counts the event on the other incident when the unique index refuses a second one", async () => {
    const updateOne = mockNoIncidentYet().mockRejectedValueOnce(duplicateKey).mockResolvedValueOnce(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne).toHaveBeenLastCalledWith(...latestUpdate);
  });

  test("counts the event when the upsert finds an incident another server just opened", async () => {
    const updateOne = mockNoIncidentYet().mockResolvedValueOnce(matched(1)).mockResolvedValueOnce(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne).toHaveBeenCalledTimes(10);
    expect(updateOne).toHaveBeenLastCalledWith(...latestUpdate);
  });

  test.each([
    ["another error", new Error("database down")],
    ["a duplicate key without a matching incident", duplicateKey],
  ])("passes on %s", async (_name, error) => {
    mockNoIncidentYet().mockRejectedValueOnce(error).mockResolvedValue(matched(0));

    await expect(upsertAutomaticIncident(event)).rejects.toBe(error);
  });

  // Acts like MongoDB: an update matches only after an upsert saved the incident.
  const mockCollection = () => {
    let saved = false;
    return vi.spyOn(IncidentModel, "updateOne").mockImplementation((async (_filter: unknown, _update: unknown, options?: object) => {
      const matchedCount = saved ? 1 : 0;
      const upsertedCount = options && !saved ? 1 : 0;
      if (options) saved = true;
      return { matchedCount, upsertedCount };
    }) as never);
  };

  test("events of the same new error at the same moment reserve one BUG number", async () => {
    mockCollection();

    await Promise.all(Array.from({ length: 10 }, () => upsertAutomaticIncident(event)));

    expect(projects.reserveIncidentNumber).toHaveBeenCalledOnce();
  });

  test("a waiting event opens the incident itself when the first one fails", async () => {
    const updateOne = mockCollection();
    vi.mocked(projects.reserveIncidentNumber).mockRejectedValueOnce(new Error("database down"));

    const results = await Promise.allSettled([upsertAutomaticIncident(event), upsertAutomaticIncident(event)]);

    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(updateOne.mock.calls.filter(([, , options]) => options)).toHaveLength(1);
  });
});

describe("listIncidents", () => {
  test("finds the incidents of one project only", async () => {
    const { find } = mockFind();

    await listIncidents({ projectId: PROJECT_ID, sort: "updated" });

    expect(find).toHaveBeenCalledWith({ projectId: PROJECT_ID });
  });

  test("adds every filter, and searches the title ignoring case as plain text", async () => {
    const { find } = mockFind();

    await listIncidents({
      projectId: PROJECT_ID,
      search: "a.b",
      status: "open",
      severity: "High",
      category: "Backend",
      environment: ENV_ID,
      sort: "updated",
    });

    expect(find).toHaveBeenCalledWith({
      projectId: PROJECT_ID,
      title: { $regex: "a\\.b", $options: "i" },
      status: "open",
      severity: "High",
      category: "Backend",
      environmentId: ENV_ID,
    });
  });

  test("the unknown environment means no environment", async () => {
    const { find } = mockFind();

    await listIncidents({ projectId: PROJECT_ID, environment: "unknown", sort: "updated" });

    expect(find).toHaveBeenCalledWith({ projectId: PROJECT_ID, environmentId: null });
  });

  test.each([
    ["updated", { updatedAt: -1, _id: 1 }],
    ["newest", { createdAt: -1, _id: 1 }],
    ["oldest", { createdAt: 1, _id: 1 }],
  ] as const)("sorts by %s", async (sortKey, expected) => {
    const { sort } = mockFind();

    await listIncidents({ projectId: PROJECT_ID, sort: sortKey });

    expect(sort).toHaveBeenCalledWith(expected);
  });

  test("sorts by severity, keeping the last updated first inside the same severity", async () => {
    const make = (title: string, severity: string) => existingIncident({ title, severity });
    const found = [make("a", "Low"), make("b", "Critical"), make("c", "Low"), make("d", "High")];

    mockFind([...found]);
    const highest = await listIncidents({ projectId: PROJECT_ID, sort: "severity-desc" });
    mockFind([...found]);
    const lowest = await listIncidents({ projectId: PROJECT_ID, sort: "severity-asc" });

    expect(highest.map((incident) => incident.title)).toEqual(["b", "d", "a", "c"]);
    expect(lowest.map((incident) => incident.title)).toEqual(["a", "c", "d", "b"]);
  });
});

describe("getIncident", () => {
  test("returns the incident", async () => {
    const { incident } = loadIncident();

    expect(await getIncident(ID)).toBe(incident);
  });

  test("throws NotFoundError when there is none", async () => {
    vi.spyOn(IncidentModel, "findById").mockResolvedValue(null);

    await expect(getIncident(ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("createIncident", () => {
  const input = {
    projectId: PROJECT_ID,
    title: "Checkout fails",
    description: "Pay does nothing",
    category: "Functional",
    severity: "High",
  } as const;

  test("gives the next BUG number of the project", async () => {
    const create = vi.spyOn(IncidentModel, "create").mockResolvedValue({} as never);

    await createIncident(input);

    expect(projects.reserveIncidentNumber).toHaveBeenCalledWith(PROJECT_ID);
    expect(create).toHaveBeenCalledWith({ ...input, number: 7 });
    expect(projects.assertProjectEnvironment).not.toHaveBeenCalled();
  });

  test("checks that the environment belongs to the project", async () => {
    vi.spyOn(IncidentModel, "create").mockResolvedValue({} as never);

    await createIncident({ ...input, environmentId: ENV_ID });

    expect(projects.assertProjectEnvironment).toHaveBeenCalledWith(PROJECT_ID, ENV_ID);
  });

  test("takes no number when the environment is wrong", async () => {
    vi.mocked(projects.assertProjectEnvironment).mockRejectedValue(new ValidationError([]));
    const create = vi.spyOn(IncidentModel, "create");

    await expect(createIncident({ ...input, environmentId: ENV_ID })).rejects.toBeInstanceOf(ValidationError);
    expect(projects.reserveIncidentNumber).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  test("passes on NotFoundError when the project does not exist", async () => {
    vi.mocked(projects.reserveIncidentNumber).mockRejectedValue(new NotFoundError("Project"));

    await expect(createIncident(input)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("updateIncident", () => {
  test("changes only what is sent and saves", async () => {
    const { incident, save } = loadIncident();

    await updateIncident(ID, { title: "New title" });

    expect(incident.title).toBe("New title");
    expect(incident.description).toBe("Pay does nothing");
    expect(save).toHaveBeenCalledOnce();
  });

  test("clears an optional text when an empty text is sent", async () => {
    const { incident } = loadIncident(existingIncident({ affectedUrl: "https://shop.com" }));

    await updateIncident(ID, { affectedUrl: "" });

    expect(incident.affectedUrl).toBeUndefined();
  });

  test("checks a new environment against the project of the incident", async () => {
    loadIncident();

    await updateIncident(ID, { environmentId: ENV_ID });

    expect(projects.assertProjectEnvironment).toHaveBeenCalledWith(PROJECT_ID, ENV_ID);
  });

  test("lets the environment become unknown", async () => {
    const { incident } = loadIncident(existingIncident({ environmentId: ENV_ID }));

    await updateIncident(ID, { environmentId: null });

    expect(incident.environmentId).toBeNull();
    expect(projects.assertProjectEnvironment).not.toHaveBeenCalled();
  });

  test("refuses to edit a resolved incident", async () => {
    const { save } = loadIncident(existingIncident({ status: "resolved" }));

    await expect(updateIncident(ID, { title: "New title" })).rejects.toBeInstanceOf(ConflictError);
    expect(save).not.toHaveBeenCalled();
  });

  test("throws NotFoundError when there is no such incident", async () => {
    vi.spyOn(IncidentModel, "findById").mockResolvedValue(null);

    await expect(updateIncident(ID, { title: "New title" })).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("changeIncidentStatus", () => {
  type UpdateChange = {
    $set: Record<string, unknown>;
    $unset?: Record<string, unknown>;
    $push: { statusHistory: Record<string, unknown> };
  };

  // The change is one findOneAndUpdate, so the tests look at the filter and the update it receives.
  const mockUpdate = (from: string = "open", result: unknown = existingIncident()) => {
    vi.spyOn(IncidentModel, "findById").mockResolvedValue(existingIncident({ status: from }));
    const update = vi.spyOn(IncidentModel, "findOneAndUpdate").mockResolvedValue(result as never);
    const sent = () => ({
      filter: update.mock.calls[0][0] as unknown as Record<string, unknown>,
      change: update.mock.calls[0][1] as unknown as UpdateChange,
      options: update.mock.calls[0][2],
    });
    return { update, sent };
  };

  test("switches between open and investigating with one update that writes the history", async () => {
    const { update, sent } = mockUpdate();

    await changeIncidentStatus(ID, { status: "investigating" });

    expect(update).toHaveBeenCalledOnce();
    const { filter, change, options } = sent();
    expect(filter).toEqual({ _id: ID, status: "open" });
    expect(change.$set).toEqual({ status: "investigating" });
    expect(change.$unset).toEqual({ resolvedAt: "", resolutionNote: "" });
    expect(change.$push.statusHistory).toMatchObject({ previousStatus: "open", newStatus: "investigating" });
    expect(change.$push.statusHistory).not.toHaveProperty("note");
    expect(options).toEqual({ new: true });
  });

  test("resolving sets the date and keeps the note in the incident and the history", async () => {
    const { sent } = mockUpdate();

    await changeIncidentStatus(ID, { status: "resolved", resolutionNote: "Fixed the handler" });

    const { change } = sent();
    expect(change.$set).toMatchObject({ status: "resolved", resolutionNote: "Fixed the handler" });
    expect(change.$set.resolvedAt).toBeInstanceOf(Date);
    expect(change.$unset).toBeUndefined();
    expect(change.$push.statusHistory).toMatchObject({ newStatus: "resolved", note: "Fixed the handler" });
    // The incident and its history record share one date.
    expect(change.$push.statusHistory.changedAt).toBe(change.$set.resolvedAt);
  });

  test("resolving without a note is fine", async () => {
    const { sent } = mockUpdate();

    await changeIncidentStatus(ID, { status: "resolved" });

    const { change } = sent();
    expect(change.$set.resolvedAt).toBeInstanceOf(Date);
    expect(change.$set).not.toHaveProperty("resolutionNote");
    expect(change.$push.statusHistory).not.toHaveProperty("note");
  });

  test("reopening clears the resolution and only adds to the history", async () => {
    const { sent } = mockUpdate("resolved");

    await changeIncidentStatus(ID, { status: "open" });

    const { filter, change } = sent();
    expect(filter.status).toBe("resolved");
    expect(change.$set).toEqual({ status: "open" });
    expect(change.$unset).toEqual({ resolvedAt: "", resolutionNote: "" });
    expect(change.$push.statusHistory).toMatchObject({
      previousStatus: "resolved",
      newStatus: "open",
      triggeredBy: "user",
    });
  });

  test.each([
    ["open", "open"],
    ["resolved", "investigating"],
    ["investigating", "investigating"],
  ] as const)("refuses to change from %s to %s", async (from, to) => {
    const { update } = mockUpdate(from);

    await expect(changeIncidentStatus(ID, { status: to })).rejects.toBeInstanceOf(ConflictError);
    expect(update).not.toHaveBeenCalled();
  });

  test("throws NotFoundError when there is no such incident", async () => {
    vi.spyOn(IncidentModel, "findById").mockResolvedValue(null);

    await expect(changeIncidentStatus(ID, { status: "resolved" })).rejects.toBeInstanceOf(NotFoundError);
  });

  test("throws ConflictError when the status changed after it was read", async () => {
    mockUpdate("open", null);
    vi.spyOn(IncidentModel, "exists").mockResolvedValue({ _id: ID } as never);

    await expect(changeIncidentStatus(ID, { status: "resolved" })).rejects.toBeInstanceOf(ConflictError);
  });

  test("throws NotFoundError when the incident was deleted after it was read", async () => {
    mockUpdate("open", null);
    vi.spyOn(IncidentModel, "exists").mockResolvedValue(null);

    await expect(changeIncidentStatus(ID, { status: "resolved" })).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("deleteIncident", () => {
  test("deletes the incident", async () => {
    const remove = vi.spyOn(IncidentModel, "findByIdAndDelete").mockResolvedValue(existingIncident());

    await deleteIncident(ID);

    expect(remove).toHaveBeenCalledWith(ID, { session: "session" });
  });

  describe("with a listener", () => {
    const listener = vi.fn();
    let stop = () => {};
    beforeEach(() => {
      stop = onIncidentDeleted(listener);
    });
    afterEach(() => stop());

    test("tells it before the delete, in the transaction, and once more after it", async () => {
      const remove = vi.spyOn(IncidentModel, "findByIdAndDelete").mockResolvedValue(existingIncident());

      await deleteIncident(ID);

      expect(listener.mock.calls).toEqual([[ID, "session"], [ID, undefined]]);
      const [before, after] = listener.mock.invocationCallOrder;
      const removed = remove.mock.invocationCallOrder[0];
      expect(before).toBeLessThan(removed ?? 0);
      expect(after).toBeGreaterThan(removed ?? Infinity);
    });

    test("keeps the incident when the listener fails", async () => {
      const remove = vi.spyOn(IncidentModel, "findByIdAndDelete");
      listener.mockRejectedValueOnce(new Error("database down"));

      await expect(deleteIncident(ID)).rejects.toThrow("database down");
      expect(remove).not.toHaveBeenCalled();
    });

    test("only logs when the second call fails, because the incident is already deleted", async () => {
      vi.spyOn(IncidentModel, "findByIdAndDelete").mockResolvedValue(existingIncident());
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      listener.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("database down"));

      await expect(deleteIncident(ID)).resolves.toBeUndefined();
      expect(log).toHaveBeenCalledOnce();
    });
  });

  test("throws NotFoundError when there is no such incident", async () => {
    vi.spyOn(IncidentModel, "findByIdAndDelete").mockResolvedValue(null);

    await expect(deleteIncident(ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("deleteIncidentsOfProject", () => {
  test("deletes every incident of that project only", async () => {
    const deleteMany = vi.spyOn(IncidentModel, "deleteMany").mockResolvedValue({ deletedCount: 3 } as never);

    await deleteIncidentsOfProject(PROJECT_ID);

    expect(deleteMany).toHaveBeenCalledWith({ projectId: PROJECT_ID }, { session: undefined });
  });
});

describe("clearDeletedEnvironments", () => {
  test("makes the environment unknown, only in that project, without touching the update date", async () => {
    const updateMany = vi.spyOn(IncidentModel, "updateMany").mockResolvedValue({ modifiedCount: 2 } as never);

    await clearDeletedEnvironments(PROJECT_ID, [ENV_ID]);

    expect(updateMany).toHaveBeenCalledWith(
      { projectId: PROJECT_ID, environmentId: { $in: [ENV_ID] } },
      { $set: { environmentId: null } },
      { timestamps: false },
    );
  });
});
