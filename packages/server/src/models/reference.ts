import { db } from "../db/mongo.js";

export interface ReferenceDoc {
  _id: string;
  repoId: string;
  name: string;
  file: string;
  line: number;
  column: number;
  usage: "import" | "call" | "type" | "other";
  enclosingSymbol: string | null;
}

export const references = db.collection<ReferenceDoc>("references");
