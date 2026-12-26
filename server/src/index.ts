import app from "./app";
import { env } from "./config/env";
import { dropReplacedEventIndex } from "./modules/events";
import { connectDb, disconnectDb, ensureIndexes, logConnectionEvents } from "./shared/database/db";
import { createShutdown } from "./shared/http/shutdown";

const start = async () => {
  const connection = await connectDb(env.MONGODB_URI);
  logConnectionEvents(connection);
  // Name and host only: the connection string holds the password.
  console.log(`MongoDB connected: ${connection.name} on ${connection.host}`);
  await ensureIndexes();
  await dropReplacedEventIndex();
  console.log("MongoDB indexes are ready");

  const server = app.listen(env.PORT, () => console.log(`Server on http://localhost:${env.PORT}`));

  const shutdown = createShutdown({
    server,
    disconnect: disconnectDb,
    exit: (code) => process.exit(code),
  });
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
};

start().catch((error: unknown) => {
  console.error("Server failed to start:", error instanceof Error ? error.message : error);
  process.exit(1);
});
