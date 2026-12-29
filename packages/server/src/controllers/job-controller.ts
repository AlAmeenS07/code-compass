import type { Request, Response } from "express";
import type { IJobService } from "../services/interfaces.js";
import { sendResponse } from "../utils/app-response.js";
import { HttpStatus } from "../utils/http-status.js";
import type { IJobController } from "./interfaces.js";

export class JobController implements IJobController {
  constructor(private readonly jobService: IJobService) {}

  getById = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const job = await this.jobService.getById(req.params.id);
    sendResponse(res, HttpStatus.Ok, job);
  };
}
