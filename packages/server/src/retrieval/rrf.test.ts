import { expect, it } from "vitest";
import type { ScoredChunk } from "../interfaces/retrieval/vector-store.interface.js";
import { mergeByRank } from "./rrf.js";

const chunk = (_id: string, score: number) => ({ _id, score }) as ScoredChunk;

it("puts a chunk found by both searches above chunks found by one", () => {
  const byMeaning = [chunk("a", 0.9), chunk("both", 0.8)];
  const byWords = [chunk("b", 12), chunk("both", 5)];

  const merged = mergeByRank([byMeaning, byWords]);

  expect(merged.map(({ _id }) => _id)).toEqual(["both", "a", "b"]);
  expect(merged[0]?.score).toBeCloseTo(1 / 62 + 1 / 62);
});
