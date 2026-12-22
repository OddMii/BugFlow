import type { ApiKeyResponse } from "./apiKeys.types";

// MongoDB sends only these fields (inclusion projection). Anything not listed, such as keyHash, is never read.
export const API_KEY_PUBLIC_PROJECTION = {
  projectId: 1,
  name: 1,
  keyPrefix: 1,
  createdAt: 1,
  lastUsedAt: 1,
  revokedAt: 1,
} as const;

interface StoredApiKeyFields {
  _id: { toString(): string };
  projectId: { toString(): string };
  name: string;
  keyPrefix: string;
  createdAt: Date;
  lastUsedAt?: Date | null;
  revokedAt?: Date | null;
}

// A second filter in code: it copies listed fields one by one, so a field added to the
// database later (or one that slipped past the projection) is not sent by accident.
export const toApiKeyResponse = (stored: StoredApiKeyFields): ApiKeyResponse => ({
  id: stored._id.toString(),
  projectId: stored.projectId.toString(),
  name: stored.name,
  keyPrefix: stored.keyPrefix,
  createdAt: stored.createdAt.toISOString(),
  ...(stored.lastUsedAt ? { lastUsedAt: stored.lastUsedAt.toISOString() } : {}),
  ...(stored.revokedAt ? { revokedAt: stored.revokedAt.toISOString() } : {}),
});
