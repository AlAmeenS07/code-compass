import { z } from "zod";
import type { ITool, IToolContext, IToolResult } from "../../interfaces/agent/tool.interface.js";
import { files } from "../../models/file.js";
import { symbols } from "../../models/symbol.js";
import { showFileLines } from "./show-lines.js";

const MAX_RESULTS = 5;

export class GetSymbolTool implements ITool {
  readonly name = "get_symbol";
  readonly description =
    "Get the full definition of a function, class, method, type or constant by its exact name.";
  readonly schema = z.object({
    name: z.string().min(1).describe("Exact name, such as UserService or UserService.create"),
  });

  async run(input: unknown, { repoId }: IToolContext): Promise<IToolResult> {
    const { name } = this.schema.parse(input);
    const found = await symbols
      .find({ repoId, $or: [{ name }, { qualifiedName: name }] })
      .limit(MAX_RESULTS)
      .toArray();
    if (found.length === 0) return { content: `No symbol named ${name}`, sources: [] };

    const paths = found.map((symbol) => symbol.file);
    const fileDocs = await files.find({ repoId, path: { $in: paths } }).toArray();
    const results = found.flatMap(({ file, startLine, endLine }) => {
      const fileDoc = fileDocs.find((doc) => doc.path === file);
      return fileDoc ? [showFileLines(fileDoc, startLine, endLine)] : [];
    });
    return {
      content: results.map((result) => result.content).join("\n\n"),
      sources: results.flatMap((result) => result.sources),
    };
  }
}
