import type { IRepoDoc } from "../models/repo.js";

export interface IEmbedder {
  readonly info: IRepoDoc["embedding"];
  embedDocuments(texts: string[]): Promise<number[][]>;
  embedQuery(text: string): Promise<number[]>;
}
