import { describe, expect, it } from "vitest";
import type { IChunkDraft } from "../interfaces/chunker/chunker.interface.js";
import { ChunkEnricher } from "./chunk-enricher.js";

const enricher = new ChunkEnricher();

const chunk: IChunkDraft = {
  symbol: "createUser",
  kind: "method",
  parent: "UserService",
  part: null,
  startLine: 6,
  endLine: 9,
  content: "async createUser(email: string) { return parseHTMLDocument(email); }",
  imports: [],
  symbols: [],
};

describe("ChunkEnricher", () => {
  it("adds a header and splits code names into searchable words", () => {
    const { header, searchText } = enricher.enrich("src/user.service.ts", chunk);

    expect(header).toBe("// file src/user.service.ts | class UserService | method createUser");
    expect(searchText).toContain("parseHTMLDocument parse html document");
  });

  it("changes the hash only when the text changes", () => {
    const hashOf = (changes: Partial<IChunkDraft>) =>
      enricher.enrich("src/user.service.ts", { ...chunk, ...changes }).contentHash;

    expect(hashOf({ startLine: 20, endLine: 23 })).toBe(hashOf({}));
    expect(hashOf({ content: "async createUser() {}" })).not.toBe(hashOf({}));
  });
});
