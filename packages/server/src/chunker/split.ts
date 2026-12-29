import type { ILineRange } from "../interfaces/chunker/line-range.interface.js";

const MAX_CHARS = 4000;

export class StatementSplitter {
  split(
    lines: string[],
    { startLine, endLine }: ILineRange,
    statementLines: number[],
  ): ILineRange[] {
    const totals = this.runningTotals(lines);
    const ranges: ILineRange[] = [];
    let start = startLine;

    while (this.sizeOf(totals, start, endLine) > MAX_CHARS) {
      const cuts = statementLines.filter((line) => line > start && line <= endLine);
      const fitting = cuts.filter((line) => this.sizeOf(totals, start, line - 1) <= MAX_CHARS);
      const cut = this.outermost(lines, fitting) ?? cuts[0];
      if (cut === undefined) break;

      ranges.push({ startLine: start, endLine: cut - 1 });
      start = cut;
    }

    ranges.push({ startLine: start, endLine });
    return ranges;
  }

  private runningTotals(lines: string[]): number[] {
    let total = 0;
    return [0, ...lines.map((line) => (total += line.length + 1))];
  }

  private sizeOf(totals: number[], from: number, to: number): number {
    return (totals[to] ?? 0) - (totals[from - 1] ?? 0) - 1;
  }

  private outermost(lines: string[], cuts: number[]): number | undefined {
    const indentOf = (line: number): number => lines[line - 1]?.search(/\S/) ?? 0;
    const smallest = Math.min(...cuts.map(indentOf));
    return cuts.filter((line) => indentOf(line) === smallest).at(-1);
  }
}
