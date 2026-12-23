import { createHash, randomBytes } from "node:crypto";
import type { ClientSession } from "mongoose";
import { NotFoundError } from "../../shared/http/httpErrors";
import { assertProjectExists } from "../projects";
import { API_KEY_PUBLIC_PROJECTION, toApiKeyResponse } from "./apiKeys.dto";
import ApiKeyModel, { API_KEY_PREFIX_LENGTH } from "./apiKeys.model";
import type { ApiKeyResponse } from "./apiKeys.types";

export const API_KEY_TOKEN = "bf_";
// 32 random bytes = 256 bits.
const API_KEY_RANDOM_BYTES = 32;

export interface GeneratedApiKey {
  key: string;
  keyPrefix: string;
  keyHash: string;
}

export const hashApiKey = (key: string): string => createHash("sha256").update(key).digest("hex");

export const generateApiKey = (): GeneratedApiKey => {
  const key = `${API_KEY_TOKEN}${randomBytes(API_KEY_RANDOM_BYTES).toString("base64url")}`;
  return { key, keyPrefix: key.slice(0, API_KEY_PREFIX_LENGTH), keyHash: hashApiKey(key) };
};

// Saves only the hash and the prefix. The full key is in the answer once and cannot be read again.
export const createApiKey = async (projectId: string, name: string) => {
  await assertProjectExists(projectId);
  const { key, keyPrefix, keyHash } = generateApiKey();
  const apiKey = await ApiKeyModel.create({ projectId, name, keyPrefix, keyHash });
  return { apiKey, key };
};

// Called when a project is deleted: its keys must stop working and cannot be left without a project.
export const deleteApiKeysOfProject = async (projectId: string, session?: ClientSession) => {
  await ApiKeyModel.deleteMany({ projectId }, { session });
};

// Revoking sets revokedAt and keeps the document, so the key's history stays. It cannot be undone.
// The update filter needs the project id (a key of another project is "not found") and an empty
// revokedAt, so a repeated request never moves the original date. Only this one key is touched.
export const revokeApiKey = async (projectId: string, id: string): Promise<ApiKeyResponse> => {
  const revoked = await ApiKeyModel.findOneAndUpdate(
    { _id: id, projectId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { returnDocument: "after", projection: API_KEY_PUBLIC_PROJECTION },
  ).lean();
  if (revoked) return toApiKeyResponse(revoked);

  // Nothing was updated: the key is already revoked, or it is not in this project.
  const existing = await ApiKeyModel.findOne({ _id: id, projectId }, API_KEY_PUBLIC_PROJECTION).lean();
  if (!existing) throw new NotFoundError("API key");
  return toApiKeyResponse(existing);
};

// Newest first. The projection keeps keyHash out of the database read, and the DTO filters again.
export const listApiKeys = async (projectId: string): Promise<ApiKeyResponse[]> => {
  await assertProjectExists(projectId);
  const stored = await ApiKeyModel.find({ projectId }, API_KEY_PUBLIC_PROJECTION).sort({ createdAt: -1 }).lean();
  return stored.map(toApiKeyResponse);
};

// For the events module (connection status): ids of the keys that were not revoked.
export const findActiveApiKeyIds = async (projectId: string): Promise<string[]> => {
  const keys = await ApiKeyModel.find({ projectId, revokedAt: null }, { _id: 1 }).lean();
  return keys.map((key) => String(key._id));
};
