import type { ApiError } from "@codecompass/shared";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../utils/app-error.js";
import { sendResponse } from "../utils/app-response.js";
import { HttpStatus } from "../utils/http-status.js";
import { logger } from "../utils/logger.js";

export const notFound: RequestHandler = (req) => {
  throw new AppError(HttpStatus.NotFound, "NOT_FOUND", `No endpoint for ${req.method} ${req.path}`);
};

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) return next(error);
  const { status, code, message } = toAppError(error);
  sendResponse<ApiError>(res, status, { error: { code, message } });
};

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof z.ZodError)
    return new AppError(HttpStatus.BadRequest, "INVALID_REQUEST", z.prettifyError(error));
  if (isBadBody(error)) return new AppError(error.status, "INVALID_REQUEST", error.message);
  logger.error({ err: error }, "Unexpected error");
  return new AppError(
    HttpStatus.InternalServerError,
    "INTERNAL_ERROR",
    "Something went wrong on the server",
  );
}

// express.json() throws errors like this for broken or too large JSON.
function isBadBody(error: unknown): error is Error & { status: number } {
  return (
    error instanceof Error &&
    "status" in error &&
    typeof error.status === "number" &&
    error.status >= HttpStatus.BadRequest &&
    error.status < HttpStatus.InternalServerError
  );
}
