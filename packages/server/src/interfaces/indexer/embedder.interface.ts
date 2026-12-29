import type { IRepoDoc } from "../models/repo.interface.js";

export interface IEmbedder {
  readonly info: IRepoDoc["embedding"];
  embedDocuments(texts: string[]): Promise<number[][]>;
  embedQuery(text: string): Promise<number[]>;
}
