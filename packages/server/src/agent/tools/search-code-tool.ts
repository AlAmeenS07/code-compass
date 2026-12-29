import { z } from "zod";
import type { ITool, IToolContext, IToolResult } from "../../interfaces/agent/tool.interface.js";
import type { IRetriever } from "../../interfaces/retrieval/retriever.interface.js";
import { showCode } from "./show-lines.js";

const MAX_RESULTS = 5;
const KINDS = [
  "function",
  "class",
  "method",
  "interface",
  "type",
  "enum",
  "const",
  "module",
  "markdown",
  "json",
] as const;

export class SearchCodeTool implements ITool {
  readonly name = "search_code";
  readonly description =
    "Search the repository by meaning and by words. Use it when you do not know the exact name or file.";
  readonly schema = z.object({
    query: z.string().min(1).describe("What to look for, in plain words or code names"),
    kind: z.enum(KINDS).optional().describe("Only this kind of code"),
    module: z.string().optional().describe("Only this module"),
    pathGlob: z.string().optional().describe("Only files matching this glob, such as src/**/*.ts"),
  });

  constructor(private readonly retriever: IRetriever) {}

  async run(input: unknown, { repoId, signal }: IToolContext): Promise<IToolResult> {
    const { query, ...filter } = this.schema.parse(input);
    const chunks = await this.retriever.retrieve(query, MAX_RESULTS, { repoId, ...filter }, signal);
    if (chunks.length === 0) return { content: "No matching code found", sources: [] };

    return {
      content: chunks.map((chunk) => showCode(chunk, chunk.content)).join("\n\n"),
      sources: chunks.map(({ file, startLine, endLine }) => ({ file, startLine, endLine })),
    };
  }
}
