import type {
  IChunkDraft,
  IChunker,
} from "../packages/server/src/interfaces/chunker/chunker.interface.js";

// About the average size of an AST chunk in Immer, so all versions show the model as much code.
const CHUNK_SIZE = 1200;

export class NaiveChunker implements IChunker {
  async chunk(_path: string, text: string): Promise<IChunkDraft[]> {
    const chunks: IChunkDraft[] = [];
    let startLine = 1;

    for (let start = 0; start < text.length; start += CHUNK_SIZE) {
      const content = text.slice(start, start + CHUNK_SIZE);
      const endLine = startLine + content.split("\n").length - 1;
      chunks.push({
        startLine,
        endLine,
        content,
        kind: "module",
        symbol: null,
        parent: null,
        part: null,
        imports: [],
        symbols: [],
      });
      startLine = endLine;
    }
    return chunks;
  }
}
