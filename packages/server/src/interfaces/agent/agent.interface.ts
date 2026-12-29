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

export interface IAgent {
  ask(question: string, repoId: string, signal?: AbortSignal): Promise<IAgentAnswer>;
}
