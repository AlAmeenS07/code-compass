import { type ClassDeclaration, Node, Project, type SourceFile, type Statement } from "ts-morph";
import type {
  IChunkDraft,
  IChunker,
  SymbolDraft,
} from "../interfaces/chunker/chunker.interface.js";
import type { IFileInfo } from "../interfaces/chunker/file-info.interface.js";
import type { SymbolKind } from "../interfaces/models/symbol.interface.js";
import { StatementSplitter } from "./split.js";

type ChunkInfo = Pick<IChunkDraft, "symbol" | "kind" | "parent" | "symbols"> & { content?: string };

export class AstChunker implements IChunker {
  private readonly project = new Project({
    useInMemoryFileSystem: true,
    compilerOptions: { allowJs: true },
  });
  private readonly splitter = new StatementSplitter();

  async chunk(path: string, text: string): Promise<IChunkDraft[]> {
    const source = this.project.createSourceFile(path, text, { overwrite: true });
    try {
      return this.collectChunks(source);
    } finally {
      this.project.removeSourceFile(source);
    }
  }

  private collectChunks(source: SourceFile): IChunkDraft[] {
    const file = this.readFileInfo(source);
    const chunks: IChunkDraft[] = [];
    let leftovers: Statement[] = [];

    for (const statement of source.getStatements()) {
      if (Node.isImportDeclaration(statement)) continue;

      const symbol = this.declaredSymbol(statement);
      if (!symbol) {
        leftovers.push(statement);
        continue;
      }

      chunks.push(...this.moduleChunks(leftovers, file));
      leftovers = [];

      if (Node.isClassDeclaration(statement)) {
        chunks.push(...this.classChunks(statement, symbol, file));
      } else {
        chunks.push(...this.createChunks(statement, statement, this.chunkInfo(symbol), file));
      }
    }

    chunks.push(...this.moduleChunks(leftovers, file));
    return chunks;
  }

  private readFileInfo(source: SourceFile): IFileInfo {
    const lines = source.getFullText().split(/\r?\n/);
    return {
      lines,
      imports: source.getImportDeclarations().map((d) => d.getModuleSpecifierValue()),
      statementLines: this.findStatementLines(source, lines),
    };
  }

  private findStatementLines(source: SourceFile, lines: string[]): number[] {
    return source
      .getDescendantStatements()
      .filter((statement) => {
        const parent = statement.getParent();
        const inList =
          Node.isSourceFile(parent) || Node.isBlock(parent) || Node.isCaseClause(parent);
        const column = statement.getStart(true) - statement.getStartLinePos(true);
        const line = lines[statement.getStartLineNumber(true) - 1];
        return inList && line?.search(/\S/) === column;
      })
      .map((statement) => statement.getStartLineNumber(true));
  }

  private moduleChunks(statements: Statement[], file: IFileInfo): IChunkDraft[] {
    const first = statements[0];
    const last = statements.at(-1);
    if (!first || !last) return [];

    const symbols = statements.flatMap((statement) => this.constSymbols(statement));
    return this.createChunks(
      first,
      last,
      { symbol: null, kind: "module", parent: null, symbols },
      file,
    );
  }

  private classChunks(node: ClassDeclaration, symbol: SymbolDraft, file: IFileInfo): IChunkDraft[] {
    const outline = { ...this.chunkInfo(symbol), content: this.classOutline(node) };
    const methods = node.getMethods().flatMap((method) => {
      const methodSymbol = this.toSymbol(method, method.getName(), "method", false, symbol.name);
      return this.createChunks(method, method, this.chunkInfo(methodSymbol), file);
    });
    return [...this.createChunks(node, node, outline, file), ...methods];
  }

  private chunkInfo(symbol: SymbolDraft): ChunkInfo {
    return { symbol: symbol.name, kind: symbol.kind, parent: symbol.parent, symbols: [symbol] };
  }

  private createChunks(first: Node, last: Node, info: ChunkInfo, file: IFileInfo): IChunkDraft[] {
    const full = { startLine: first.getStartLineNumber(true), endLine: last.getEndLineNumber() };
    const ranges = info.content
      ? [full]
      : this.splitter.split(file.lines, full, file.statementLines);

    return ranges.map(({ startLine, endLine }, i) => ({
      startLine,
      endLine,
      imports: file.imports,
      content: file.lines.slice(startLine - 1, endLine).join("\n"),
      part: ranges.length > 1 ? { index: i + 1, total: ranges.length } : null,
      ...info,
      symbols: info.symbols.filter((s) => s.startLine >= startLine && s.startLine <= endLine),
    }));
  }

  private declaredSymbol(node: Statement): SymbolDraft | null {
    if (Node.isFunctionDeclaration(node))
      return this.toSymbol(node, node.getName() ?? "default", "function", node.isExported());
    if (Node.isClassDeclaration(node))
      return this.toSymbol(node, node.getName() ?? "default", "class", node.isExported());
    if (Node.isInterfaceDeclaration(node))
      return this.toSymbol(node, node.getName(), "interface", node.isExported());
    if (Node.isTypeAliasDeclaration(node))
      return this.toSymbol(node, node.getName(), "type", node.isExported());
    if (Node.isEnumDeclaration(node))
      return this.toSymbol(node, node.getName(), "enum", node.isExported());

    if (Node.isVariableStatement(node)) {
      const [declaration, ...others] = node.getDeclarations();
      const value = declaration?.getInitializer();
      if (!declaration || others.length > 0 || !Node.isIdentifier(declaration.getNameNode()))
        return null;
      if (Node.isArrowFunction(value) || Node.isFunctionExpression(value))
        return this.toSymbol(node, declaration.getName(), "function", node.isExported());
      if (node.isExported()) return this.toSymbol(node, declaration.getName(), "const", true);
    }
    return null;
  }

  private constSymbols(node: Statement): SymbolDraft[] {
    if (!Node.isVariableStatement(node)) return [];
    return node
      .getDeclarations()
      .filter((d) => Node.isIdentifier(d.getNameNode()))
      .map((d) => this.toSymbol(d, d.getName(), "const", node.isExported()));
  }

  private toSymbol(
    node: Node,
    name: string,
    kind: SymbolKind,
    exported: boolean,
    parent: string | null = null,
  ): SymbolDraft {
    return {
      name,
      qualifiedName: parent ? `${parent}.${name}` : name,
      kind,
      parent,
      exported,
      signature: this.signatureOf(node),
      startLine: node.getStartLineNumber(true),
      endLine: node.getEndLineNumber(),
    };
  }

  private signatureOf(node: Node): string {
    const target = Node.isVariableStatement(node)
      ? node.getDeclarations()[0]?.getInitializer()
      : node;
    const body = Node.isBodyable(target) || Node.isBodied(target) ? target.getBody() : undefined;
    const text = node.getText();
    const head = body ? text.slice(0, body.getStart() - node.getStart()) : text.split("\n")[0];
    return (head ?? "").replace(/\s+/g, " ").trim();
  }

  private classOutline(node: ClassDeclaration): string {
    const offset = node.getStart(true);
    let text = node.getText(true);
    for (const method of node.getMethods().reverse()) {
      const body = method.getBody();
      if (!body) continue;
      text = `${text.slice(0, body.getStart() - offset)}{ ... }${text.slice(body.getEnd() - offset)}`;
    }
    return text;
  }
}
