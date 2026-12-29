import type { ScoredChunk } from "../interfaces/retrieval/vector-store.interface.js";

const RRF_K = 60;

export function mergeByRank(lists: ScoredChunk[][]): ScoredChunk[] {
  const merged = new Map<string, ScoredChunk>();
  for (const list of lists) {
    list.forEach((chunk, i) => {
      const points = 1 / (RRF_K + i + 1);
      const previous = merged.get(chunk._id)?.score ?? 0;
      merged.set(chunk._id, { ...chunk, score: previous + points });
    });
  }
  return [...merged.values()].sort((a, b) => b.score - a.score);
}
