import type { IFileDoc } from "../models/file.interface.js";
import type { ISymbolDoc } from "../models/symbol.interface.js";
import type { Chunk } from "../retrieval/vector-store.interface.js";

export interface IParsedFile {
  file: IFileDoc;
  chunks: Chunk[];
  symbols: ISymbolDoc[];
}
