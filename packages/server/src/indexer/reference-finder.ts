import type { IReferenceDoc } from "../models/reference.js";

export type ReferenceDraft = Omit<IReferenceDoc, "_id" | "repoId" | "file">;

export interface IReferenceFinder {
  find(path: string, text: string, knownNames: ReadonlySet<string>): ReferenceDraft[];
}
