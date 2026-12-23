import { Router } from "express";
import { HttpError } from "../errors.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json({
    message: "Open one of these to trigger a scenario",
    routes: ["/api/demo/success", "/api/demo/database-error", "/api/demo/timeout", "/api/demo/server-error"],
  });
});

// A normal request: nothing is reported.
router.get("/success", (_req, res) => {
  res.status(200).json({ message: "Success" });
});

// Simulated: no real database is used.
router.get("/database-error", () => {
  throw new HttpError("Database connection failed", 500, "DatabaseError");
});

// Simulated: the error is created at once, there is no real waiting.
router.get("/timeout", () => {
  throw new HttpError("Upstream service did not respond in time", 504, "TimeoutError");
});

router.get("/server-error", () => {
  throw new Error("Internal server error");
});

export default router;
