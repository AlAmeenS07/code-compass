import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import type { IChunkDraft, IChunker } from "../interfaces/chunker/chunker.interface.js";

const SPLIT_OPTIONS = { chunkSize: 2000, chunkOverlap: 0 };

export class TextChunker implements IChunker {
  private readonly markdownSplitter = RecursiveCharacterTextSplitter.fromLanguage(
    "markdown",
    SPLIT_OPTIONS,
  );
  private readonly jsonSplitter = new RecursiveCharacterTextSplitter(SPLIT_OPTIONS);

  async chunk(path: string, text: string): Promise<IChunkDraft[]> {
    const isMarkdown = path.endsWith(".md");
    const splitter = isMarkdown ? this.markdownSplitter : this.jsonSplitter;
    const source = text.replace(/\r\n/g, "\n");
    const pieces = await splitter.splitText(source);
    let position = 0;

    return pieces.map((content) => {
      const start = source.indexOf(content, position);
      position = start + content.length;
      return {
        startLine: this.lineAt(source, start),
        endLine: this.lineAt(source, position),
        content,
        kind: isMarkdown ? "markdown" : "json",
        symbol: null,
        parent: null,
        part: null,
        imports: [],
        symbols: [],
      };
    });
  }

  private lineAt(source: string, position: number): number {
    return source.slice(0, position).split("\n").length;
  }
}
