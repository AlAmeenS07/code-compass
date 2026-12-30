import { Router } from "express";
import { repoController } from "../container/container.js";

export const repoRoutes = Router();

repoRoutes.get("/", repoController.list);
repoRoutes.post("/", repoController.add);
repoRoutes.delete("/:id", repoController.remove);
repoRoutes.post("/:id/sync", repoController.sync);
repoRoutes.get("/:id/files", repoController.getFile);
