import { Router } from "express";
import { askController } from "../container/container.js";

export const askRoutes = Router();

askRoutes.post("/", askController.ask);
