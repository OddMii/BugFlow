import { createHash } from "node:crypto";
import { normalizeEndpoint, normalizeMessage } from "./events.normalize";
import type { Event } from "./events.types";

// Only these fields decide whether two events are the same error.
export type FingerprintInput = Pick<
  Event,
  "projectId" | "environmentId" | "environment" | "service" | "errorName" | "message" | "endpoint" | "method"
>;

const optional = (value: string | undefined) => value?.trim() || null;

// The id survives a rename; the name is used only when BugFlow does not know the environment.
const environmentPart = ({ environmentId, environment }: FingerprintInput) => {
  if (environmentId) return ["id", environmentId];
  const name = optional(environment)?.toLowerCase();
  return name ? ["name", name] : null;
};

export const createFingerprint = (event: FingerprintInput): string => {
  const endpoint = optional(event.endpoint);
  const parts = [
    event.projectId,
    environmentPart(event),
    optional(event.service),
    optional(event.errorName),
    normalizeMessage(event.message),
    endpoint && normalizeEndpoint(endpoint),
    optional(event.method)?.toUpperCase() ?? null,
  ];
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
};
