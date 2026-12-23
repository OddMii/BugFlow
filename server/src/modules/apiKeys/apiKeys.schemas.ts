import { z } from "zod";
import { API_KEY_NAME_MAX_LENGTH, API_KEY_NAME_MIN_LENGTH } from "./apiKeys.model";

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, "Must be a valid id");

export const createApiKeyBody = z.object({
  projectId: objectId,
  name: z.string().trim().min(API_KEY_NAME_MIN_LENGTH).max(API_KEY_NAME_MAX_LENGTH),
});

export const listApiKeysQuery = z.object({ projectId: objectId });

export const revokeApiKeyParams = z.object({ id: objectId });
export const revokeApiKeyQuery = z.object({ projectId: objectId });
export const revokeProjectApiKeyParams = z.object({ projectId: objectId, keyId: objectId });
