import { rm } from "node:fs/promises";
import { extname } from "node:path";
import { setImmediate as letOthersRun } from "node:timers/promises";
import type { JobPhase } from "@codecompass/shared";
import pLimit from "p-limit";
import type { IChunkEnricher } from "../interfaces/chunker/chunk-enricher.interface.js";
import type { IChunker } from "../interfaces/chunker/chunker.interface.js";
import type { IIndexer } from "../interfaces/indexer/indexer.interface.js";
import type { IParsedFile } from "../interfaces/indexer/parsed-file.interface.js";
import type { IReferenceFinder } from "../interfaces/indexer/reference-finder.interface.js";
import type {
  IRepoFile,
  IRepository,
  OpenRepository,
} from "../interfaces/indexer/repository.interface.js";
import type { IFileDoc } from "../interfaces/models/file.interface.js";
import type { IReferenceDoc } from "../interfaces/models/reference.interface.js";
import type { IRepoDoc } from "../interfaces/models/repo.interface.js";
import type { ISymbolDoc } from "../interfaces/models/symbol.interface.js";
import type { Chunk, IVectorStore } from "../interfaces/retrieval/vector-store.interface.js";
import { files } from "../models/file.js";
import { jobs } from "../models/job.js";
import { references } from "../models/reference.js";
import { repos } from "../models/repo.js";
import { symbols } from "../models/symbol.js";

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

  async run(repo: IRepoDoc, jobId: string): Promise<void> {
    try {
      await this.index(repo, jobId);
    } catch (error) {
      await this.fail(repo._id, jobId, this.messageOf(error));
    }
  }

  private async index(repo: IRepoDoc, jobId: string): Promise<void> {
    const repoId = repo._id;
    await jobs.updateOne({ _id: jobId }, { $set: { status: "running", startedAt: new Date() } });
    await repos.updateOne({ _id: repoId }, { $set: { status: "indexing", updatedAt: new Date() } });

    await this.setPhase(jobId, "cloning");
    await this.removeData(repoId);
    const repository = await this.cloneFresh(repo);
    const commitSha = await repository.headSha();
    const branch = await repository.branch();

    await this.setPhase(jobId, "parsing");
    const parsed = await this.parseFiles(repository, repoId, jobId, commitSha);
    const chunks = parsed.flatMap((p) => p.chunks);
    const foundSymbols = parsed.flatMap((p) => p.symbols);
    const foundReferences = await this.findReferences(parsed, foundSymbols);

    await this.setPhase(jobId, "embedding");
    await this.embedChunks(chunks, jobId);

    await this.setPhase(jobId, "saving");
    if (parsed.length > 0) await files.insertMany(parsed.map((p) => p.file));
    if (foundSymbols.length > 0) await symbols.insertMany(foundSymbols);
    if (foundReferences.length > 0) await references.insertMany(foundReferences);

    const indexed = parsed.filter((p) => p.file.status === "indexed").length;
    const now = new Date();
    await repos.updateOne(
      { _id: repoId },
      {
        $set: {
          status: "ready",
          branch,
          lastIndexedSha: commitSha,
          stats: { files: indexed, chunks: chunks.length, symbols: foundSymbols.length },
          lastError: null,
          lastIndexedAt: now,
          updatedAt: now,
        },
      },
    );
    const result = { added: indexed, updated: 0, deleted: 0, skipped: parsed.length - indexed };
    await jobs.updateOne(
      { _id: jobId },
      { $set: { status: "succeeded", phase: "done", result, finishedAt: now } },
    );
  }

  private async cloneFresh({ source, localPath }: IRepoDoc): Promise<IRepository> {
    await rm(localPath, { recursive: true, force: true });
    const repository = this.openRepository(localPath);
    await repository.clone(source.type === "url" ? source.url : source.path);
    return repository;
  }

  private async parseFiles(
    repository: IRepository,
    repoId: string,
    jobId: string,
    commitSha: string,
  ): Promise<IParsedFile[]> {
    const listed = await repository.listFiles();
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
        const pathPrefixes = this.foldersOf(path);
        chunks.push({
          _id: chunkId,
          repoId,
          file: path,
          module,
          pathPrefixes,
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

  private async findReferences(
    parsed: IParsedFile[],
    knownSymbols: ISymbolDoc[],
  ): Promise<IReferenceDoc[]> {
    const names = new Set(knownSymbols.map((symbol) => symbol.name));
    const found: IReferenceDoc[] = [];
    for (const { file } of parsed) {
      if (file.status !== "indexed" || !this.isCode(file)) continue;
      for (const draft of this.referenceFinder.find(file.path, file.content, names))
        found.push({ _id: crypto.randomUUID(), repoId: file.repoId, file: file.path, ...draft });
      await letOthersRun();
    }
    return found;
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
    await this.removeData(repoId);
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

  private foldersOf(path: string): string[] {
    const folders = path.split("/").slice(0, -1);
    return folders.map((_, i) => folders.slice(0, i + 1).join("/"));
  }

  private messageOf(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
