import { describe, expect, test } from "vitest";
import { INCIDENT_CATEGORIES, INCIDENT_SEVERITIES } from "../../../../src/modules/incidents/incidents.model";
import { createApiKeyBody, revokeProjectApiKeyParams } from "../../../../src/modules/apiKeys/apiKeys.schemas";
import { listEventsQuery, projectEventsParams } from "../../../../src/modules/events/events.schemas";
import {
  changeStatusBody,
  createIncidentBody,
  listIncidentsQuery,
  updateIncidentBody,
} from "../../../../src/modules/incidents/incidents.schemas";
import {
  createProjectBody,
  environmentBody,
  listProjectsQuery,
  updateProjectBody,
} from "../../../../src/modules/projects/projects.schemas";

const ID = "64b7f0c2a1b2c3d4e5f60718";
const ok = (schema: { safeParse: (v: unknown) => { success: boolean } }, value: unknown) => schema.safeParse(value).success;
const text = (length: number) => "a".repeat(length);

describe("project rules", () => {
  const valid = { name: "My app", description: "An app" };

  test("accepts the required fields only and the length limits", () => {
    expect(ok(createProjectBody, valid)).toBe(true);
    expect(ok(createProjectBody, { name: text(2), description: text(2) })).toBe(true);
    expect(ok(createProjectBody, { name: text(50), description: text(200) })).toBe(true);
  });

  test.each([
    ["name too short", { name: "a" }],
    ["name too long", { name: text(51) }],
    ["name of only spaces", { name: "   " }],
    ["description too short", { description: "a" }],
    ["description too long", { description: text(201) }],
    ["31 technologies", { technologies: Array.from({ length: 31 }, () => "x") }],
    ["an empty technology", { technologies: [""] }],
    ["a technology over 50 characters", { technologies: [text(51)] }],
    ["a website that is not http or https", { websiteUrl: "ftp://example.com" }],
    ["a website that is not a URL", { websiteUrl: "example" }],
    ["a javascript: website", { websiteUrl: "javascript:alert(1)" }],
    ["a website over 2048 characters", { websiteUrl: `https://a.com/${text(2048)}` }],
    ["an unknown icon", { icon: "nope" }],
    ["6 environments", { environments: Array.from({ length: 6 }, (_, i) => ({ name: `e${i}` })) }],
    ["an empty environment name", { environments: [{ name: " " }] }],
    ["an environment name over 50 characters", { environments: [{ name: text(51) }] }],
    ["an environment id that is not valid", { environments: [{ id: "123", name: "dev" }] }],
  ])("rejects %s", (_name, extra) => {
    expect(ok(createProjectBody, { ...valid, ...extra })).toBe(false);
  });

  test("accepts http, https and an empty website, and 5 environments", () => {
    for (const websiteUrl of ["http://a.com", "https://a.com/x", ""]) expect(ok(createProjectBody, { ...valid, websiteUrl })).toBe(true);
    const environments = Array.from({ length: 5 }, (_, i) => ({ name: `e${i}` }));
    expect(ok(createProjectBody, { ...valid, environments })).toBe(true);
  });

  test("drops keys the client may not set", () => {
    expect(createProjectBody.parse({ ...valid, incidentCounter: 99 })).not.toHaveProperty("incidentCounter");
  });

  test("an update needs at least one valid field", () => {
    expect(ok(updateProjectBody, {})).toBe(false);
    expect(ok(updateProjectBody, { name: "New name" })).toBe(true);
    expect(ok(updateProjectBody, { name: "a" })).toBe(false);
  });

  test("environment name and list query", () => {
    expect(environmentBody.parse({ name: "  dev " }).name).toBe("dev");
    expect(ok(environmentBody, { name: "" })).toBe(false);
    expect(listProjectsQuery.parse({}).sort).toBe("updated");
    expect(ok(listProjectsQuery, { sort: "name-desc", search: "x" })).toBe(true);
    expect(ok(listProjectsQuery, { sort: "random" })).toBe(false);
    expect(ok(listProjectsQuery, { search: text(51) })).toBe(false);
  });
});

