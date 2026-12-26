import { afterEach, describe, expect, test, vi } from "vitest";
import ProjectModel from "../../../../src/modules/projects/projects.model";
import {
  addEnvironment,
  assertProjectEnvironment,
  createProject,
  deleteEnvironment,
  deleteProject,
  getProject,
  listEnvironments,
  listProjects,
  onEnvironmentsDeleted,
  onProjectDeleted,
  reserveIncidentNumber,
  renameEnvironment,
  updateProject,
} from "../../../../src/modules/projects/projects.service";
import { ConflictError, NotFoundError, ValidationError } from "../../../../src/shared/http/httpErrors";

// There is no test database, so the model's database calls are replaced, and the transaction just runs the work.
vi.mock("../../../../src/shared/database/transaction", () => ({
  runInTransaction: (work: (session?: unknown) => Promise<unknown>) => work(undefined),
}));
afterEach(() => vi.restoreAllMocks());

const ID = "64b7f0c2a1b2c3d4e5f60718";
const ENV_ID = "64b7f0c2a1b2c3d4e5f60719";

const existingProject = () =>
  new ProjectModel({
    name: "Shop API",
    description: "Orders",
    environments: [{ _id: ENV_ID, name: "Staging" }],
  });

// find() returns a query that is built step by step: .sort() then .collation().
const mockFind = () => {
  const collation = vi.fn().mockResolvedValue([]);
  const sort = vi.fn().mockReturnValue({ collation });
  const find = vi.spyOn(ProjectModel, "find").mockReturnValue({ sort } as unknown as ReturnType<typeof ProjectModel.find>);
  return { find, sort, collation };
};

describe("listProjects", () => {
  test("finds everything when there is no search", async () => {
    const { find } = mockFind();

    await listProjects({ sort: "updated" });

    expect(find).toHaveBeenCalledWith({});
  });

  test("searches the name, ignoring case", async () => {
    const { find } = mockFind();

    await listProjects({ search: "shop", sort: "updated" });

    expect(find).toHaveBeenCalledWith({ name: { $regex: "shop", $options: "i" } });
  });

  test("treats special characters in the search as plain text", async () => {
    const { find } = mockFind();

    await listProjects({ search: "a.b(c)", sort: "updated" });

    expect(find).toHaveBeenCalledWith({ name: { $regex: "a\\.b\\(c\\)", $options: "i" } });
  });

  test.each([
    ["updated", { updatedAt: -1, _id: 1 }],
    ["newest", { createdAt: -1, _id: 1 }],
    ["oldest", { createdAt: 1, _id: 1 }],
    ["name-asc", { name: 1, _id: 1 }],
    ["name-desc", { name: -1, _id: 1 }],
  ] as const)("sorts by %s", async (sortKey, expected) => {
    const { sort } = mockFind();

    await listProjects({ sort: sortKey });

    expect(sort).toHaveBeenCalledWith(expected);
  });
});

