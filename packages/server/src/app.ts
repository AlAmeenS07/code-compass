import type { HealthResponse } from "@codecompass/shared";
import cors from "cors";
import express, { type Router } from "express";
import helmet from "helmet";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import { requestLogger } from "./middleware/request-logger.js";
import { sendResponse } from "./utils/app-response.js";
import { HttpStatus } from "./utils/http-status.js";

export function createApp(api: Router, clientOrigin: string) {
  const app = express();
  app.use(requestLogger);
  app.use(helmet());
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    sendResponse<HealthResponse>(res, HttpStatus.Ok, { status: "ok" });
  });

  app.use("/api/v1", api);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
