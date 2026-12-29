import { rm } from "node:fs/promises";
import { extname } from "node:path";
import { setImmediate as letOthersRun } from "node:timers/promises";
import type { JobPhase, JobType } from "@codecompass/shared";
import pLimit from "p-limit";
import type { IChunkEnricher } from "../interfaces/chunker/chunk-enricher.interface.js";
import type { IChunker } from "../interfaces/chunker/chunker.interface.js";
import type { IIndexer } from "../interfaces/indexer/indexer.interface.js";
import type { IParsedFile } from "../interfaces/indexer/parsed-file.interface.js";
import type { IReferenceFinder } from "../interfaces/indexer/reference-finder.interface.js";
import type {
  IFileDiff,
  IRepoFile,
  IRepository,
  OpenRepository,
} from "../interfaces/indexer/repository.interface.js";
import type { IFileDoc } from "../interfaces/models/file.interface.js";
import type { IReferenceDoc } from "../interfaces/models/reference.interface.js";
import type { IRepoDoc } from "../interfaces/models/repo.interface.js";
import type { ISymbolDoc } from "../interfaces/models/symbol.interface.js";
import type { Chunk, IVectorStore } from "../interfaces/retrieval/vector-store.interface.js";
import { chunks as chunkCollection } from "../models/chunk.js";
import { files } from "../models/file.js";
import { jobs } from "../models/job.js";
import { references } from "../models/reference.js";
import { repos } from "../models/repo.js";
import { symbols } from "../models/symbol.js";
import { diffFiles } from "./diff-files.js";

const FILES_AT_ONCE = 8;
const CHUNKS_PER_BATCH = 8;
const BATCHES_AT_ONCE = 2;
const MAX_FILE_ERRORS = 50;
const MODULE_FOLDER = /(?:^|\/)(?:src|lib|packages\/[^/]+)\/(?!src\/|lib\/)([^/]+)\//;

export class RepoIndexer implements IIndexer {
  constructor(
    private readonly openRepository: OpenRepository,
    private readonly codeChunker: IChunker,
    private readonly textChunker: IChunker,
    private readonly enricher: IChunkEnricher,
    private readonly referenceFinder: IReferenceFinder,
    private readonly store: IVectorStore,
  ) {}

  async run(repo: IRepoDoc, jobId: string, type: JobType): Promise<void> {
    try {
      if (type === "index") {
        await repos.updateOne({ _id: repo._id }, { $set: { lastIndexedSha: null } });
        await this.remove(repo);
      }
      await this.index(repo, jobId, type);
    } catch (error) {
      if (type === "index") await this.removeData(repo._id);
      await this.fail(repo._id, jobId, this.messageOf(error));
    }
  }

  async remove({ _id, localPath }: IRepoDoc): Promise<void> {
    await this.removeData(_id);
    await rm(localPath, { recursive: true, force: true });
  }

  private async index(repo: IRepoDoc, jobId: string, type: JobType): Promise<void> {
    const repoId = repo._id;
    await jobs.updateOne({ _id: jobId }, { $set: { status: "running", startedAt: new Date() } });
    await repos.updateOne({ _id: repoId }, { $set: { status: "indexing", updatedAt: new Date() } });

    await this.setPhase(jobId, "cloning");
    const repository = this.openRepository(repo.localPath);
    if (type === "index") await repository.clone(this.addressOf(repo));
    else await repository.pull();
    const commitSha = await repository.headSha();
    const branch = await repository.branch();

    await this.setPhase(jobId, "parsing");
    const diff = await this.compareFiles(repository, repoId);
    await this.removeOldData(repoId, diff.unchanged);
    const changed = [...diff.added, ...diff.updated];
    const parsed = await this.parseFiles(repository, changed, repoId, jobId, commitSha);
    const chunks = parsed.flatMap((p) => p.chunks);
    const foundSymbols = parsed.flatMap((p) => p.symbols);

    await this.setPhase(jobId, "embedding");
    await this.embedChunks(chunks, jobId);

    await this.setPhase(jobId, "saving");
    if (foundSymbols.length > 0) await symbols.insertMany(foundSymbols);
    // Files go last: a saved file means that all its other data was saved too.
    if (parsed.length > 0) await files.insertMany(parsed.map((p) => p.file));
    await this.rebuildReferences(repoId);

    const stats = await this.countData(repoId);
    const result = this.countChanges(diff, parsed);
    const now = new Date();
    await repos.updateOne(
      { _id: repoId },
      {
        $set: {
          status: "ready",
          branch,
          lastIndexedSha: commitSha,
          stats,
          lastError: null,
          lastIndexedAt: now,
          updatedAt: now,
        },
      },
    );
    await jobs.updateOne(
      { _id: jobId },
      { $set: { status: "succeeded", phase: "done", result, finishedAt: now } },
    );
  }

