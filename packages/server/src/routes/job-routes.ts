import { Router } from "express";
import { jobController } from "../container/container.js";

export const jobRoutes = Router();

jobRoutes.get("/:id", jobController.getById);
