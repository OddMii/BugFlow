import { describe, expect, test } from "vitest";
import { getAutomaticSeverity, toAutomaticIncident } from "../../../../src/modules/incidents/incidents.automatic";
import IncidentModel from "../../../../src/modules/incidents/incidents.model";

const receivedAt = new Date("2026-12-26T10:00:00.000Z");
const event = {
  id: "64b7f0c2a1b2c3d4e5f60aaa",
  projectId: "64b7f0c2a1b2c3d4e5f60718",
  environmentId: "64b7f0c2a1b2c3d4e5f60719",
  fingerprint: "a".repeat(64),
  message: "User 123  not found",
  normalizedMessage: "User :id not found",
  statusCode: 404,
  receivedAt,
};

describe("getAutomaticSeverity", () => {
  test.each([500, 503, 504, 599])("%i is High", (code) => expect(getAutomaticSeverity(code)).toBe("High"));

  test.each([200, 302, 400, 401, 404, 499, 600, undefined])("%s is Medium", (code) =>
    expect(getAutomaticSeverity(code)).toBe("Medium"),
  );
});

describe("toAutomaticIncident", () => {
  test("takes every field from the event", () => {
    expect(toAutomaticIncident(event)).toEqual({
      projectId: event.projectId,
      title: "User :id not found",
      description: "User 123  not found",
      category: "Backend",
      severity: "Medium",
      status: "open",
      source: "automatic",
      environmentId: event.environmentId,
      fingerprint: event.fingerprint,
      occurrenceCount: 1,
      firstSeenAt: receivedAt,
      lastSeenAt: receivedAt,
      latestEventId: event.id,
      statusHistory: [],
    });
  });

  test("keeps an unknown environment as null", () => {
    expect(toAutomaticIncident({ ...event, environmentId: null }).environmentId).toBeNull();
  });

  test("cuts long texts to the limits, and leaves texts at the limit alone", () => {
    const long = toAutomaticIncident({ ...event, message: "d".repeat(2001), normalizedMessage: "t".repeat(121) });
    expect(long.title).toBe(`${"t".repeat(119)}…`);
    expect(long.description).toBe(`${"d".repeat(1999)}…`);

    const exact = toAutomaticIncident({ ...event, message: "d".repeat(2000), normalizedMessage: "t".repeat(120) });
    expect(exact.title).toBe("t".repeat(120));
    expect(exact.description).toBe("d".repeat(2000));
  });

  test("does not leave half an emoji at the cut", () => {
    const { title } = toAutomaticIncident({ ...event, normalizedMessage: `${"t".repeat(118)}😀 more` });

    expect(title).toBe(`${"t".repeat(118)}…`);
  });

  test.each(["x", "d".repeat(3000)])("always passes the incident model's rules", (message) => {
    const incident = new IncidentModel({ ...toAutomaticIncident({ ...event, message, normalizedMessage: message }), number: 1 });

    expect(incident.validateSync()).toBeUndefined();
  });
});
