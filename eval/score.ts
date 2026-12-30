import type { ISourceLines } from "../packages/server/src/interfaces/agent/tool.interface.js";

export type Question = { q: string; expectFiles: string[]; expectSymbols: string[] };

export type Result = {
  configuration: string;
  q: string;
  /** Files of the first 5 search results. */
  foundFiles: string[];
  /** What the model wrote, before invalid citations were removed. */
  rawAnswer: string;
  answer: string;
  citations: ISourceLines[];
  latencyMs: number;
  toolCalls: number;
};

const CITATION_BRACKETS = /\[([^\]]*:L\d[^\]]*)\]/g;
const CITATION = /^(.+):L(\d+)(?:-L?(\d+))?$/;
const CODE = /```[\s\S]*?```|`[^`\n]+`/g;

export function isHit({ expectFiles }: Question, { foundFiles }: Result): boolean {
  return foundFiles.some((file) => expectFiles.includes(file));
}

/** A passed answer cites an expected file and names an expected symbol. */
export function isPassed({ expectFiles, expectSymbols }: Question, result: Result): boolean {
  const citesFile = result.citations.some(({ file }) => expectFiles.includes(file));
  // Only names written as code count, because "current" is also a normal word.
  const code = result.answer.replace(CITATION_BRACKETS, "").match(CODE) ?? [];
  const names = new Set(code.join(" ").match(/[\w$]+/g));
  return citesFile && expectSymbols.some((symbol) => names.has(symbol));
}

export function countCitations({ rawAnswer, citations }: Result) {
  const valid = new Set(citations.map((c) => `${c.file}:${c.startLine}-${c.endLine}`));
  const written = [...rawAnswer.matchAll(CITATION_BRACKETS)].flatMap(([, inside = ""]) =>
    inside.split(",").map((part) => {
      const [, file, start, end = start] = part.trim().match(CITATION) ?? [];
      return `${file}:${start}-${end}`;
    }),
  );
  return { written: written.length, valid: written.filter((c) => valid.has(c)).length };
}

export function buildTable(names: string[], questions: Question[], results: Result[]): string {
  const rows = names.map((name) => {
    const answered = questions.flatMap((question) => {
      const result = results.find((r) => r.configuration === name && r.q === question.q);
      return result ? [{ question, result }] : [];
    });
    const counts = answered.map(({ result }) => countCitations(result));
    const total = answered.length;
    return [
      name,
      `${total}/${questions.length}`,
      percent(answered.filter((a) => isHit(a.question, a.result)).length, total),
      percent(sum(counts.map((c) => c.valid)), sum(counts.map((c) => c.written))),
      percent(answered.filter((a) => isPassed(a.question, a.result)).length, total),
      total ? `${(sum(answered.map((a) => a.result.latencyMs)) / total / 1000).toFixed(1)} s` : "-",
      total ? (sum(answered.map((a) => a.result.toolCalls)) / total).toFixed(1) : "-",
    ];
  });
  const header = [
    "Configuration",
    "Answered",
    "Hit@5",
    "Valid citations",
    "Answers passed",
    "Avg latency",
    "Avg tool calls",
  ];
  return [header, header.map(() => "---"), ...rows]
    .map((row) => `| ${row.join(" | ")} |`)
    .join("\n");
}

function sum(numbers: number[]): number {
  return numbers.reduce((total, number) => total + number, 0);
}

function percent(part: number, total: number): string {
  return total ? `${Math.round((part / total) * 100)}%` : "-";
}
