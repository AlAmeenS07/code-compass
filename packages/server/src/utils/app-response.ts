import type { AskEvent } from "@codecompass/shared";
import type { Response } from "express";
import { HttpStatus } from "./http-status.js";

export function sendResponse<T>(res: Response, status: HttpStatus, data: T): void {
  res.status(status).json(data);
}

export function sendEvent(res: Response, { type, data }: AskEvent): void {
  if (!res.headersSent)
    res.writeHead(HttpStatus.Ok, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
    });
  res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
}
