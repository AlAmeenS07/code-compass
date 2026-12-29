export interface IReferenceDoc {
  _id: string;
  repoId: string;
  name: string;
  file: string;
  line: number;
  column: number;
  usage: "import" | "call" | "type" | "other";
  enclosingSymbol: string | null;
}
