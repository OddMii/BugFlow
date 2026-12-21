import type { Server } from "node:http";

interface ShutdownDeps {
  server: Pick<Server, "close" | "closeIdleConnections">;
  disconnect: () => Promise<void>;
  exit: (code: number) => void;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;

// Stops accepting requests, then closes the database connection, then exits.
export const createShutdown = ({ server, disconnect, exit, timeoutMs = DEFAULT_TIMEOUT_MS }: ShutdownDeps) => {
  let started = false;

  return async (signal: string) => {
    // A second Ctrl+C must not start a second shutdown.
    if (started) return;
    started = true;
    console.log(`${signal} received, shutting down`);

    // A request that never finishes must not keep the process alive for ever.
    const timer = setTimeout(() => {
      console.error("Shutdown took too long, forcing exit");
      exit(1);
    }, timeoutMs);
    timer.unref();

    try {
      const closed = new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      server.closeIdleConnections();
      await closed;
      await disconnect();
      clearTimeout(timer);
      exit(0);
    } catch (error) {
      console.error("Shutdown failed:", error instanceof Error ? error.message : error);
      exit(1);
    }
  };
};
