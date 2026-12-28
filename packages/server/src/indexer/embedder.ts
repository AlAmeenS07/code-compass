import type { RepoDoc } from "../models/repo.js";

export interface Embedder {
  readonly info: RepoDoc["embedding"];
  embedDocuments(texts: string[]): Promise<number[][]>;
  embedQuery(text: string): Promise<number[]>;
}
