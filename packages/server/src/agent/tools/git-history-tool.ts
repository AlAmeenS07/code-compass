import { z } from "zod";
import type { ITool, IToolContext, IToolResult } from "../../interfaces/agent/tool.interface.js";
import type { IRepository, OpenRepository } from "../../interfaces/indexer/repository.interface.js";
import { files } from "../../models/file.js";
import { repos } from "../../models/repo.js";
import { symbols } from "../../models/symbol.js";

const MAX_SYMBOLS = 5;

export class GitHistoryTool implements ITool {
  readonly name = "git_history";
  readonly description =
    "List the 10 most recent commits that changed a file or a symbol. Send either file or symbol.";
  readonly schema = z
    .object({
      file: z.string().min(1).optional().describe("File path, such as src/app.ts"),
      symbol: z.string().min(1).optional().describe("Exact symbol name, such as createUser"),
    })
    .refine(({ file, symbol }) => (file === undefined) !== (symbol === undefined), {
      message: "Send either file or symbol",
    });

  constructor(private readonly openRepository: OpenRepository) {}

  async run(input: unknown, { repoId }: IToolContext): Promise<IToolResult> {
    const { file, symbol } = this.schema.parse(input);
    const repo = await repos.findOne({ _id: repoId });
    if (!repo) return { content: "Repository not found", sources: [] };

    const repository = this.openRepository(repo.localPath);
    const content = symbol
      ? await this.symbolHistory(repository, repoId, symbol)
      : await this.fileHistory(repository, repoId, file ?? "");
    return { content, sources: [] };
  }

  private async fileHistory(
    repository: IRepository,
    repoId: string,
    path: string,
  ): Promise<string> {
    const file = await files.findOne({ repoId, path });
    if (!file) return `No indexed file at ${path}`;
    const commits = await repository.history(path);
    return `Commits that changed ${path}:\n${commits}`;
  }

  private async symbolHistory(
    repository: IRepository,
    repoId: string,
    name: string,
  ): Promise<string> {
    const found = await symbols
      .find({ repoId, $or: [{ name }, { qualifiedName: name }] })
      .limit(MAX_SYMBOLS)
      .toArray();
    if (found.length === 0) return `No symbol named ${name}`;

    const histories = found.map(async (symbol) => {
      const commits = await repository.history(symbol.file, symbol);
      return `Commits that changed ${symbol.qualifiedName} in ${symbol.file}:\n${commits}`;
    });
    const texts = await Promise.all(histories);
    return texts.join("\n\n");
  }
}
