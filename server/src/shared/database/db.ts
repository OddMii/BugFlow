import mongoose from "mongoose";
import type { Connection } from "mongoose";

const DEFAULT_TIMEOUT_MS = 5000;

export const connectDb = async (uri: string | undefined, timeoutMs = DEFAULT_TIMEOUT_MS) => {
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to server/.env (see .env.example).");
  }
  // Without a timeout, an unreachable database would leave the server hanging for 30 seconds.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: timeoutMs, autoIndex: false });
  return mongoose.connection;
};

export const ensureIndexes = async () => {
  for (const model of Object.values(mongoose.models)) {
    try {
      await model.createIndexes();
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Could not create the indexes of ${model.modelName}: ${reason}`, { cause: error });
    }
  }
};

export const disconnectDb = () => mongoose.disconnect();

// Mongoose reconnects by itself, so these lines are the only sign that it happened.
export const logConnectionEvents = (connection: Pick<Connection, "on">) => {
  connection.on("disconnected", () => console.warn("MongoDB disconnected, waiting to reconnect"));
  connection.on("reconnected", () => console.log("MongoDB reconnected"));
  connection.on("error", (error: unknown) =>
    console.error("MongoDB error:", error instanceof Error ? error.message : error),
  );
};
