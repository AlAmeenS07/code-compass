import type { ISourceLines } from "./tool.interface.js";

export interface IToolTrace {
  tool: string;
  input: unknown;
  summary: string;
  durationMs: number;
}

export interface IAgentAnswer {
  answer: string;
  trace: IToolTrace[];
  sources: ISourceLines[];
}

export interface IAgent {
  ask(question: string, repoId: string, signal?: AbortSignal): Promise<IAgentAnswer>;
}
