import type { IFileDiff, IRepoFile } from "../interfaces/indexer/repository.interface.js";

export function diffFiles(saved: IRepoFile[], current: IRepoFile[]): IFileDiff {
  const savedShas = new Map(saved.map(({ path, blobSha }) => [path, blobSha]));
  const currentPaths = new Set(current.map(({ path }) => path));
  const known = current.filter(({ path }) => savedShas.has(path));
  return {
    added: current.filter(({ path }) => !savedShas.has(path)),
    updated: known.filter(({ path, blobSha }) => savedShas.get(path) !== blobSha),
    unchanged: known.filter(({ path, blobSha }) => savedShas.get(path) === blobSha),
    deleted: saved.filter(({ path }) => !currentPaths.has(path)),
  };
}
