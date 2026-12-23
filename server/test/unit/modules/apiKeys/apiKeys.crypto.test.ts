import { createHash, randomBytes } from "node:crypto";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { API_KEY_TOKEN, generateApiKey, hashApiKey } from "../../../../src/modules/apiKeys/apiKeys.service";

// Wrap the real functions in spies: we check how our code calls Node's crypto, not the crypto itself.
vi.mock("node:crypto", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:crypto")>();
  return { ...actual, randomBytes: vi.fn(actual.randomBytes), createHash: vi.fn(actual.createHash) };
});
vi.mock("../../../../src/modules/projects");

beforeEach(() => vi.clearAllMocks());

describe("generateApiKey uses node:crypto as required", () => {
  test("asks for 32 random bytes (256 bits) from randomBytes", () => {
    generateApiKey();
    expect(randomBytes).toHaveBeenCalledTimes(1);
    expect(randomBytes).toHaveBeenCalledWith(32);
  });

  test("builds the key from the prefix and the random bytes in base64url", () => {
    const fixed = Buffer.alloc(32, 0xfb); // base64url of these bytes has "-" and "_" cases, never "+" or "/"
    vi.mocked(randomBytes).mockImplementationOnce((() => fixed) as never);

    const { key } = generateApiKey();

    expect(key).toBe(`${API_KEY_TOKEN}${fixed.toString("base64url")}`);
    expect(key).not.toMatch(/[+/=]/);
  });

  test("hashes the full key, not only the random part", () => {
    const update = vi.fn().mockReturnValue({ digest: vi.fn().mockReturnValue("digest-result") });
    vi.mocked(createHash).mockReturnValueOnce({ update } as never);

    const { key, keyHash } = generateApiKey();

    expect(update).toHaveBeenCalledWith(key);
    expect(keyHash).toBe("digest-result");
  });

  test("two calls ask randomBytes twice, so keys are not reused", () => {
    const first = generateApiKey();
    const second = generateApiKey();
    expect(randomBytes).toHaveBeenCalledTimes(2);
    expect(first.key).not.toBe(second.key);
  });
});

describe("hashApiKey uses node:crypto as required", () => {
  test("uses SHA-256 and gives a hex digest of 64 characters", () => {
    expect(hashApiKey("bf_example")).toMatch(/^[a-f0-9]{64}$/);
    expect(createHash).toHaveBeenCalledTimes(1);
    expect(createHash).toHaveBeenCalledWith("sha256");
  });

  test("feeds the given key to the hash", () => {
    const update = vi.fn().mockReturnValue({ digest: vi.fn().mockReturnValue("digest-result") });
    vi.mocked(createHash).mockReturnValueOnce({ update } as never);

    expect(hashApiKey("bf_example")).toBe("digest-result");
    expect(update).toHaveBeenCalledWith("bf_example");
  });

  test("asks for the hex format", () => {
    const digest = vi.fn().mockReturnValue("aa");
    vi.mocked(createHash).mockReturnValueOnce({ update: () => ({ digest }) } as never);

    hashApiKey("bf_example");

    expect(digest).toHaveBeenCalledWith("hex");
  });
});
