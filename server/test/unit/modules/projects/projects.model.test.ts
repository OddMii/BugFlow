import { describe, expect, test } from "vitest";
import ProjectModel, {
  DESCRIPTION_MAX_LENGTH,
  MAX_ENVIRONMENTS,
  MAX_TECHNOLOGIES,
  NAME_MAX_LENGTH,
} from "../../../../src/modules/projects/projects.model";
import { normalizeError } from "../../../../src/shared/http/normalizeError";

const valid = () => ({
  name: "Shop API",
  description: "Orders and payments",
  technologies: ["Node.js", "MongoDB"],
  websiteUrl: "https://shop.example.com",
  icon: "cart",
  environments: [{ name: "Development" }, { name: "Production" }],
});

// Checks the rules of the schema without needing a database. Returns the names of the fields that failed.
const failedFields = async (data: object) => {
  const error = await new ProjectModel(data).validate().then(
    () => undefined,
    (thrown: unknown) => thrown,
  );
  return error === undefined ? [] : (normalizeError(error).details ?? []).map((detail) => detail.field);
};

describe("project model", () => {
  test("accepts a complete project", async () => {
    expect(await failedFields(valid())).toEqual([]);
  });

  test("needs only a name and a description", async () => {
    const project = new ProjectModel({ name: "Ab", description: "Cd" });

    await project.validate();

    expect(project.technologies).toHaveLength(0);
    expect(project.environments).toHaveLength(0);
    expect(project.incidentCounter).toBe(0);
    expect(project.websiteUrl).toBeUndefined();
  });

  test("requires a name and a description", async () => {
    expect(await failedFields({})).toEqual(expect.arrayContaining(["name", "description"]));
  });

  test("trims the name and rejects one that is empty or too short", async () => {
    expect(new ProjectModel({ ...valid(), name: "  Shop  " }).name).toBe("Shop");
    expect(await failedFields({ ...valid(), name: "  a  " })).toEqual(["name"]);
    expect(await failedFields({ ...valid(), name: "   " })).toEqual(["name"]);
  });

  test("rejects a name or description over the limit", async () => {
    expect(await failedFields({ ...valid(), name: "a".repeat(NAME_MAX_LENGTH + 1) })).toEqual(["name"]);
    expect(await failedFields({ ...valid(), description: "a".repeat(DESCRIPTION_MAX_LENGTH + 1) })).toEqual([
      "description",
    ]);
  });

  describe("website URL", () => {
    test("accepts http and https", async () => {
      expect(await failedFields({ ...valid(), websiteUrl: "http://localhost:3000" })).toEqual([]);
    });

    test("stores an empty value as no website", () => {
      expect(new ProjectModel({ ...valid(), websiteUrl: "   " }).websiteUrl).toBeUndefined();
    });

    test.each(["not a url", "ftp://example.com", "javascript:alert(1)"])("rejects %s", async (websiteUrl) => {
      expect(await failedFields({ ...valid(), websiteUrl })).toEqual(["websiteUrl"]);
    });
  });

  test("rejects an icon that is not in the list", async () => {
    expect(await failedFields({ ...valid(), icon: "rocket" })).toEqual(["icon"]);
  });

  describe("technologies", () => {
    test("trims each one and rejects an empty one", async () => {
      expect(new ProjectModel({ ...valid(), technologies: ["  React "] }).technologies[0]).toBe("React");
      expect(await failedFields({ ...valid(), technologies: ["React", " "] })).toEqual(["technologies.1"]);
    });

    test("rejects more than the limit", async () => {
      const technologies = Array.from({ length: MAX_TECHNOLOGIES + 1 }, (_, index) => `Tech ${index}`);

      expect(await failedFields({ ...valid(), technologies })).toEqual(["technologies"]);
    });
  });

  describe("environments", () => {
    test("gives each environment its own id", () => {
      const [first, second] = new ProjectModel(valid()).environments;

      expect(first._id).toBeDefined();
      expect(first._id).not.toEqual(second._id);
    });

    test("accepts up to the limit and rejects one more", async () => {
      const environments = (count: number) => Array.from({ length: count }, (_, index) => ({ name: `Env ${index}` }));

      expect(await failedFields({ ...valid(), environments: environments(MAX_ENVIRONMENTS) })).toEqual([]);
      expect(await failedFields({ ...valid(), environments: environments(MAX_ENVIRONMENTS + 1) })).toEqual([
        "environments",
      ]);
    });

    test("rejects an empty or too long name", async () => {
      expect(await failedFields({ ...valid(), environments: [{ name: " " }] })).toEqual(["environments.0.name"]);
      expect(await failedFields({ ...valid(), environments: [{ name: "a".repeat(51) }] })).toEqual([
        "environments.0.name",
      ]);
    });

    test("rejects duplicate names, ignoring case", async () => {
      const environments = [{ name: "Staging" }, { name: "staging" }];

      expect(await failedFields({ ...valid(), environments })).toEqual(["environments"]);
    });

    test.each(["Unknown", "not specified", "Unknown / not specified"])("rejects the reserved name %s", async (name) => {
      expect(await failedFields({ ...valid(), environments: [{ name }] })).toEqual(["environments.0.name"]);
    });
  });

  test("keeps createdAt and updatedAt as timestamps", () => {
    expect(ProjectModel.schema.path("createdAt")).toBeDefined();
    expect(ProjectModel.schema.path("updatedAt")).toBeDefined();
  });

  test("makes names unique ignoring case", () => {
    const nameIndex = ProjectModel.schema.indexes().find(([fields]) => "name" in fields);

    expect(nameIndex?.[1]).toMatchObject({ unique: true, collation: { strength: 2 } });
  });

  test("sends id instead of _id and __v in JSON", () => {
    const json = new ProjectModel(valid()).toJSON();

    expect(json).toMatchObject({ id: expect.any(String), name: "Shop API" });
    expect(json).not.toHaveProperty("_id");
    expect(json).not.toHaveProperty("__v");
    expect(json.environments[0]).toMatchObject({ id: expect.any(String), name: "Development" });
    expect(json.environments[0]).not.toHaveProperty("_id");
  });
});
