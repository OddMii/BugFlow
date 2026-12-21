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
  updateIncident,
} from "../../../../src/modules/incidents/incidents.service";
import * as projects from "../../../../src/modules/projects";
import { ConflictError, NotFoundError, ValidationError } from "../../../../src/shared/http/httpErrors";

// There is no test database, so the model's database calls and the projects module are replaced.
vi.mock("../../../../src/modules/projects");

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
  test("switches between open and investigating and writes the history", async () => {
    const { incident, save } = loadIncident();

    await changeIncidentStatus(ID, { status: "investigating" });

    expect(incident.status).toBe("investigating");
    expect(incident.statusHistory).toHaveLength(1);
    expect(incident.statusHistory[0]).toMatchObject({ previousStatus: "open", newStatus: "investigating" });
    expect(incident.resolvedAt).toBeUndefined();
    expect(save).toHaveBeenCalledOnce();
  });

  test("resolving sets the date and keeps the note in the incident and the history", async () => {
    const { incident } = loadIncident();

    await changeIncidentStatus(ID, { status: "resolved", resolutionNote: "Fixed the handler" });

    expect(incident.status).toBe("resolved");
    expect(incident.resolvedAt).toBeInstanceOf(Date);
    expect(incident.resolutionNote).toBe("Fixed the handler");
    expect(incident.statusHistory[0]).toMatchObject({ newStatus: "resolved", note: "Fixed the handler" });
  });

  test("resolving without a note is fine", async () => {
    const { incident } = loadIncident();

    await changeIncidentStatus(ID, { status: "resolved" });

    expect(incident.resolvedAt).toBeInstanceOf(Date);
    expect(incident.resolutionNote).toBeUndefined();
  });

  test("reopening clears the resolution but keeps the earlier history", async () => {
    const { incident } = loadIncident();
    await changeIncidentStatus(ID, { status: "resolved", resolutionNote: "Done" });

    await changeIncidentStatus(ID, { status: "open" });

    expect(incident.status).toBe("open");
    expect(incident.resolvedAt).toBeUndefined();
    expect(incident.resolutionNote).toBeUndefined();
    expect(incident.statusHistory).toHaveLength(2);
    expect(incident.statusHistory[0].note).toBe("Done");
  });

  test.each([
    ["open", "open"],
    ["resolved", "investigating"],
    ["investigating", "investigating"],
  ] as const)("refuses to change from %s to %s", async (from, to) => {
    const { save } = loadIncident(existingIncident({ status: from }));

    await expect(changeIncidentStatus(ID, { status: to })).rejects.toBeInstanceOf(ConflictError);
    expect(save).not.toHaveBeenCalled();
  });

  test("throws NotFoundError when there is no such incident", async () => {
    vi.spyOn(IncidentModel, "findById").mockResolvedValue(null);

    await expect(changeIncidentStatus(ID, { status: "resolved" })).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("deleteIncident", () => {
  test("deletes the incident", async () => {
    const remove = vi.spyOn(IncidentModel, "findByIdAndDelete").mockResolvedValue(existingIncident());

    await deleteIncident(ID);

    expect(remove).toHaveBeenCalledWith(ID);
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

    expect(deleteMany).toHaveBeenCalledWith({ projectId: PROJECT_ID });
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
