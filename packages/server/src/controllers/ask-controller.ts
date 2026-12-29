import { type AskRequest, askRequestSchema } from "@codecompass/shared";
import type { Request, Response } from "express";
import type { IAskController } from "../interfaces/controllers/ask-controller.interface.js";
import type { IAskService } from "../interfaces/services/ask-service.interface.js";
import { toAppError } from "../middleware/error-handler.js";
import { sendEvent, sendResponse } from "../utils/app-response.js";
import { HttpStatus } from "../utils/http-status.js";

export class AskController implements IAskController {
  constructor(private readonly askService: IAskService) {}

  ask = async (req: Request, res: Response): Promise<void> => {
    const request = askRequestSchema.parse(req.body);
    const connection = new AbortController();
    res.on("close", () => connection.abort());

    try {
      if (request.stream) await this.sendStream(request, res, connection.signal);
      else await this.sendJson(request, res, connection.signal);
    } catch (error) {
      const userLeft = connection.signal.aborted;
      if (!userLeft) throw error;
    }
  };

  private async sendJson(request: AskRequest, res: Response, signal: AbortSignal): Promise<void> {
    const result = await this.askService.ask(request, signal);
    sendResponse(res, HttpStatus.Ok, result);
  }

  private async sendStream(request: AskRequest, res: Response, signal: AbortSignal): Promise<void> {
    try {
      const result = await this.askService.ask(request, signal, (event) => sendEvent(res, event));
      sendEvent(res, { type: "done", data: result });
    } catch (error) {
      if (!res.headersSent || signal.aborted) throw error;
      const { code, message } = toAppError(error);
      sendEvent(res, { type: "error", data: { code, message } });
    }
    res.end();
  }
}
