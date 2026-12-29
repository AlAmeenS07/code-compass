import type { AskRequest, AskResponse } from "@codecompass/shared";
import type { OnProgress } from "../agent/agent.interface.js";

export interface IAskService {
  ask(request: AskRequest, signal: AbortSignal, onProgress?: OnProgress): Promise<AskResponse>;
}
