import type { ReferenceDoc } from "../models/reference.js";

export type ReferenceDraft = Omit<ReferenceDoc, "_id" | "repoId" | "file">;

export interface ReferenceFinder {
  find(path: string, text: string, knownNames: ReadonlySet<string>): ReferenceDraft[];
}
