import { Router } from "express";
import { askController } from "../container/container.js";
import { askRateLimiter } from "../middleware/rate-limiter.js";

export const askRoutes = Router();

askRoutes.post("/", askRateLimiter, askController.ask);
