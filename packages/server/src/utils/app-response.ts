import type { Response } from "express";
import type { HttpStatus } from "./http-status.js";

export function sendResponse<T>(res: Response, status: HttpStatus, data: T): void {
  res.status(status).json(data);
}
