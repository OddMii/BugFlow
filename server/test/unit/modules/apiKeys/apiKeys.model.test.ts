import { Types } from "mongoose";
import { describe, expect, test } from "vitest";
import ApiKeyModel, { API_KEY_NAME_MAX_LENGTH } from "../../../../src/modules/apiKeys/apiKeys.model";
import { normalizeError } from "../../../../src/shared/http/normalizeError";

const valid = () => ({
  projectId: new Types.ObjectId(),
  name: "Production server",
  keyHash: "a".repeat(64),
  keyPrefix: "bf_a1b2c",
});

// Checks the schema rules without a database. Returns the names of the fields that failed.
const failedFields = async (data: object) => {
  const error = await new ApiKeyModel(data).validate().then(
    () => undefined,
    (thrown: unknown) => thrown,
  );
  return error === undefined ? [] : (normalizeError(error).details ?? []).map((detail) => detail.field);
};

describe("api key model", () => {
  test("accepts a complete key and leaves the dates empty", async () => {
    expect(await failedFields(valid())).toEqual([]);
    const key = new ApiKeyModel(valid());
    expect(key.lastUsedAt).toBeUndefined();
    expect(key.revokedAt).toBeUndefined();
  });

  test.each(["projectId", "name", "keyHash", "keyPrefix"])("requires %s", async (field) => {
    const data: Record<string, unknown> = valid();
    delete data[field];
    expect(await failedFields(data)).toContain(field);
  });

  test("rejects a name that is too long", async () => {
    expect(await failedFields({ ...valid(), name: "x".repeat(API_KEY_NAME_MAX_LENGTH + 1) })).toContain("name");
  });

  test("is stored in the apiKeys collection", () => {
    expect(ApiKeyModel.collection.name).toBe("apiKeys");
  });

  test("shows an id and never the hash in JSON", () => {
    const json = new ApiKeyModel(valid()).toJSON();
    expect(json).toHaveProperty("id");
    expect(json).not.toHaveProperty("keyHash");
    expect(json).not.toHaveProperty("_id");
  });
});
