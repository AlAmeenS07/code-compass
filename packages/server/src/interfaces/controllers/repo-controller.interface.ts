import type { Request, Response } from "express";

export interface IRepoController {
  add(req: Request, res: Response): Promise<void>;
  list(req: Request, res: Response): Promise<void>;
  remove(req: Request, res: Response): Promise<void>;
  sync(req: Request, res: Response): Promise<void>;
  getFile(req: Request, res: Response): Promise<void>;
}