describe("getProject", () => {
  test("returns the project", async () => {
    const project = existingProject();
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(project);

    expect(await getProject(ID)).toBe(project);
  });

  test("throws NotFoundError when there is none", async () => {
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(null);

    await expect(getProject(ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("createProject", () => {
  test("turns an environment id into _id", async () => {
    const create = vi.spyOn(ProjectModel, "create").mockResolvedValue({} as never);

    await createProject({
      name: "Shop",
      description: "Orders",
      environments: [{ id: ENV_ID, name: "Staging" }, { name: "QA" }],
    });

    expect(create).toHaveBeenCalledWith({
      name: "Shop",
      description: "Orders",
      environments: [{ _id: ENV_ID, name: "Staging" }, { name: "QA" }],
    });
  });
});

describe("updateProject", () => {
  test("changes only what is sent and saves", async () => {
    const project = existingProject();
    const save = vi.spyOn(project, "save").mockResolvedValue(project);
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(project);

    await updateProject(ID, { description: "New text" });

    expect(project.description).toBe("New text");
    expect(project.name).toBe("Shop API");
    expect(save).toHaveBeenCalledOnce();
  });

  test("keeps the id of an environment that is renamed", async () => {
    const project = existingProject();
    vi.spyOn(project, "save").mockResolvedValue(project);
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(project);

    await updateProject(ID, { environments: [{ id: ENV_ID, name: "Pre-production" }, { name: "QA" }] });

    expect(project.environments).toHaveLength(2);
    expect(String(project.environments[0]._id)).toBe(ENV_ID);
    expect(project.environments[0].name).toBe("Pre-production");
    expect(project.environments[1]._id).toBeDefined();
  });

  test("clears the website when an empty text is sent", async () => {
    const project = new ProjectModel({ name: "Shop", description: "Orders", websiteUrl: "https://shop.com" });
    vi.spyOn(project, "save").mockResolvedValue(project);
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(project);

    await updateProject(ID, { websiteUrl: "" });

    expect(project.websiteUrl).toBeUndefined();
  });

  test("throws NotFoundError when there is no such project", async () => {
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(null);

    await expect(updateProject(ID, { name: "New" })).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("deleteProject", () => {
  test("deletes the project", async () => {
    const remove = vi.spyOn(ProjectModel, "findByIdAndDelete").mockResolvedValue(existingProject());

    await deleteProject(ID);

    expect(remove).toHaveBeenCalledWith(ID, { session: undefined });
  });

  test("throws NotFoundError when there is no such project", async () => {
    vi.spyOn(ProjectModel, "findByIdAndDelete").mockResolvedValue(null);

    await expect(deleteProject(ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("environments", () => {
  const loadProject = (project = existingProject()) => {
    const save = vi.spyOn(project, "save").mockResolvedValue(project);
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(project);
    return { project, save };
  };

  test("lists the environments", async () => {
    const { project } = loadProject();

    expect(await listEnvironments(ID)).toBe(project.environments);
  });

  test("adds an environment, saves, and returns the new one", async () => {
    const { project, save } = loadProject();

    const added = await addEnvironment(ID, { name: "QA" });

    expect(added.name).toBe("QA");
    expect(String(added._id)).toBe(String(project.environments[1]._id));
    expect(save).toHaveBeenCalledOnce();
  });

  test("refuses a name that is used, ignoring case", async () => {
    const { save } = loadProject();

    await expect(addEnvironment(ID, { name: "staging" })).rejects.toBeInstanceOf(ConflictError);
    expect(save).not.toHaveBeenCalled();
  });

  test("refuses a sixth environment", async () => {
    const project = existingProject();
    ["A", "B", "C", "D"].forEach((name) => project.environments.push({ name }));
    const { save } = loadProject(project);

    await expect(addEnvironment(ID, { name: "F" })).rejects.toBeInstanceOf(ConflictError);
    expect(save).not.toHaveBeenCalled();
  });

  test("renames an environment and keeps its id", async () => {
    const { project, save } = loadProject();

    await renameEnvironment(ID, ENV_ID, { name: "Pre-production" });

    expect(project.environments[0].name).toBe("Pre-production");
    expect(String(project.environments[0]._id)).toBe(ENV_ID);
    expect(save).toHaveBeenCalledOnce();
  });

  test("lets an environment change only the case of its own name", async () => {
    const { project } = loadProject();

    await renameEnvironment(ID, ENV_ID, { name: "STAGING" });

    expect(project.environments[0].name).toBe("STAGING");
  });

  test("refuses to rename to the name of another environment", async () => {
    const project = existingProject();
    project.environments.push({ name: "QA" });
    loadProject(project);

    await expect(renameEnvironment(ID, ENV_ID, { name: "qa" })).rejects.toBeInstanceOf(ConflictError);
  });

  test("answers not found for an environment that does not exist", async () => {
    loadProject();
    const other = "64b7f0c2a1b2c3d4e5f60799";

    await expect(renameEnvironment(ID, other, { name: "QA" })).rejects.toBeInstanceOf(NotFoundError);
    await expect(deleteEnvironment(ID, other)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("deletes an environment and saves", async () => {
    const { project, save } = loadProject();

    await deleteEnvironment(ID, ENV_ID);

    expect(project.environments).toHaveLength(0);
    expect(save).toHaveBeenCalledOnce();
  });

  test("answers not found when the project does not exist", async () => {
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(null);

    await expect(listEnvironments(ID)).rejects.toBeInstanceOf(NotFoundError);
    await expect(addEnvironment(ID, { name: "QA" })).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("reserveIncidentNumber", () => {
  test("adds one to the counter in one database step and returns the new number", async () => {
    const update = vi
      .spyOn(ProjectModel, "findByIdAndUpdate")
      .mockResolvedValue({ incidentCounter: 4 } as never);

    expect(await reserveIncidentNumber(ID, "session" as never)).toBe(4);
    expect(update).toHaveBeenCalledWith(
      ID,
      { $inc: { incidentCounter: 1 } },
      { new: true, timestamps: false, session: "session" },
    );
  });

  test("throws NotFoundError when there is no such project", async () => {
    vi.spyOn(ProjectModel, "findByIdAndUpdate").mockResolvedValue(null);

    await expect(reserveIncidentNumber(ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("assertProjectEnvironment", () => {
  test("accepts an environment of the project", async () => {
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(existingProject());

    await expect(assertProjectEnvironment(ID, ENV_ID)).resolves.toBeUndefined();
  });

  test("refuses an environment of another project", async () => {
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(existingProject());

    await expect(assertProjectEnvironment(ID, "64b7f0c2a1b2c3d4e5f60799")).rejects.toBeInstanceOf(ValidationError);
  });

  test("throws NotFoundError when there is no such project", async () => {
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(null);

    await expect(assertProjectEnvironment(ID, ENV_ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("onProjectDeleted", () => {
  test("calls the listeners with the id after the project is deleted", async () => {
    const calls: string[] = [];
    const remove = vi.spyOn(ProjectModel, "findByIdAndDelete").mockImplementation((() => {
      calls.push("deleted");
      return Promise.resolve(existingProject());
    }) as never);
    const stop = onProjectDeleted(async (id) => {
      calls.push(`listener ${id}`);
    });

    await deleteProject(ID);
    stop();

    expect(remove).toHaveBeenCalledWith(ID, { session: undefined });
    expect(calls).toEqual(["deleted", `listener ${ID}`]);
  });

  test("does not call them when the project does not exist", async () => {
    vi.spyOn(ProjectModel, "findByIdAndDelete").mockResolvedValue(null);
    const listener = vi.fn().mockResolvedValue(undefined);
    const stop = onProjectDeleted(listener);

    await expect(deleteProject(ID)).rejects.toBeInstanceOf(NotFoundError);
    stop();

    expect(listener).not.toHaveBeenCalled();
  });

  test("stops calling a listener that was removed", async () => {
    vi.spyOn(ProjectModel, "findByIdAndDelete").mockResolvedValue(existingProject());
    const listener = vi.fn().mockResolvedValue(undefined);
    onProjectDeleted(listener)();

    await deleteProject(ID);

    expect(listener).not.toHaveBeenCalled();
  });

  test("passes on an error from a listener", async () => {
    vi.spyOn(ProjectModel, "findByIdAndDelete").mockResolvedValue(existingProject());
    const stop = onProjectDeleted(() => Promise.reject(new Error("boom")));

    await expect(deleteProject(ID)).rejects.toThrow("boom");
    stop();
  });
});

describe("onEnvironmentsDeleted", () => {
  const OTHER_ID = "64b7f0c2a1b2c3d4e5f60720";

  const listen = () => {
    const listener = vi.fn().mockResolvedValue(undefined);
    return { listener, stop: onEnvironmentsDeleted(listener) };
  };
  const loadProject = () => {
    const project = existingProject();
    project.environments.push({ _id: OTHER_ID, name: "QA" });
    vi.spyOn(project, "save").mockResolvedValue(project);
    vi.spyOn(ProjectModel, "findById").mockResolvedValue(project);
    return project;
  };

  test("tells the listeners when one environment is deleted", async () => {
    loadProject();
    const { listener, stop } = listen();

    await deleteEnvironment(ID, ENV_ID);
    stop();

    expect(listener).toHaveBeenCalledExactlyOnceWith(ID, [ENV_ID]);
  });

  test("does not tell them when the environment does not exist", async () => {
    loadProject();
    const { listener, stop } = listen();

    await expect(deleteEnvironment(ID, "64b7f0c2a1b2c3d4e5f60799")).rejects.toBeInstanceOf(NotFoundError);
    stop();

    expect(listener).not.toHaveBeenCalled();
  });

  test("does not tell them when saving fails", async () => {
    const project = loadProject();
    vi.spyOn(project, "save").mockRejectedValue(new Error("refused"));
    const { listener, stop } = listen();

    await expect(deleteEnvironment(ID, ENV_ID)).rejects.toThrow("refused");
    stop();

    expect(listener).not.toHaveBeenCalled();
  });

  test("tells them about environments that a project update leaves out", async () => {
    loadProject();
    const { listener, stop } = listen();

    await updateProject(ID, { environments: [{ id: OTHER_ID, name: "QA" }, { name: "New one" }] });
    stop();

    expect(listener).toHaveBeenCalledExactlyOnceWith(ID, [ENV_ID]);
  });

  test("does not tell them when a project update keeps or renames every environment", async () => {
    loadProject();
    const { listener, stop } = listen();

    await updateProject(ID, { environments: [{ id: ENV_ID, name: "Renamed" }, { id: OTHER_ID, name: "QA" }] });
    await updateProject(ID, { description: "New text" });
    stop();

    expect(listener).not.toHaveBeenCalled();
  });
});
