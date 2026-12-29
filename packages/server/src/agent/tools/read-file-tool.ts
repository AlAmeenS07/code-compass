import { z } from "zod";
import type { ITool, IToolContext, IToolResult } from "../../interfaces/agent/tool.interface.js";
import { files } from "../../models/file.js";
import { showFileLines } from "./show-lines.js";

export class ReadFileTool implements ITool {
  readonly name = "read_file";
  readonly description = "Read exact lines of one file. Returns at most 300 lines at a time.";
  readonly schema = z.object({
    path: z.string().min(1).describe("File path from the repository root, such as src/app.ts"),
    startLine: z.int().min(1).describe("First line to read, starting from 1"),
    endLine: z.int().min(1).describe("Last line to read"),
  });

  async run(input: unknown, { repoId }: IToolContext): Promise<IToolResult> {
    const { path, startLine, endLine } = this.schema.parse(input);
    const file = await files.findOne({ repoId, path });
    if (!file) return { content: `No indexed file at ${path}`, sources: [] };
    if (startLine > Math.min(endLine, file.lineCount))
      return { content: `Invalid lines: ${path} has ${file.lineCount} lines`, sources: [] };

    return showFileLines(file, startLine, endLine);
  }
}
