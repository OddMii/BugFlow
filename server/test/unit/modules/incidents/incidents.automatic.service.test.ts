import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { upsertAutomaticIncident } from "../../../../src/modules/incidents/incidents.automatic.service";
import IncidentModel from "../../../../src/modules/incidents/incidents.model";
import * as projects from "../../../../src/modules/projects";

vi.mock("../../../../src/modules/projects");

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(projects.reserveIncidentNumber).mockResolvedValue(7);
});
afterEach(() => vi.restoreAllMocks());

const ID = "64b7f0c2a1b2c3d4e5f60801";
const PROJECT_ID = "64b7f0c2a1b2c3d4e5f60718";
const ENV_ID = "64b7f0c2a1b2c3d4e5f60719";

describe("upsertAutomaticIncident", () => {
  const event = {
    id: "64b7f0c2a1b2c3d4e5f60aaa", projectId: PROJECT_ID, environmentId: ENV_ID, fingerprint: "a".repeat(64),
    message: "User 1 not found", normalizedMessage: "User :id not found", receivedAt: new Date(),
  };

  const filter = { projectId: PROJECT_ID, fingerprint: event.fingerprint, source: "automatic" };
  const occurrence = {
    $inc: { occurrenceCount: 1 },
    $min: { firstSeenAt: event.receivedAt },
    $max: { lastSeenAt: event.receivedAt },
  };
  const cameBack = { status: "resolved", resolvedAt: { $lt: event.receivedAt } };
  const latestUpdate = [
    { ...filter, lastSeenAt: { $lte: event.receivedAt }, $nor: [cameBack] },
    { ...occurrence, $set: { latestEventId: event.id } },
    { session: undefined },
  ];
  const lateUpdate = [{ ...filter, lastSeenAt: { $gt: event.receivedAt }, $nor: [cameBack] }, occurrence, { session: undefined }];
  const duplicateKey = Object.assign(new Error("E11000 duplicate key"), { code: 11000 });
  const matched = (matchedCount: number) => ({ matchedCount, upsertedCount: 0 }) as never;
  const upserted = { matchedCount: 0, upsertedCount: 1 } as never;
  // The id is read after the event was counted.
  const mockFound = (incident: object | null) =>
    vi.spyOn(IncidentModel, "findOne").mockReturnValue({ lean: () => Promise.resolve(incident) } as never);
  beforeEach(() => {
    mockFound({ _id: ID });
  });
  // Nothing matches while the incident does not exist: two checks with four updates each.
  const mockNoIncidentYet = () => {
    const updateOne = vi.spyOn(IncidentModel, "updateOne");
    for (let i = 0; i < 8; i++) updateOne.mockResolvedValueOnce(matched(0));
    return updateOne;
  };

  test("updates the incident of a known error and uses no BUG number", async () => {
    const updateOne = vi.spyOn(IncidentModel, "updateOne").mockResolvedValue(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne.mock.calls).toEqual([latestUpdate]);
    expect(projects.reserveIncidentNumber).not.toHaveBeenCalled();
  });

  test("gives the id of the incident, also when it was just opened", async () => {
    vi.spyOn(IncidentModel, "updateOne").mockResolvedValueOnce(matched(1));
    expect(await upsertAutomaticIncident(event)).toBe(ID);

    mockNoIncidentYet().mockResolvedValueOnce(upserted);
    expect(await upsertAutomaticIncident(event)).toBe(ID);
    expect(IncidentModel.findOne).toHaveBeenLastCalledWith(filter, { _id: 1 }, { session: undefined });
  });

  test("gives null when the incident was deleted right after the event was counted", async () => {
    vi.spyOn(IncidentModel, "updateOne").mockResolvedValue(matched(1));
    mockFound(null);

    expect(await upsertAutomaticIncident(event)).toBeNull();
  });

  test("counts an event that is not the latest without changing latestEventId", async () => {
    const updateOne = vi.spyOn(IncidentModel, "updateOne")
      .mockResolvedValueOnce(matched(0)).mockResolvedValueOnce(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne.mock.calls).toEqual([latestUpdate, lateUpdate]);
    expect(projects.reserveIncidentNumber).not.toHaveBeenCalled();
  });

  test("reopens a resolved incident and counts the event in one update", async () => {
    const updateOne = vi.spyOn(IncidentModel, "updateOne")
      .mockResolvedValueOnce(matched(0)).mockResolvedValueOnce(matched(0)).mockResolvedValueOnce(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne).toHaveBeenCalledTimes(3);
    expect(updateOne).toHaveBeenLastCalledWith(
      { ...filter, lastSeenAt: { $lte: event.receivedAt }, ...cameBack },
      {
        ...occurrence,
        $set: { status: "open", latestEventId: event.id },
        $unset: { resolvedAt: "", resolutionNote: "" },
        $push: {
          statusHistory: {
            previousStatus: "resolved", newStatus: "open", changedAt: expect.any(Date), triggeredBy: "system",
            note: "A new matching error was received.",
          },
        },
      },
      { session: undefined },
    );
    expect(projects.reserveIncidentNumber).not.toHaveBeenCalled();
  });

  test("upserts an incident with the next BUG number for a new error", async () => {
    const updateOne = mockNoIncidentYet().mockResolvedValueOnce(upserted);

    await upsertAutomaticIncident(event);

    expect(updateOne).toHaveBeenLastCalledWith(
      filter,
      {
        $setOnInsert: expect.objectContaining({
          number: 7, source: "automatic", title: "User :id not found", occurrenceCount: 1,
          firstSeenAt: event.receivedAt, lastSeenAt: event.receivedAt, latestEventId: event.id,
        }),
      },
      { upsert: true, runValidators: true, session: undefined },
    );
  });

  test("counts the event on the other incident when the unique index refuses a second one", async () => {
    const updateOne = mockNoIncidentYet().mockRejectedValueOnce(duplicateKey).mockResolvedValueOnce(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne).toHaveBeenLastCalledWith(...latestUpdate);
  });

  test("counts the event when the upsert finds an incident another server just opened", async () => {
    const updateOne = mockNoIncidentYet().mockResolvedValueOnce(matched(1)).mockResolvedValueOnce(matched(1));

    await upsertAutomaticIncident(event);

    expect(updateOne).toHaveBeenCalledTimes(10);
    expect(updateOne).toHaveBeenLastCalledWith(...latestUpdate);
  });

  test.each([
    ["another error", new Error("database down")],
    ["a duplicate key without a matching incident", duplicateKey],
  ])("passes on %s", async (_name, error) => {
    mockNoIncidentYet().mockRejectedValueOnce(error).mockResolvedValue(matched(0));

    await expect(upsertAutomaticIncident(event)).rejects.toBe(error);
  });

  // Acts like MongoDB: an update matches only after an upsert saved the incident.
  const mockCollection = () => {
    let saved = false;
    return vi.spyOn(IncidentModel, "updateOne").mockImplementation((async (_filter: unknown, _update: unknown, options?: { upsert?: boolean }) => {
      const matchedCount = saved ? 1 : 0;
      const upsertedCount = options?.upsert && !saved ? 1 : 0;
      if (options?.upsert) saved = true;
      return { matchedCount, upsertedCount };
    }) as never);
  };

  test("events of the same new error at the same moment reserve one BUG number", async () => {
    mockCollection();

    await Promise.all(Array.from({ length: 10 }, () => upsertAutomaticIncident(event)));

    expect(projects.reserveIncidentNumber).toHaveBeenCalledOnce();
  });

  test("a waiting event opens the incident itself when the first one fails", async () => {
    const updateOne = mockCollection();
    vi.mocked(projects.reserveIncidentNumber).mockRejectedValueOnce(new Error("database down"));

    const results = await Promise.allSettled([upsertAutomaticIncident(event), upsertAutomaticIncident(event)]);

    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(updateOne.mock.calls.filter(([, , options]) => options?.upsert)).toHaveLength(1);
  });

  describe("inside a transaction", () => {
    const session = "session" as never;

    test("gives the session to every database call", async () => {
      const updateOne = vi.spyOn(IncidentModel, "updateOne").mockResolvedValue(matched(0));
      for (let i = 0; i < 4; i++) updateOne.mockResolvedValueOnce(matched(0));
      updateOne.mockResolvedValueOnce(upserted);

      expect(await upsertAutomaticIncident(event, session)).toBe(ID);

      expect(updateOne).toHaveBeenCalledTimes(5);
      for (const [, , options] of updateOne.mock.calls) expect(options).toHaveProperty("session", session);
      expect(projects.reserveIncidentNumber).toHaveBeenCalledWith(PROJECT_ID, session);
      expect(IncidentModel.findOne).toHaveBeenCalledWith(filter, { _id: 1 }, { session });
    });

    test("passes on a duplicate key, because the transaction has already ended", async () => {
      const updateOne = vi.spyOn(IncidentModel, "updateOne");
      for (let i = 0; i < 4; i++) updateOne.mockResolvedValueOnce(matched(0));
      updateOne.mockRejectedValueOnce(duplicateKey);

      await expect(upsertAutomaticIncident(event, session)).rejects.toBe(duplicateKey);
      expect(updateOne).toHaveBeenCalledTimes(5);
    });
  });
});
