import mongoose from "mongoose";
import type { ClientSession } from "mongoose";

const isTransactionNumbersError = (error: unknown): boolean =>
  error instanceof Error &&
  "code" in error &&
  error.code === 20 &&
  error.message.includes("Transaction numbers are only allowed");

// Only replica sets and sharded clusters have transactions; others refuse the first operation, so nothing was written.
const isTransactionUnsupported = (error: unknown) =>
  isTransactionNumbersError(error) ||
  (error instanceof Error && "originalError" in error && isTransactionNumbersError(error.originalError));

const withoutTransactions = new WeakSet<object>();

export const runInTransaction = async <T>(work: (session?: ClientSession) => Promise<T>): Promise<T> => {
  const client = mongoose.connection.getClient();
  if (client && withoutTransactions.has(client)) return work(undefined);
  const session = await mongoose.startSession();
  try {
    let result: T | undefined;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    // withTransaction always runs the callback to the end before it resolves.
    return result as T;
  } catch (error) {
    if (!isTransactionUnsupported(error)) throw error;
    if (client) withoutTransactions.add(client);
    console.warn("MongoDB transactions are not supported here, running without one");
    return work(undefined);
  } finally {
    await session.endSession();
  }
};
