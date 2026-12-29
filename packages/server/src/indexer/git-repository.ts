import { readFile as readFromDisk } from "node:fs/promises";
import { join } from "node:path";
import { type SimpleGit, simpleGit } from "simple-git";
import type { ILineRange } from "../interfaces/chunker/line-range.interface.js";
import type { IRepoFile, IRepository } from "../interfaces/indexer/repository.interface.js";

const CLONE_TIMEOUT_MS = 60_000;
const MAX_COMMITS = 10;
const MAX_BYTES = 1_000_000;
const WANTED = /\.(ts|tsx|js|jsx|md)$|(^|\/)package\.json$/;
const IGNORED = /(^|\/)(node_modules|dist|build|coverage)\/|\.min\.js$/;

export class GitRepository implements IRepository {
  constructor(private readonly folder: string) {}

  async clone(source: string): Promise<void> {
    const git = simpleGit({
      timeout: { block: CLONE_TIMEOUT_MS },
      config: ["core.autocrlf=false", "core.longpaths=true"],
    });
    await git.clone(source, this.folder, ["--progress"]);
  }

  headSha(): Promise<string> {
    return this.git.revparse(["HEAD"]);
  }

  branch(): Promise<string> {
    return this.git.revparse(["--abbrev-ref", "HEAD"]);
  }

  async listFiles(): Promise<IRepoFile[]> {
    const output = await this.git.raw(["ls-tree", "-r", "-l", "-z", "HEAD"]);
    return output.split("\0").flatMap((row) => this.parseRow(row));
  }

  readFile(path: string): Promise<string> {
    return readFromDisk(join(this.folder, path), "utf8");
  }

  async history(path: string, lines?: ILineRange): Promise<string> {
    const target = lines
      ? ["--no-patch", `-L${lines.startLine},${lines.endLine}:${path}`]
      : ["--", path];
    const format = ["--date=short", "--format=%h | %ad | %an | %s"];
    const output = await this.git.raw(["log", `-${MAX_COMMITS}`, ...format, ...target]);
    return output.trim();
  }

  private get git(): SimpleGit {
    return simpleGit(this.folder);
  }

  private parseRow(row: string): IRepoFile[] {
    const [info = "", path = ""] = row.split("\t");
    const [mode = "", , blobSha = "", size = ""] = info.split(/ +/);
    const isRegularFile = mode.startsWith("100");
    return isRegularFile && this.shouldIndex(path, Number(size)) ? [{ path, blobSha }] : [];
  }

  private shouldIndex(path: string, size: number): boolean {
    return size <= MAX_BYTES && WANTED.test(path) && !IGNORED.test(path);
  }
}
