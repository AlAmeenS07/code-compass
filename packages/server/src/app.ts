import type { HealthResponse } from "@codecompass/shared";
import express, { type Router } from "express";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import { sendResponse } from "./utils/app-response.js";
import { HttpStatus } from "./utils/http-status.js";

export function createApp(api: Router) {
  const app = express();
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    sendResponse<HealthResponse>(res, HttpStatus.Ok, { status: "ok" });
  });

  app.use("/api/v1", api);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
