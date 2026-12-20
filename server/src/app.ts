import cors from "cors";
import express from "express";
import { env } from "./env";

const app = express();
app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

export default app;
