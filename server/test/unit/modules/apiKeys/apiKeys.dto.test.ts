import { describe, expect, test } from "vitest";
import { API_KEY_PUBLIC_PROJECTION, toApiKeyResponse } from "../../../../src/modules/apiKeys/apiKeys.dto";

const stored = {
  _id: { toString: () => "64b7f0c2a1b2c3d4e5f60999" },
  projectId: { toString: () => "64b7f0c2a1b2c3d4e5f60718" },
  name: "CI",
  keyPrefix: "bf_abcde",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

describe("toApiKeyResponse", () => {
  test("copies only the public fields, even when the stored object has more", () => {
    const result = toApiKeyResponse({ ...stored, keyHash: "secret-hash", __v: 0 } as never);
    expect(result).toEqual({
      id: "64b7f0c2a1b2c3d4e5f60999",
      projectId: "64b7f0c2a1b2c3d4e5f60718",
      name: "CI",
      keyPrefix: "bf_abcde",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    expect(JSON.stringify(result)).not.toContain("secret-hash");
  });

  test("includes the optional dates only when set", () => {
    const date = new Date("2026-02-02T00:00:00.000Z");
    expect(toApiKeyResponse({ ...stored, lastUsedAt: date, revokedAt: date })).toMatchObject({
      lastUsedAt: "2026-02-02T00:00:00.000Z",
      revokedAt: "2026-02-02T00:00:00.000Z",
    });
    expect(toApiKeyResponse({ ...stored, lastUsedAt: null })).not.toHaveProperty("lastUsedAt");
  });

  test("the projection never asks for keyHash", () => {
    expect(API_KEY_PUBLIC_PROJECTION).not.toHaveProperty("keyHash");
  });
});
