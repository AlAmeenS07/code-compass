export interface RepoFile {
  path: string;
  blobSha: string;
}

export interface Repository {
  clone(source: string): Promise<void>;
  headSha(): Promise<string>;
  branch(): Promise<string>;
  listFiles(): Promise<RepoFile[]>;
  readFile(path: string): Promise<string>;
}
