import type { Request, Response } from "express";
import { afterEach, describe, expect, test, vi } from "vitest";
import { requireApiKey } from "../../../../src/modules/apiKeys/apiKeys.middleware";
import ApiKeyModel from "../../../../src/modules/apiKeys/apiKeys.model";
import { hashApiKey } from "../../../../src/modules/apiKeys/apiKeys.service";
import { InvalidApiKeyError } from "../../../../src/shared/http/httpErrors";

const KEY = "bf_testkey";
const stored = { _id: "64b7f0c2a1b2c3d4e5f60999", projectId: "64b7f0c2a1b2c3d4e5f60718", name: "CI" };

const makeReq = (headers: Record<string, string>) =>
  ({ header: (name: string) => headers[name.toLowerCase()] }) as unknown as Request;
const makeRes = () => ({ locals: {} as Record<string, unknown> }) as unknown as Response;
const mockFind = (value: unknown) =>
  vi.spyOn(ApiKeyModel, "findOne").mockReturnValue({ lean: () => Promise.resolve(value) } as never);

afterEach(() => vi.restoreAllMocks());

const rejection = async (run: () => unknown): Promise<Error> => {
  try {
    await run();
  } catch (e) {
    return e as Error;
  }
  throw new Error("Expected a rejection");
};

describe("requireApiKey", () => {
  test("lets an active key through (Bearer) and marks it as used", async () => {
    const find = mockFind(stored);
    const update = vi.spyOn(ApiKeyModel, "updateOne").mockResolvedValue({} as never);
    const req = makeReq({ authorization: `Bearer ${KEY}` });
    const next = vi.fn();

    await requireApiKey(req, makeRes(), next);

    expect(find.mock.calls[0]?.[0]).toEqual({ keyHash: hashApiKey(KEY) });
    expect(update.mock.calls[0]?.[0]).toMatchObject({ _id: stored._id, revokedAt: null });
    expect(req.integration).toEqual({ id: stored._id, projectId: stored.projectId, name: "CI" });
    expect(next).toHaveBeenCalledOnce();
  });

  test("accepts the X-API-Key header", async () => {
    const find = mockFind(stored);
    vi.spyOn(ApiKeyModel, "updateOne").mockResolvedValue({} as never);

    await requireApiKey(makeReq({ "x-api-key": KEY }), makeRes(), vi.fn());

    expect(find.mock.calls[0]?.[0]).toEqual({ keyHash: hashApiKey(KEY) });
  });

  test("a revoked key is rejected with 401 and is not marked as used", async () => {
    mockFind({ ...stored, revokedAt: new Date() });
    const update = vi.spyOn(ApiKeyModel, "updateOne");
    const next = vi.fn();

    await expect(requireApiKey(makeReq({ authorization: `Bearer ${KEY}` }), makeRes(), next)).rejects.toMatchObject({
      status: 401,
    });
    expect(update).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  test("an unknown key gives the same 401 message as a revoked one", async () => {
    mockFind(null);
    const error = await rejection(() => requireApiKey(makeReq({ authorization: `Bearer ${KEY}` }), makeRes(), vi.fn()));
    mockFind({ ...stored, revokedAt: new Date() });
    const revoked = await rejection(() => requireApiKey(makeReq({ authorization: `Bearer ${KEY}` }), makeRes(), vi.fn()));

    expect(error).toBeInstanceOf(InvalidApiKeyError);
    expect(error.message).toBe(revoked.message);
    expect(error).toMatchObject({ status: 401, code: "INVALID_API_KEY", message: "Invalid or missing API key" });
  });

  test("no key gives 401 without reading the database", async () => {
    const find = vi.spyOn(ApiKeyModel, "findOne");
    await expect(requireApiKey(makeReq({}), makeRes(), vi.fn())).rejects.toMatchObject({ status: 401 });
    expect(find).not.toHaveBeenCalled();
  });
});
