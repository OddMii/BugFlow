import { createHash } from "node:crypto";
import { normalizeEndpoint, normalizeMessage } from "./events.normalize";

// Only these fields decide whether two events are the same error.
export interface FingerprintInput {
  projectId: string;
  environmentId?: string | null;
  environment?: string;
  service?: string;
  errorName?: string;
  message: string;
  endpoint?: string;
  method?: string;
}

const optional = (value: string | undefined) => value?.trim() || null;

// The id survives a rename; the name is used only when BugFlow does not know the environment.
const environmentPart = ({ environmentId, environment }: FingerprintInput) => {
  if (environmentId) return ["id", environmentId];
  const name = optional(environment)?.toLowerCase();
  return name ? ["name", name] : null;
};

export const createFingerprint = (input: FingerprintInput): string => {
  const endpoint = optional(input.endpoint);
  const parts = [
    input.projectId,
    environmentPart(input),
    optional(input.service),
    optional(input.errorName),
    normalizeMessage(input.message),
    endpoint && normalizeEndpoint(endpoint),
    optional(input.method)?.toUpperCase() ?? null,
  ];
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex");
};
