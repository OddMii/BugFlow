import mongoose from "mongoose";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { runInTransaction } from "../../../../src/shared/database/transaction";

// There is no test database, so the session is a stand-in. withTransaction just runs the callback once.
const endSession = vi.fn();
const withTransaction = vi.fn();
const session = { withTransaction, endSession };

beforeEach(() => {
  vi.resetAllMocks();
  withTransaction.mockImplementation(async (callback: () => Promise<unknown>) => callback());
  endSession.mockResolvedValue(undefined);
  vi.spyOn(mongoose, "startSession").mockResolvedValue(session as never);
});
afterEach(() => vi.restoreAllMocks());

const unsupportedError = () =>
  Object.assign(new Error("Transaction numbers are only allowed on a replica set member or mongos"), { code: 20 });

test("runs the work inside the transaction, gives it the session and returns its result", async () => {
  const work = vi.fn().mockResolvedValue("done");

  await expect(runInTransaction(work)).resolves.toBe("done");

  expect(work).toHaveBeenCalledWith(session);
  expect(endSession).toHaveBeenCalledOnce();
});

test("passes on an error from the work, so the transaction is rolled back", async () => {
  const work = vi.fn().mockRejectedValue(new Error("boom"));

  await expect(runInTransaction(work)).rejects.toThrow("boom");

  expect(work).toHaveBeenCalledOnce();
  expect(endSession).toHaveBeenCalledOnce();
});

test("runs the work without a session when the server has no transactions", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  withTransaction.mockRejectedValue(unsupportedError());
  const work = vi.fn().mockResolvedValue("done");

  await expect(runInTransaction(work)).resolves.toBe("done");

  expect(work).toHaveBeenCalledWith(undefined);
  expect(endSession).toHaveBeenCalledOnce();
});

// What the driver really throws on a standalone server: the code 20 error is wrapped, and only originalError keeps its message.
test("runs the work without a session when the driver wraps the error as unsupported retryable writes", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const wrapped = Object.assign(
    new Error("This MongoDB deployment does not support retryable writes. Please add retryWrites=false to your connection string."),
    { code: 20, originalError: unsupportedError() },
  );
  withTransaction.mockRejectedValue(wrapped);
  const work = vi.fn().mockResolvedValue("done");

  await expect(runInTransaction(work)).resolves.toBe("done");

  expect(work).toHaveBeenCalledWith(undefined);
});

test("does not hide other database errors behind the fallback", async () => {
  const work = vi.fn();
  withTransaction.mockRejectedValue(Object.assign(new Error("not allowed"), { code: 13 }));

  await expect(runInTransaction(work)).rejects.toThrow("not allowed");

  expect(work).not.toHaveBeenCalled();
});

test("asks a server without transactions only once", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.spyOn(mongoose.connection, "getClient").mockReturnValue({} as never);
  withTransaction.mockRejectedValue(unsupportedError());
  const work = vi.fn().mockResolvedValue("done");

  await runInTransaction(work);
  await expect(runInTransaction(work)).resolves.toBe("done");

  expect(withTransaction).toHaveBeenCalledOnce();
  expect(work).toHaveBeenCalledTimes(2);
  expect(warn).toHaveBeenCalledOnce();
});
