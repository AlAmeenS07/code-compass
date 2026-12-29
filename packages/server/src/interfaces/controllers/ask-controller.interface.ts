import type { Request, Response } from "express";

export interface IAskController {
  ask(req: Request, res: Response): Promise<void>;
}