  private addressOf({ source }: IRepoDoc): string {
    return source.type === "url" ? source.url : source.path;
  }

  private async compareFiles(repository: IRepository, repoId: string): Promise<IFileDiff> {
    const current = await repository.listFiles();
    const docs = await files
      .find({ repoId })
      .project<Omit<IFileDoc, "content">>({ content: 0 })
      .toArray();
    // A file that failed last time gets no fingerprint, so it is tried again.
    const saved = docs.map(({ path, blobSha, status }) => ({
      path,
      blobSha: status === "indexed" ? blobSha : "",
    }));
    return diffFiles(saved, current);
  }

  private async removeOldData(repoId: string, unchanged: IRepoFile[]): Promise<void> {
    const keep = unchanged.map(({ path }) => path);
    const filesWithChunks = await chunkCollection.distinct("file", { repoId });
    const kept = new Set(keep);
    for (const file of filesWithChunks)
      if (!kept.has(file)) await this.store.deleteByFile(repoId, file);
    await symbols.deleteMany({ repoId, file: { $nin: keep } });
    await files.deleteMany({ repoId, path: { $nin: keep } });
  }

  private async parseFiles(
    repository: IRepository,
    listed: IRepoFile[],
    repoId: string,
    jobId: string,
    commitSha: string,
  ): Promise<IParsedFile[]> {
    await jobs.updateOne({ _id: jobId }, { $set: { "progress.totalFiles": listed.length } });

    const limit = pLimit(FILES_AT_ONCE);
    return Promise.all(
      listed.map((entry) =>
        limit(async () => {
          const file = this.createFile(entry, repoId, commitSha);
          const parsed = await this.parseFile(repository, file);
          await this.reportFile(jobId, parsed.file);
          return parsed;
        }),
      ),
    );
  }

  private createFile({ path, blobSha }: IRepoFile, repoId: string, commitSha: string): IFileDoc {
    return {
      _id: `${repoId}:${path}`,
      repoId,
      path,
      language: extname(path).slice(1) as IFileDoc["language"],
      module: MODULE_FOLDER.exec(path)?.[1] ?? "root",
      blobSha,
      content: "",
      lineCount: 0,
      commitSha,
      status: "indexed",
      skipReason: null,
    };
  }

  private async parseFile(repository: IRepository, file: IFileDoc): Promise<IParsedFile> {
    try {
      file.content = await repository.readFile(file.path);
      file.lineCount = file.content.split("\n").length;
      const chunker = this.isCode(file) ? this.codeChunker : this.textChunker;
      const drafts = await chunker.chunk(file.path, file.content);

      const chunks: Chunk[] = [];
      const found: ISymbolDoc[] = [];
      for (const draft of drafts) {
        const { symbols: symbolDrafts, ...chunk } = this.enricher.enrich(file.path, draft);
        const { repoId, path, module, commitSha } = file;
        const chunkId = crypto.randomUUID();
        chunks.push({
          _id: chunkId,
          repoId,
          file: path,
          module,
          commitSha,
          ...chunk,
        });
        for (const symbol of symbolDrafts)
          found.push({ _id: crypto.randomUUID(), repoId, file: path, chunkId, ...symbol });
      }
      return { file, chunks, symbols: found };
    } catch (error) {
      const failed: IFileDoc = { ...file, status: "error", skipReason: this.messageOf(error) };
      return { file: failed, chunks: [], symbols: [] };
    }
  }

