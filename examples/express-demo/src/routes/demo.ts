import { Router } from "express";

const router = Router();

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

router.get("/", (_req, res) => {
  res.json({
    message: "Open one of these to trigger an error that is reported to BugFlow",
    routes: ["/demo/sync-error", "/demo/async-error", "/demo/type-error", "/demo/db-error"],
  });
});

router.get("/sync-error", () => {
  throw new Error("Demo: something broke in a sync route");
});

router.get("/async-error", async () => {
  await wait(100);
  throw new Error("Demo: something broke in an async route");
});

router.get("/type-error", () => {
  const user = null as unknown as { name: string };
  return user.name.toUpperCase();
});

router.get("/db-error", async () => {
  await wait(50);
  const error = new Error("Demo: connection to the database timed out");
  error.name = "DatabaseError";
  throw error;
});

export default router;
