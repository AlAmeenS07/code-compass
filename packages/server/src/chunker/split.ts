const MAX_CHARS = 1500 * 4;

export interface LineRange {
  startLine: number;
  endLine: number;
}

export class StatementSplitter {
  split(lines: string[], { startLine, endLine }: LineRange, statementLines: number[]): LineRange[] {
    const ranges: LineRange[] = [];
    let start = startLine;

    while (this.sizeOf(lines, start, endLine) > MAX_CHARS) {
      const cuts = statementLines.filter((line) => line > start && line <= endLine);
      const fitting = cuts.filter((line) => this.sizeOf(lines, start, line - 1) <= MAX_CHARS);
      const cut = this.outermost(lines, fitting) ?? cuts[0];
      if (cut === undefined) break;

      ranges.push({ startLine: start, endLine: cut - 1 });
      start = cut;
    }

    ranges.push({ startLine: start, endLine });
    return ranges;
  }

  private sizeOf(lines: string[], from: number, to: number): number {
    return lines.slice(from - 1, to).join("\n").length;
  }

  private outermost(lines: string[], cuts: number[]): number | undefined {
    const indentOf = (line: number): number => lines[line - 1]?.search(/\S/) ?? 0;
    const smallest = Math.min(...cuts.map(indentOf));
    return cuts.filter((line) => indentOf(line) === smallest).at(-1);
  }
}
