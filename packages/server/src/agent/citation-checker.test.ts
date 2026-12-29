import { describe, expect, it } from "vitest";
import { CitationChecker } from "./citation-checker.js";

const sources = [
  { file: "a.ts", startLine: 1, endLine: 30 },
  { file: "a.ts", startLine: 31, endLine: 50 },
  { file: "app/[id]/page.tsx", startLine: 1, endLine: 5 },
];

describe("CitationChecker", () => {
  it.each([
    ["keeps lines that were seen", "Yes [a.ts:L10-L20].", "Yes [a.ts:L10-L20]."],
    ["keeps lines seen in two parts", "Yes [a.ts:L20-L40].", "Yes [a.ts:L20-L40]."],
    ["accepts a single line", "Yes [a.ts:L7].", "Yes [a.ts:L7-L7]."],
    [
      "accepts brackets in a path",
      "Yes [app/[id]/page.tsx:L2-L3].",
      "Yes [app/[id]/page.tsx:L2-L3].",
    ],
    ["removes lines never seen", "No [a.ts:L900-L950].", "No."],
    ["removes lines only partly seen", "No [a.ts:L40-L60].", "No."],
    ["removes files never seen", "No [b.ts:L1-L2].", "No."],
    ["removes backwards lines", "No [a.ts:L20-L10].", "No."],
    ["checks each one in a shared bracket", "Mix [a.ts:L1-L2, b.ts:L1-L2].", "Mix [a.ts:L1-L2]."],
    ["adds no extra space", "Yes ([a.ts:L1-L2]).", "Yes ([a.ts:L1-L2])."],
    ["leaves other brackets alone", "Use items[0] or [1, 2].", "Use items[0] or [1, 2]."],
  ])("%s", (_name, answer, expected) => {
    expect(new CitationChecker().check(answer, sources).answer).toBe(expected);
  });

  it("lists each valid citation once", () => {
    const answer = "One [a.ts:L1-L2]. Again [a.ts:L1-L2]. Fake [b.ts:L1-L2].";
    const { citations } = new CitationChecker().check(answer, sources);
    expect(citations).toEqual([{ file: "a.ts", startLine: 1, endLine: 2 }]);
  });
});
