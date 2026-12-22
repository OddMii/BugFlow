import mongoose from "mongoose";
import { connectDb, disconnectDb } from "../../src/shared/database/db";

// A separate database, never the one in MONGODB_URI. The name must end in "_test" because every collection is wiped.
const TEST_URI = process.env.MONGODB_URI_TEST ?? "mongodb://127.0.0.1:27017/bugflow_test";

export const connectTestDb = async () => {
  const dbName = new URL(TEST_URI).pathname.replace(/^\//, "");
  if (!dbName.endsWith("_test")) {
    throw new Error(`Refusing to run: the test database name "${dbName}" must end with "_test".`);
  }
  await connectDb(TEST_URI);
  // Build the unique indexes before the first test relies on them.
  await mongoose.syncIndexes();
};

export const clearTestDb = async () => {
  const collections = await mongoose.connection.db?.collections();
  await Promise.all((collections ?? []).map((collection) => collection.deleteMany({})));
};

export const dropAndDisconnect = async () => {
  await mongoose.connection.dropDatabase();
  await disconnectDb();
};
