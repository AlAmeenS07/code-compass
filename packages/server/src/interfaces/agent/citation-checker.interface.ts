import type { ISourceLines } from "./tool.interface.js";

export interface ICheckedAnswer {
  answer: string;
  citations: ISourceLines[];
}

export interface ICitationChecker {
  check(answer: string, sources: ISourceLines[]): ICheckedAnswer;
}
