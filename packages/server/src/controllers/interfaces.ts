import type { Request, Response } from "express";

export interface IJobController {
  getById(req: Request<{ id: string }>, res: Response): Promise<void>;
}

export interface IRepoController {
  add(req: Request, res: Response): Promise<void>;
}
