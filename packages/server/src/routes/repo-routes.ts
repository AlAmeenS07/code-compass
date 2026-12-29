import { Router } from "express";
import { repoController } from "../container/container.js";

export const repoRoutes = Router();

repoRoutes.post("/", repoController.add);
repoRoutes.post("/:id/sync", repoController.sync);
