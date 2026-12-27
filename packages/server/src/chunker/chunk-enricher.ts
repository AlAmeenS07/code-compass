import { createHash } from "node:crypto";
import type { ChunkDoc } from "../models/chunk.js";
import type { ChunkDraft } from "./chunker.js";

export type EnrichedChunk = ChunkDraft & Pick<ChunkDoc, "header" | "searchText" | "contentHash">;

export class ChunkEnricher {
  enrich(file: string, chunk: ChunkDraft): EnrichedChunk {
    const header = this.buildHeader(file, chunk);
    const text = `${header}\n${chunk.content}`;
    return {
      ...chunk,
      header,
      searchText: `${text}\n${this.identifierWords(text)}`,
      contentHash: createHash("sha256").update(text).digest("hex"),
    };
  }

  private buildHeader(file: string, { parent, symbol, kind, part }: ChunkDraft): string {
    const sections = [`file ${file}`];
    if (parent) sections.push(`class ${parent}`);
    if (symbol) sections.push(`${kind} ${symbol}`);
    if (part) sections.push(`part ${part.index} of ${part.total}`);
    return `// ${sections.join(" | ")}`;
  }

  private identifierWords(text: string): string {
    const identifiers = new Set(text.match(/[A-Za-z_$][\w$]*/g));
    const words = [...identifiers].flatMap((name) => [name, ...this.splitIdentifier(name)]);
    return [...new Set(words)].join(" ");
  }

  private splitIdentifier(name: string): string[] {
    return name
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
      .toLowerCase()
      .split(/[\s_$]+/)
      .filter((word) => word !== "");
  }
}
