import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { createApiKey, hashApiKey } from "../../src/modules/apiKeys/apiKeys.service";
import { createProject } from "./helpers";
import { clearTestDb, connectTestDb, dropAndDisconnect } from "./testDb";

beforeAll(connectTestDb);
beforeEach(clearTestDb);
afterAll(dropAndDisconnect);

describe("api key secrecy", () => {
  test("the full key is not in MongoDB, only its hash and prefix", async () => {
    const project = await createProject();
    const { key } = await createApiKey(project.id, "Production server");

    // Read the raw documents of every collection, as MongoDB stores them.
    const collections = (await mongoose.connection.db?.collections()) ?? [];
    const stored = JSON.stringify(
      (await Promise.all(collections.map((collection) => collection.find().toArray()))).flat(),
    );
    expect(stored).not.toContain(key);

    const [raw] = (await mongoose.connection.db?.collection("apiKeys").find().toArray()) ?? [];
    expect(raw).toMatchObject({ keyHash: hashApiKey(key), keyPrefix: key.slice(0, 8) });
    expect(Object.keys(raw ?? {}).sort()).toEqual(
      ["__v", "_id", "createdAt", "keyHash", "keyPrefix", "name", "projectId"].sort(),
    );
  });

  test("the full key is not written to the logs", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    const project = await createProject();
    const { key } = await createApiKey(project.id, "Production server");
    // A failing save must not log the key either.
    await createApiKey(project.id, "x").catch((error: unknown) => console.error(error));

    const logged = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    expect(logged).not.toContain(key);
    spies.forEach((spy) => spy.mockRestore());
  });
});
