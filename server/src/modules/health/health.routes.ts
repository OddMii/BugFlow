import { Router } from "express";

const healthRouter = Router();

healthRouter.get("/", (req, res) => {
  res.json({ ok: true });
});

export default healthRouter;
