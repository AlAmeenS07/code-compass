import { z } from "zod";
import type { ITool, IToolContext, IToolResult } from "../../interfaces/agent/tool.interface.js";
import { files } from "../../models/file.js";
import { references } from "../../models/reference.js";

const MAX_RESULTS = 50;

export class FindReferencesTool implements ITool {
  readonly name = "find_references";
  readonly description =
    "List the places where a symbol is used: imports, calls and types. Matches by name only.";
  readonly schema = z.object({
    name: z.string().min(1).describe("Name without its class, such as create"),
  });

  async run(input: unknown, { repoId }: IToolContext): Promise<IToolResult> {
    const { name } = this.schema.parse(input);
    const found = await references
      .find({ repoId, name })
      .sort({ file: 1, line: 1 })
      .limit(MAX_RESULTS)
      .toArray();
    if (found.length === 0) return { content: `No usages of ${name} found`, sources: [] };

    const paths = found.map((reference) => reference.file);
    const fileDocs = await files.find({ repoId, path: { $in: paths } }).toArray();
    const linesOf = new Map(fileDocs.map((doc) => [doc.path, doc.content.split("\n")]));
    const rows = found.map(({ file, line, usage, enclosingSymbol }) => {
      const code = linesOf.get(file)?.[line - 1]?.trim() ?? "";
      return `${file}:L${line} | ${usage} in ${enclosingSymbol ?? "top level"} | ${code}`;
    });
    return {
      content: rows.join("\n"),
      sources: found.map(({ file, line }) => ({ file, startLine: line, endLine: line })),
    };
  }
}
