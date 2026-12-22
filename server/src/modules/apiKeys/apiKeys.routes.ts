import { Router } from "express";
import { validate } from "../../shared/http/validate";
import { createApiKeyBody } from "./apiKeys.schemas";
import { createApiKey } from "./apiKeys.service";

const apiKeysRouter = Router();

// The answer holds the full key. This is the only time it can be seen.
apiKeysRouter.post("/", validate({ body: createApiKeyBody }), async (req, res) => {
  const { apiKey, key } = await createApiKey(req.body.projectId, req.body.name);
  res.status(201).json({ ...apiKey.toJSON(), key });
});

export default apiKeysRouter;