describe("incident rules", () => {
  const valid = { projectId: ID, title: "Crash", description: "It crashes", category: INCIDENT_CATEGORIES[0], severity: "High" };

  test("accepts the required fields only and the length limits", () => {
    expect(ok(createIncidentBody, valid)).toBe(true);
    expect(ok(createIncidentBody, { ...valid, title: text(2), description: text(2) })).toBe(true);
    expect(ok(createIncidentBody, { ...valid, title: text(120), description: text(2000) })).toBe(true);
  });

  test.each(INCIDENT_CATEGORIES)("accepts the category %s", (category) => {
    expect(ok(createIncidentBody, { ...valid, category })).toBe(true);
  });

  test.each(INCIDENT_SEVERITIES)("accepts the severity %s", (severity) => {
    expect(ok(createIncidentBody, { ...valid, severity })).toBe(true);
  });

  test("accepts optional fields, an empty text, an empty URL and an unknown environment", () => {
    const optional = { stepsToReproduce: "", expectedBehavior: "", actualBehavior: "", affectedUrl: "", environmentId: null };
    expect(ok(createIncidentBody, { ...valid, ...optional })).toBe(true);
    expect(ok(createIncidentBody, { ...valid, environmentId: ID, affectedUrl: "https://a.com/x" })).toBe(true);
  });

  test.each([
    ["no project", { projectId: undefined }],
    ["a project id that is not valid", { projectId: "123" }],
    ["title too short", { title: "a" }],
    ["title too long", { title: text(121) }],
    ["description too short", { description: "a" }],
    ["description too long", { description: text(2001) }],
    ["an unknown category", { category: "Nonsense" }],
    ["an unknown severity", { severity: "Urgent" }],
    ["an environment id that is not valid", { environmentId: "dev" }],
    ["steps over 2000 characters", { stepsToReproduce: text(2001) }],
    ["expected behavior over 1000 characters", { expectedBehavior: text(1001) }],
    ["actual behavior over 1000 characters", { actualBehavior: text(1001) }],
    ["an affected URL that is not a URL", { affectedUrl: "not a url" }],
    ["an affected URL over 2048 characters", { affectedUrl: `https://a.com/${text(2048)}` }],
  ])("rejects %s", (_name, extra) => {
    expect(ok(createIncidentBody, { ...valid, ...extra })).toBe(false);
  });

  test("drops fields the server sets", () => {
    const parsed = createIncidentBody.parse({ ...valid, status: "resolved", number: 5, source: "x", statusHistory: [] });
    expect(parsed).not.toHaveProperty("status");
    expect(parsed).not.toHaveProperty("number");
    expect(parsed).not.toHaveProperty("source");
    expect(parsed).not.toHaveProperty("statusHistory");
  });

  test("an update needs at least one field and never takes the project", () => {
    expect(ok(updateIncidentBody, {})).toBe(false);
    expect(ok(updateIncidentBody, { title: "New title" })).toBe(true);
    expect(ok(updateIncidentBody, { title: "a" })).toBe(false);
    expect(updateIncidentBody.parse({ title: "New title", projectId: ID })).not.toHaveProperty("projectId");
  });

  test("a status change", () => {
    expect(ok(changeStatusBody, { status: "investigating" })).toBe(true);
    expect(ok(changeStatusBody, { status: "closed" })).toBe(false);
    expect(ok(changeStatusBody, {})).toBe(false);
    expect(changeStatusBody.parse({ status: "resolved", resolutionNote: "  fixed " }).resolutionNote).toBe("fixed");
    expect(ok(changeStatusBody, { status: "resolved", resolutionNote: text(500) })).toBe(true);
    expect(ok(changeStatusBody, { status: "resolved", resolutionNote: text(501) })).toBe(false);
    expect(ok(changeStatusBody, { status: "open", resolutionNote: "x" })).toBe(false);
  });

  test("the list query", () => {
    expect(listIncidentsQuery.parse({ projectId: ID }).sort).toBe("updated");
    expect(ok(listIncidentsQuery, { projectId: ID, environment: "unknown", status: "open", severity: "Low", sort: "severity-asc" })).toBe(true);
    expect(ok(listIncidentsQuery, { projectId: ID, environment: ID })).toBe(true);
    expect(ok(listIncidentsQuery, {})).toBe(false);
    expect(ok(listIncidentsQuery, { projectId: ID, environment: "prod" })).toBe(false);
    expect(ok(listIncidentsQuery, { projectId: ID, status: "closed" })).toBe(false);
    expect(ok(listIncidentsQuery, { projectId: ID, category: "Nonsense" })).toBe(false);
    expect(ok(listIncidentsQuery, { projectId: ID, sort: "random" })).toBe(false);
    expect(ok(listIncidentsQuery, { projectId: ID, search: text(121) })).toBe(false);
  });
});

describe("API key rules", () => {
  test("name length, trimming and project id", () => {
    expect(createApiKeyBody.parse({ projectId: ID, name: "  CI  " }).name).toBe("CI");
    expect(ok(createApiKeyBody, { projectId: ID, name: text(2) })).toBe(true);
    expect(ok(createApiKeyBody, { projectId: ID, name: text(50) })).toBe(true);
    expect(ok(createApiKeyBody, { projectId: ID, name: "a" })).toBe(false);
    expect(ok(createApiKeyBody, { projectId: ID, name: " a " })).toBe(false);
    expect(ok(createApiKeyBody, { projectId: ID, name: text(51) })).toBe(false);
    expect(ok(createApiKeyBody, { projectId: "bad", name: "CI" })).toBe(false);
  });

  test("revoke params need two valid ids", () => {
    expect(ok(revokeProjectApiKeyParams, { projectId: ID, keyId: ID })).toBe(true);
    expect(ok(revokeProjectApiKeyParams, { projectId: ID, keyId: "x" })).toBe(false);
  });
});

describe("event read rules", () => {
  test("project id and limit", () => {
    expect(ok(projectEventsParams, { projectId: ID })).toBe(true);
    expect(ok(projectEventsParams, { projectId: "x" })).toBe(false);
    expect(listEventsQuery.parse({}).limit).toBe(5);
    expect(listEventsQuery.parse({ limit: "100" }).limit).toBe(100);
    for (const limit of ["0", "101", "2.5", "abc"]) expect(ok(listEventsQuery, { limit })).toBe(false);
  });
});
