import type { z } from "zod";
import type { ILineRange } from "../chunker/line-range.interface.js";

export interface IToolContext {
  repoId: string;
  signal?: AbortSignal;
}

export interface ISourceLines extends ILineRange {
  file: string;
}

export interface IToolResult {
  content: string;
  sources: ISourceLines[];
}

export interface ITool {
  readonly name: string;
  readonly description: string;
  readonly schema: z.ZodType;
  run(input: unknown, context: IToolContext): Promise<IToolResult>;
}
