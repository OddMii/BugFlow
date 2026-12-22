import { Router } from "express";
import { validate } from "../../shared/http/validate";
import { requireApiKey } from "./apiKeys.middleware";
import { createApiKeyBody, listApiKeysQuery, revokeApiKeyParams, revokeApiKeyQuery } from "./apiKeys.schemas";
import { createApiKey, listApiKeys, revokeApiKey } from "./apiKeys.service";

const apiKeysRouter = Router();

apiKeysRouter.get("/", validate({ query: listApiKeysQuery }), async (req, res) => {
  res.json(await listApiKeys(req.query.projectId));
});

// The answer holds the full key. This is the only time it can be seen.
apiKeysRouter.post("/", validate({ body: createApiKeyBody }), async (req, res) => {
  const { apiKey, key } = await createApiKey(req.body.projectId, req.body.name);
  res.status(201).json({ ...apiKey.toJSON(), key });
});

// 200 also when the key was already revoked: the answer is the same and revokedAt keeps its first date.
apiKeysRouter.post(
  "/:id/revoke",
  validate({ params: revokeApiKeyParams, query: revokeApiKeyQuery }),
  async (req, res) => {
    res.json(await revokeApiKey(req.query.projectId, req.params.id));
  },
);

// Shows which key and project the request belongs to. 401 when the key is missing, unknown or revoked.
apiKeysRouter.get("/verify", requireApiKey, (_req, res) => {
  res.json(res.locals.apiKey);
});

export default apiKeysRouter;
