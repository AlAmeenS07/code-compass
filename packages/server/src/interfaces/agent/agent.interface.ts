import type { AskProgressEvent } from "@codecompass/shared";
import type { ICheckedAnswer } from "./citation-checker.interface.js";

export interface IToolTrace {
  tool: string;
  input: unknown;
  summary: string;
  durationMs: number;
}

export interface IAgentAnswer extends ICheckedAnswer {
  trace: IToolTrace[];
}

export type OnProgress = (event: AskProgressEvent) => void;

export interface IAgent {
  ask(
    question: string,
    repoId: string,
    signal?: AbortSignal,
    onProgress?: OnProgress,
  ): Promise<IAgentAnswer>;
}
