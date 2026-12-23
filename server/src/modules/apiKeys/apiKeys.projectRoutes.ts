import { Router } from "express";
import { validate } from "../../shared/http/validate";
import { revokeProjectApiKeyParams } from "./apiKeys.schemas";
import { revokeApiKey } from "./apiKeys.service";

const projectApiKeysRouter = Router({ mergeParams: true });

projectApiKeysRouter.post("/:keyId/revoke", validate({ params: revokeProjectApiKeyParams }), async (req, res) => {
  res.json(await revokeApiKey(req.params.projectId, req.params.keyId));
});

export default projectApiKeysRouter;
