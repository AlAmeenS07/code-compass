import { askRequestSchema } from "@codecompass/shared";
import type { Request, Response } from "express";
import type { IAskController } from "../interfaces/controllers/ask-controller.interface.js";
import type { IAskService } from "../interfaces/services/ask-service.interface.js";
import { sendResponse } from "../utils/app-response.js";
import { HttpStatus } from "../utils/http-status.js";

export class AskController implements IAskController {
  constructor(private readonly askService: IAskService) {}

  ask = async (req: Request, res: Response): Promise<void> => {
    const request = askRequestSchema.parse(req.body);
    const connection = new AbortController();
    res.on("close", () => connection.abort());

    try {
      const result = await this.askService.ask(request, connection.signal);
      sendResponse(res, HttpStatus.Ok, result);
    } catch (error) {
      const userLeft = connection.signal.aborted;
      if (!userLeft) throw error;
    }
  };
}
