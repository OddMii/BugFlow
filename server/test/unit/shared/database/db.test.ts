import { EventEmitter } from "node:events";
import type { Connection } from "mongoose";
import { expect, test, vi } from "vitest";
import { connectDb, logConnectionEvents } from "../../../../src/shared/database/db";

test("tells the developer to set MONGODB_URI when it is missing", async () => {
  await expect(connectDb(undefined)).rejects.toThrow("MONGODB_URI is not set");
});

test("rejects when the database cannot be reached", async () => {
  // Port 1 is never a MongoDB server; the short timeout keeps the test fast.
  await expect(connectDb("mongodb://127.0.0.1:1/bugflow", 500)).rejects.toThrow();
});

test("logs a lost and a restored connection", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
  const events = new EventEmitter();

  logConnectionEvents(events as unknown as Pick<Connection, "on">);
  events.emit("disconnected");
  events.emit("reconnected");

  expect(warn).toHaveBeenCalledWith(expect.stringContaining("disconnected"));
  expect(log).toHaveBeenCalledWith(expect.stringContaining("reconnected"));
  vi.restoreAllMocks();
});

test("logs a connection error without throwing", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const events = new EventEmitter();

  logConnectionEvents(events as unknown as Pick<Connection, "on">);
  events.emit("error", new Error("boom"));

  expect(error).toHaveBeenCalledWith("MongoDB error:", "boom");
  vi.restoreAllMocks();
});