  private async reportFile(jobId: string, { path, skipReason }: IFileDoc): Promise<void> {
    const errors = skipReason ? [{ file: path, message: skipReason }] : [];
    await jobs.updateOne(
      { _id: jobId },
      {
        $inc: { "progress.processedFiles": 1 },
        $push: { fileErrors: { $each: errors, $slice: MAX_FILE_ERRORS } },
      },
    );
  }

  private async rebuildReferences(repoId: string): Promise<void> {
    const symbolNames = await symbols.distinct("name", { repoId });
    const names = new Set(symbolNames);
    const docs = await files.find({ repoId, status: "indexed" }).toArray();
    const found: IReferenceDoc[] = [];
    for (const file of docs) {
      if (!this.isCode(file)) continue;
      for (const draft of this.referenceFinder.find(file.path, file.content, names))
        found.push({ _id: crypto.randomUUID(), repoId, file: file.path, ...draft });
      await letOthersRun();
    }
    await references.deleteMany({ repoId });
    if (found.length > 0) await references.insertMany(found);
  }

  private async countData(repoId: string): Promise<IRepoDoc["stats"]> {
    const [fileCount, chunkCount, symbolCount] = await Promise.all([
      files.countDocuments({ repoId, status: "indexed" }),
      chunkCollection.countDocuments({ repoId }),
      symbols.countDocuments({ repoId }),
    ]);
    return { files: fileCount, chunks: chunkCount, symbols: symbolCount };
  }

  private countChanges(diff: IFileDiff, parsed: IParsedFile[]) {
    const failed = new Set(
      parsed.filter(({ file }) => file.status === "error").map(({ file }) => file.path),
    );
    const countIndexed = (list: IRepoFile[]): number =>
      list.filter(({ path }) => !failed.has(path)).length;
    return {
      added: countIndexed(diff.added),
      updated: countIndexed(diff.updated),
      deleted: diff.deleted.length,
      skipped: diff.unchanged.length + failed.size,
    };
  }

  private async embedChunks(chunks: Chunk[], jobId: string): Promise<void> {
    await jobs.updateOne({ _id: jobId }, { $set: { "progress.totalChunks": chunks.length } });

    const limit = pLimit(BATCHES_AT_ONCE);
    const stop = new AbortController();
    const work: Promise<void>[] = [];
    for (let i = 0; i < chunks.length; i += CHUNKS_PER_BATCH) {
      const batch = chunks.slice(i, i + CHUNKS_PER_BATCH);
      work.push(
        limit(async () => {
          if (stop.signal.aborted) return;
          await this.store.addChunks(batch, stop.signal);
          await jobs.updateOne(
            { _id: jobId },
            { $inc: { "progress.embeddedChunks": batch.length } },
          );
        }).catch((error: unknown) => stop.abort(error)),
      );
    }
    await Promise.all(work);
    stop.signal.throwIfAborted();
  }

  private async fail(repoId: string, jobId: string, message: string): Promise<void> {
    const now = new Date();
    await repos.updateOne(
      { _id: repoId },
      { $set: { status: "failed", lastError: message, updatedAt: now } },
    );
    await jobs.updateOne(
      { _id: jobId },
      { $set: { status: "failed", error: message, finishedAt: now } },
    );
  }

  private async removeData(repoId: string): Promise<void> {
    await this.store.deleteByRepo(repoId);
    await files.deleteMany({ repoId });
    await symbols.deleteMany({ repoId });
    await references.deleteMany({ repoId });
  }

  private async setPhase(jobId: string, phase: JobPhase): Promise<void> {
    await jobs.updateOne({ _id: jobId }, { $set: { phase } });
  }

  private isCode({ language }: IFileDoc): boolean {
    return language !== "md" && language !== "json";
  }

  private messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
