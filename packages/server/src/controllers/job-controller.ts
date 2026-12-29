import type { Request, Response } from "express";
import type { IJobController } from "../interfaces/controllers/job-controller.interface.js";
import type { IJobService } from "../interfaces/services/job-service.interface.js";
import { sendResponse } from "../utils/app-response.js";
import { HttpStatus } from "../utils/http-status.js";

export class JobController implements IJobController {
  constructor(private readonly jobService: IJobService) {}

  getById = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const job = await this.jobService.getById(req.params.id);
    sendResponse(res, HttpStatus.Ok, job);
  };
}
