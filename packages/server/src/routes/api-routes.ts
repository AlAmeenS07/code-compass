import { Router } from "express";
import { askRoutes } from "./ask-routes.js";
import { jobRoutes } from "./job-routes.js";
import { repoRoutes } from "./repo-routes.js";

export const apiRoutes = Router();

apiRoutes.use("/repos", repoRoutes);
apiRoutes.use("/jobs", jobRoutes);
apiRoutes.use("/ask", askRoutes);
