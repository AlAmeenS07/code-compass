import type { HealthResponse } from "@codecompass/shared";
import express from "express";

export function createApp() {
  const app = express();

  app.get("/api/health", (_req, res) => {
    const body: HealthResponse = { status: "ok" };
    res.json(body);
  });

  return app;
}
