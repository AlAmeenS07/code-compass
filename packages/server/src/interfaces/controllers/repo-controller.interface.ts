import type { Request, Response } from "express";

export interface IRepoController {
  add(req: Request, res: Response): Promise<void>;
}
