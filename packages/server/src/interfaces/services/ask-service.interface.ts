import type { AskRequest, AskResponse } from "@codecompass/shared";

export interface IAskService {
  ask(request: AskRequest, signal: AbortSignal): Promise<AskResponse>;
}
