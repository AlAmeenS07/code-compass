export interface IRepoFile {
  path: string;
  blobSha: string;
}

export interface IRepository {
  clone(source: string): Promise<void>;
  headSha(): Promise<string>;
  branch(): Promise<string>;
  listFiles(): Promise<IRepoFile[]>;
  readFile(path: string): Promise<string>;
}

export type OpenRepository = (folder: string) => IRepository;
