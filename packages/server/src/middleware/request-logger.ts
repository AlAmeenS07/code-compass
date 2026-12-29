import type { RequestHandler } from "express";
import { logger, runWithRequestId } from "../utils/logger.js";

export const requestLogger: RequestHandler = (req, res, next) => {
  const requestId = crypto.randomUUID();
  const { method, originalUrl: path } = req;
  const startedAt = performance.now();

  res.on("close", () => {
    const durationMs = Math.round(performance.now() - startedAt);
    const details = { requestId, method, path, status: res.statusCode, durationMs };
    logger.info(details, res.writableFinished ? "Request finished" : "User closed the connection");
  });
  runWithRequestId(requestId, next);
};
