import { addRepoRequestSchema, fileQuerySchema, repoParamsSchema } from "@codecompass/shared";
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

  list = async (_req: Request, res: Response): Promise<void> => {
    const repos = await this.repoService.list();
    sendResponse(res, HttpStatus.Ok, repos);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { id } = repoParamsSchema.parse(req.params);
    await this.repoService.remove(id);
    res.status(HttpStatus.NoContent).end();
  };

  sync = async (req: Request, res: Response): Promise<void> => {
    const { id } = repoParamsSchema.parse(req.params);
    const result = await this.repoService.sync(id);
    sendResponse(res, HttpStatus.Accepted, result);
  };

  getFile = async (req: Request, res: Response): Promise<void> => {
    const { id } = repoParamsSchema.parse(req.params);
    const { path } = fileQuerySchema.parse(req.query);
    const file = await this.repoService.getFile(id, path);
    sendResponse(res, HttpStatus.Ok, file);
  };
}
