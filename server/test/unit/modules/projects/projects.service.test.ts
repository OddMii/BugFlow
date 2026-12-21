import { afterEach, describe, expect, test, vi } from "vitest";
import ProjectModel from "../../../../src/modules/projects/projects.model";
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from "../../../../src/modules/projects/projects.service";
import { NotFoundError } from "../../../../src/shared/http/httpErrors";

// There is no test database, so the model's database calls are replaced.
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

    expect(remove).toHaveBeenCalledWith(ID);
  });

  test("throws NotFoundError when there is no such project", async () => {
    vi.spyOn(ProjectModel, "findByIdAndDelete").mockResolvedValue(null);

    await expect(deleteProject(ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});
