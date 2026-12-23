import { describe, expect, test } from "vitest";
import eventsRouter from "../../../../src/modules/events/events.routes";

interface Layer {
  route?: { path: string; methods: Record<string, boolean> };
}

// The API key already knows the project, so events have one endpoint for all projects.
describe("events routes", () => {
  const routes = (eventsRouter.stack as Layer[]).flatMap((layer) =>
    layer.route ? [{ path: layer.route.path, methods: Object.keys(layer.route.methods) }] : [],
  );

  test("has only POST /, with no path parameter such as :projectId", () => {
    expect(routes).toEqual([{ path: "/", methods: ["post"] }]);
  });

  test("has no nested router, which could hide a per-project path", () => {
    expect((eventsRouter.stack as Layer[]).every((layer) => layer.route)).toBe(true);
  });
});
