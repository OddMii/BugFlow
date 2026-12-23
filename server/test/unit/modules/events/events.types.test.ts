import { expect, expectTypeOf, test } from "vitest";
import { EVENT_TYPES } from "../../../../src/modules/events";
import type { Event, EventInput } from "../../../../src/modules/events";

test("an event needs only type and message", () => {
  const minimal: EventInput = { type: "error", message: "Connection failed" };
  expect(minimal.message).toBe("Connection failed");
});

test("the stored event always has timestamp and receivedAt", () => {
  expectTypeOf<Event["timestamp"]>().toEqualTypeOf<string>();
  expectTypeOf<Event["receivedAt"]>().toEqualTypeOf<string>();
});

test("environmentId can be null", () => {
  expectTypeOf<Event["environmentId"]>().toEqualTypeOf<string | null>();
});

test("error is the only event type", () => {
  expect(EVENT_TYPES).toEqual(["error"]);
});
