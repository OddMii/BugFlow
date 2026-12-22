import { beforeEach, describe, expect, test, vi } from "vitest";
import ApiKeyModel, { API_KEY_PREFIX_LENGTH } from "../../../../src/modules/apiKeys/apiKeys.model";
import { createApiKey, deleteApiKeysOfProject, generateApiKey, hashApiKey, revokeApiKey } from "../../../../src/modules/apiKeys/apiKeys.service";
import * as projects from "../../../../src/modules/projects";
import { NotFoundError } from "../../../../src/shared/http/httpErrors";

vi.mock("../../../../src/modules/projects");

describe("generateApiKey", () => {
  test("makes a long key that starts with bf_ and uses only URL-safe characters", () => {
    const { key } = generateApiKey();
    expect(key).toMatch(/^bf_[A-Za-z0-9_-]{43}$/);
  });

  test("gives a different key every time", () => {
    const keys = new Set(Array.from({ length: 1000 }, () => generateApiKey().key));
    expect(keys.size).toBe(1000);
  });

  test("keyPrefix is the start of the key and fits the model", () => {
    const { key, keyPrefix } = generateApiKey();
    expect(key.startsWith(keyPrefix)).toBe(true);
    expect(keyPrefix).toHaveLength(API_KEY_PREFIX_LENGTH);
  });

  test("keyHash matches the key and does not contain it", () => {
    const { key, keyHash } = generateApiKey();
    expect(keyHash).toBe(hashApiKey(key));
    expect(keyHash).toMatch(/^[a-f0-9]{64}$/);
    expect(keyHash).not.toContain(key);
  });
});

describe("hashApiKey", () => {
  test("is the same for the same key and different for another key", () => {
    expect(hashApiKey("bf_abc")).toBe(hashApiKey("bf_abc"));
    expect(hashApiKey("bf_abc")).not.toBe(hashApiKey("bf_abd"));
  });
});

describe("createApiKey", () => {
  const PROJECT_ID = "64b7f0c2a1b2c3d4e5f60718";

  beforeEach(() => {
    vi.resetAllMocks();
    // The save is replaced; the model still builds the document, so the real rules and JSON apply.
    vi.spyOn(ApiKeyModel, "create").mockImplementation((async (data: object) => new ApiKeyModel(data)) as never);
  });

  test("returns the full key once and stores only its hash and prefix", async () => {
    const { apiKey, key } = await createApiKey(PROJECT_ID, "Production server");
    expect(apiKey.keyHash).toBe(hashApiKey(key));
    expect(apiKey.keyPrefix).toBe(key.slice(0, 8));
    expect(JSON.stringify(apiKey.toJSON())).not.toContain(key);
    expect(apiKey.toJSON()).not.toHaveProperty("keyHash");
    expect(apiKey.toJSON()).toMatchObject({ name: "Production server", keyPrefix: key.slice(0, 8) });
  });

  test("does not save a key for an unknown project", async () => {
    vi.mocked(projects.assertProjectExists).mockRejectedValue(new NotFoundError("Project"));
    await expect(createApiKey(PROJECT_ID, "Production server")).rejects.toBeInstanceOf(NotFoundError);
    expect(ApiKeyModel.create).not.toHaveBeenCalled();
  });
});

describe("revokeApiKey", () => {
  const PROJECT_ID = "64b7f0c2a1b2c3d4e5f60718";
  const KEY_ID = "64b7f0c2a1b2c3d4e5f60999";
  const stored = (revokedAt?: Date) => ({
    _id: KEY_ID,
    projectId: PROJECT_ID,
    name: "CI",
    keyPrefix: "bf_abcde",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    ...(revokedAt ? { revokedAt } : {}),
  });
  const mockLean = (value: unknown) => ({ lean: () => Promise.resolve(value) }) as never;

  beforeEach(() => vi.restoreAllMocks());

  test("sets revokedAt only on an active key of that project", async () => {
    const update = vi
      .spyOn(ApiKeyModel, "findOneAndUpdate")
      .mockReturnValue(mockLean(stored(new Date("2026-02-01T00:00:00.000Z"))));

    const result = await revokeApiKey(PROJECT_ID, KEY_ID);

    expect(update.mock.calls[0]?.[0]).toEqual({ _id: KEY_ID, projectId: PROJECT_ID, revokedAt: null });
    expect(result.revokedAt).toBe("2026-02-01T00:00:00.000Z");
  });

  test("an already revoked key keeps its first revokedAt", async () => {
    vi.spyOn(ApiKeyModel, "findOneAndUpdate").mockReturnValue(mockLean(null));
    vi.spyOn(ApiKeyModel, "findOne").mockReturnValue(mockLean(stored(new Date("2026-01-05T00:00:00.000Z"))));

    const result = await revokeApiKey(PROJECT_ID, KEY_ID);

    expect(result.revokedAt).toBe("2026-01-05T00:00:00.000Z");
  });

  test("a key that is not in the project gives 404", async () => {
    vi.spyOn(ApiKeyModel, "findOneAndUpdate").mockReturnValue(mockLean(null));
    vi.spyOn(ApiKeyModel, "findOne").mockReturnValue(mockLean(null));

    await expect(revokeApiKey(PROJECT_ID, KEY_ID)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("never returns the hash", async () => {
    vi.spyOn(ApiKeyModel, "findOneAndUpdate").mockReturnValue(mockLean({ ...stored(new Date()), keyHash: "secret" }));
    expect(await revokeApiKey(PROJECT_ID, KEY_ID)).not.toHaveProperty("keyHash");
  });
});

describe("deleteApiKeysOfProject", () => {
  test("deletes the keys of that project, inside the given session", async () => {
    const deleteMany = vi.spyOn(ApiKeyModel, "deleteMany").mockResolvedValue({ deletedCount: 2 } as never);
    const session = {} as never;

    await deleteApiKeysOfProject("64b7f0c2a1b2c3d4e5f60718", session);

    expect(deleteMany).toHaveBeenCalledWith({ projectId: "64b7f0c2a1b2c3d4e5f60718" }, { session });
  });
});
