import type { IChunkDoc } from "../models/chunk.interface.js";
import type { IChunkDraft } from "./chunker.interface.js";

export type EnrichedChunk = IChunkDraft & Pick<IChunkDoc, "header" | "searchText" | "contentHash">;

export interface IChunkEnricher {
  enrich(file: string, chunk: IChunkDraft): EnrichedChunk;
}
