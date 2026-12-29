import { addRepoRequestSchema } from "@codecompass/shared";
import type { Request, Response } from "express";
import type { IRepoController } from "../interfaces/controllers/repo-controller.interface.js";
import type { IRepoService } from "../interfaces/services/repo-service.interface.js";
import { sendResponse } from "../utils/app-response.js";
import { HttpStatus } from "../utils/http-status.js";

export class RepoController implements IRepoController {
  constructor(private readonly repoService: IRepoService) {}

  add = async (req: Request, res: Response): Promise<void> => {
    const request = addRepoRequestSchema.parse(req.body);
    const result = await this.repoService.add(request);
    sendResponse(res, HttpStatus.Accepted, result);
  };
}
