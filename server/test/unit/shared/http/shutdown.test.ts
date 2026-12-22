import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createShutdown } from "../../../../src/shared/http/shutdown";

const buildDeps = (closeError?: Error) => {
  const calls: string[] = [];
  return {
    calls,
    server: {
      close: vi.fn((callback?: (error?: Error) => void) => {
        calls.push("close server");
        callback?.(closeError);
        return undefined as never;
      }),
      closeIdleConnections: vi.fn(),
    },
    disconnect: vi.fn(async () => {
      calls.push("disconnect database");
    }),
    exit: vi.fn((code: number) => {
      calls.push(`exit ${code}`);
    }),
  };
};

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test("stops the server, then closes the database, then exits with 0", async () => {
  const deps = buildDeps();

  await createShutdown(deps)("SIGINT");

  expect(deps.calls).toEqual(["close server", "disconnect database", "exit 0"]);
});

test("ignores a second signal while shutting down", async () => {
  const deps = buildDeps();
  const shutdown = createShutdown(deps);

  await shutdown("SIGINT");
  await shutdown("SIGINT");

  expect(deps.exit).toHaveBeenCalledTimes(1);
});

test("exits with 1 when closing fails", async () => {
  const deps = buildDeps(new Error("not running"));

  await createShutdown(deps)("SIGTERM");

  expect(deps.disconnect).not.toHaveBeenCalled();
  expect(deps.exit).toHaveBeenCalledWith(1);
});

test("forces exit with 1 when a request keeps the server open", async () => {
  vi.useFakeTimers();
  const deps = buildDeps();
  deps.server.close.mockImplementation(() => undefined as never); // never calls back

  void createShutdown({ ...deps, timeoutMs: 1000 })("SIGTERM");
  await vi.advanceTimersByTimeAsync(1000);

  expect(deps.exit).toHaveBeenCalledWith(1);
});
