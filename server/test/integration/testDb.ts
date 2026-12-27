import mongoose from "mongoose";
import { connectDb, disconnectDb } from "../../src/shared/database/db";

// A separate database, never the one in MONGODB_URI. The name must end in "_test" because every collection is wiped.
const TEST_URI = process.env.MONGODB_URI_TEST ?? "mongodb://127.0.0.1:27017/bugflow_test";

export const getDbName = (uri: string) => new URL(uri).pathname.replace(/^\//, "");

// Last line of defense: throws unless this is a test run and the database name ends with "_test".
export const assertTestDatabase = (dbName: string | undefined = mongoose.connection.db?.databaseName) => {
  if (process.env.NODE_ENV !== "test") {
    throw new Error('Refusing to wipe data: NODE_ENV is not "test".');
  }
  if (!dbName || !dbName.endsWith("_test")) {
    throw new Error(`Refusing to wipe data: "${dbName ?? "no database"}" is not a test database (name must end with "_test").`);
  }
};

export const connectTestDb = async () => {
  assertTestDatabase(getDbName(TEST_URI));
  await connectDb(TEST_URI);
  assertTestDatabase();
  // Build the unique indexes before the first test relies on them.
  await mongoose.syncIndexes();
};

export const clearTestDb = async () => {
  assertTestDatabase();
  const collections = await mongoose.connection.db?.collections();
  await Promise.all((collections ?? []).map((collection) => collection.deleteMany({})));
};

export const dropAndDisconnect = async () => {
  assertTestDatabase();
  await mongoose.connection.dropDatabase();
  await disconnectDb();
};

// True on a replica set or a sharded cluster; a plain local MongoDB has no transactions.
export const hasTransactions = async () => {
  const hello = await mongoose.connection.db?.admin().command({ hello: 1 });
  return Boolean(hello?.setName) || hello?.msg === "isdbgrid";
};
