import type { IReferenceDoc } from "../models/reference.interface.js";

export type ReferenceDraft = Omit<IReferenceDoc, "_id" | "repoId" | "file">;

export interface IReferenceFinder {
  find(path: string, text: string, knownNames: ReadonlySet<string>): ReferenceDraft[];
}
