import type {
  ICheckedAnswer,
  ICitationChecker,
} from "../interfaces/agent/citation-checker.interface.js";
import type { ISourceLines } from "../interfaces/agent/tool.interface.js";

// Text in square brackets. It may hold one inner pair, as in [app/[id]/page.tsx:L1-L5].
const BRACKETS = /([ \t]*)\[((?:[^[\]]|\[[^[\]]*\])+)\]/g;
const HAS_LINE_NUMBER = /:L\d/;
const CITATION = /^(.+):L(\d+)(?:-L?(\d+))?$/;

export class CitationChecker implements ICitationChecker {
  check(answer: string, sources: ISourceLines[]): ICheckedAnswer {
    const seenLines = this.listSeenLines(sources);
    const citations = new Map<string, ISourceLines>();

    const checked = answer.replace(BRACKETS, (match: string, space: string, inside: string) => {
      if (!HAS_LINE_NUMBER.test(inside)) return match;
      const valid = this.parse(inside).filter((citation) => this.wasSeen(citation, seenLines));
      for (const citation of valid) citations.set(this.format(citation), citation);
      return valid.length > 0 ? space + valid.map(this.format).join(" ") : "";
    });
    return { answer: checked.trim(), citations: [...citations.values()] };
  }

  private listSeenLines(sources: ISourceLines[]): Set<string> {
    const seen = new Set<string>();
    for (const { file, startLine, endLine } of sources)
      for (let line = startLine; line <= endLine; line++) seen.add(`${file}:${line}`);
    return seen;
  }

  private parse(inside: string): ISourceLines[] {
    return inside.split(",").flatMap((part) => {
      const [, file, start, end = start] = part.trim().match(CITATION) ?? [];
      return file ? [{ file, startLine: Number(start), endLine: Number(end) }] : [];
    });
  }

  private wasSeen({ file, startLine, endLine }: ISourceLines, seenLines: Set<string>): boolean {
    for (let line = startLine; line <= endLine; line++)
      if (!seenLines.has(`${file}:${line}`)) return false;
    return startLine <= endLine;
  }

  private format({ file, startLine, endLine }: ISourceLines): string {
    return `[${file}:L${startLine}-L${endLine}]`;
  }
}
