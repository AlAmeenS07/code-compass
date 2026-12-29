import { rateLimit } from "express-rate-limit";
import { AppError } from "../utils/app-error.js";
import { HttpStatus } from "../utils/http-status.js";

const ONE_MINUTE_MS = 60_000;
const MAX_QUESTIONS = 10;

export const askRateLimiter = rateLimit({
  windowMs: ONE_MINUTE_MS,
  limit: MAX_QUESTIONS,
  standardHeaders: true,
  legacyHeaders: false,
  handler: () => {
    throw new AppError(
      HttpStatus.TooManyRequests,
      "TOO_MANY_REQUESTS",
      `You can ask ${MAX_QUESTIONS} questions per minute. Please wait a moment`,
    );
  },
});
