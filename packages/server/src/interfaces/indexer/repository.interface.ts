import type { ILineRange } from "../chunker/line-range.interface.js";

export interface IRepoFile {
  path: string;
  blobSha: string;
}

export interface IFileDiff {
  added: IRepoFile[];
  updated: IRepoFile[];
  unchanged: IRepoFile[];
  deleted: IRepoFile[];
}

export interface IRepository {
  clone(source: string): Promise<void>;
  pull(): Promise<void>;
  headSha(): Promise<string>;
  branch(): Promise<string>;
  listFiles(): Promise<IRepoFile[]>;
  readFile(path: string): Promise<string>;
  history(path: string, lines?: ILineRange): Promise<string>;
}

export type OpenRepository = (folder: string) => IRepository;
