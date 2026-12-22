import { Router } from "express";
import { validate } from "../../shared/http/validate";
import { createApiKeyBody, listApiKeysQuery } from "./apiKeys.schemas";
import { createApiKey, listApiKeys } from "./apiKeys.service";

const apiKeysRouter = Router();

apiKeysRouter.get("/", validate({ query: listApiKeysQuery }), async (req, res) => {
  res.json(await listApiKeys(req.query.projectId));
});

// The answer holds the full key. This is the only time it can be seen.
apiKeysRouter.post("/", validate({ body: createApiKeyBody }), async (req, res) => {
  const { apiKey, key } = await createApiKey(req.body.projectId, req.body.name);
  res.status(201).json({ ...apiKey.toJSON(), key });
});

export default apiKeysRouter;
