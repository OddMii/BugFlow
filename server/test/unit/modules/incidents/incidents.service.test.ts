import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import IncidentModel from "../../../../src/modules/incidents/incidents.model";
import {
  changeIncidentStatus,
  clearDeletedEnvironments,
  createIncident,
  deleteIncident,
  deleteIncidentsOfProject,
  getIncident,
  getIncidentDetails,
  listIncidents,
  onIncidentDeleted,
  setLatestEventFinder,
  updateIncident,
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

describe("getIncidentDetails", () => {
  const EVENT_ID = "64b7f0c2a1b2c3d4e5f60720";
  const event = { id: EVENT_ID, type: "error", message: "Boom", timestamp: "2026-12-26T10:00:00.000Z", receivedAt: "2026-12-26T10:00:00.000Z" };
  const finder = vi.fn();
  beforeEach(() => setLatestEventFinder(finder));
  afterEach(() => setLatestEventFinder(async () => null));

  test("adds the latest event to the fields of an automatic incident", async () => {
    const { incident } = loadIncident(existingIncident({ source: "automatic", latestEventId: EVENT_ID }));
    finder.mockResolvedValue(event);

    expect(await getIncidentDetails(ID)).toEqual({ ...incident.toJSON(), latestEvent: event });
    expect(finder).toHaveBeenCalledWith(ID, EVENT_ID);
  });

  test("gives null when the event is missing", async () => {
    loadIncident(existingIncident({ source: "automatic", latestEventId: EVENT_ID }));
    finder.mockResolvedValue(null);

    expect(await getIncidentDetails(ID)).toMatchObject({ title: "Checkout fails", latestEvent: null });
  });

  test("looks for no event for a manual incident", async () => {
    loadIncident();

    expect((await getIncidentDetails(ID)).latestEvent).toBeNull();
    expect(finder).not.toHaveBeenCalled();
  });

  test("a failed database read is still an error, not a missing event", async () => {
    loadIncident(existingIncident({ source: "automatic", latestEventId: EVENT_ID }));
    finder.mockRejectedValue(new Error("connection lost"));

    await expect(getIncidentDetails(ID)).rejects.toThrow("connection lost");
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
