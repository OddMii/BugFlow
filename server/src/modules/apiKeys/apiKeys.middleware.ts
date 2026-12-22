import type { RequestHandler } from "express";
import { UnauthorizedError } from "../../shared/http/httpErrors";
import ApiKeyModel from "./apiKeys.model";
import { hashApiKey } from "./apiKeys.service";

// One message for a missing, unknown and revoked key, so the answer does not tell which one it was.
const REJECTED = "Invalid or revoked API key";

// The key comes from `Authorization: Bearer <key>` or `X-API-Key: <key>`.
const readKey = (authorization?: string, header?: string): string | undefined => {
  const bearer = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  return bearer ?? (header?.trim() || undefined);
};

// Lets a request through only with an active key. A revoked key (revokedAt set) is always a 401.
// The key is found by its hash; the key itself is never stored. On success the key's id and
// project are in res.locals.apiKey and lastUsedAt is updated.
export const requireApiKey: RequestHandler = async (req, res, next) => {
  const key = readKey(req.header("authorization"), req.header("x-api-key"));
  if (!key) throw new UnauthorizedError("API key required");

  const stored = await ApiKeyModel.findOne({ keyHash: hashApiKey(key) }, { projectId: 1, name: 1, revokedAt: 1 }).lean();
  if (!stored || stored.revokedAt) throw new UnauthorizedError(REJECTED);

  // The filter repeats "not revoked", so a key revoked a moment ago is not marked as used.
  await ApiKeyModel.updateOne({ _id: stored._id, revokedAt: null }, { $set: { lastUsedAt: new Date() } });
  res.locals.apiKey = { id: String(stored._id), projectId: String(stored.projectId), name: stored.name };
  next();
};
