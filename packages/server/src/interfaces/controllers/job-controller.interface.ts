import type { Request, Response } from "express";

export interface IJobController {
  getById(req: Request<{ id: string }>, res: Response): Promise<void>;
}
