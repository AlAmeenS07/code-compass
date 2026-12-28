import { rm } from "node:fs/promises";
import { extname } from "node:path";
import { setImmediate as letOthersRun } from "node:timers/promises";
import type { JobPhase } from "@codecompass/shared";
import pLimit from "p-limit";
import { ChunkEnricher } from "../chunker/chunk-enricher.js";
import type { Chunker } from "../chunker/chunker.js";
import { type FileDoc, files } from "../models/file.js";
import { jobs } from "../models/job.js";
import { type ReferenceDoc, references } from "../models/reference.js";
import { type RepoDoc, repos } from "../models/repo.js";
import { type SymbolDoc, symbols } from "../models/symbol.js";
import type { Chunk, VectorStore } from "../retrieval/vector-store.js";
import { GitRepository } from "./git-repository.js";
import type { Indexer } from "./indexer.js";
import type { ReferenceFinder } from "./reference-finder.js";
import type { RepoFile, Repository } from "./repository.js";

const FILES_AT_ONCE = 8;
const CHUNKS_PER_BATCH = 8;
const BATCHES_AT_ONCE = 2;
const MAX_FILE_ERRORS = 50;
const MODULE_FOLDER = /(?:^|\/)(?:src|lib|packages\/[^/]+)\/(?!src\/|lib\/)([^/]+)\//;

interface ParsedFile {
  file: FileDoc;
  chunks: Chunk[];
  symbols: SymbolDoc[];
}

export class RepoIndexer implements Indexer {
  private readonly enricher = new ChunkEnricher();

  constructor(
    private readonly codeChunker: Chunker,
    private readonly textChunker: Chunker,
    private readonly referenceFinder: ReferenceFinder,
    private readonly store: VectorStore,
  ) {}

  async run(repo: RepoDoc, jobId: string): Promise<void> {
    try {
      await this.index(repo, jobId);
    } catch (error) {
      await this.fail(repo._id, jobId, this.messageOf(error));
    }
  }

  private async index(repo: RepoDoc, jobId: string): Promise<void> {
    const repoId = repo._id;
    await jobs.updateOne({ _id: jobId }, { $set: { status: "running", startedAt: new Date() } });
    await repos.updateOne({ _id: repoId }, { $set: { status: "indexing", updatedAt: new Date() } });

    await this.setPhase(jobId, "cloning");
    await this.removeData(repoId);
    const repository = await this.cloneFresh(repo);
    const commitSha = await repository.headSha();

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
          branch: await repository.branch(),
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

  private async cloneFresh({ source, localPath }: RepoDoc): Promise<Repository> {
    await rm(localPath, { recursive: true, force: true });
    const repository = new GitRepository(localPath);
    await repository.clone(source.type === "url" ? source.url : source.path);
    return repository;
  }

  private async parseFiles(
    repository: Repository,
    repoId: string,
    jobId: string,
    commitSha: string,
  ): Promise<ParsedFile[]> {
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

  private createFile({ path, blobSha }: RepoFile, repoId: string, commitSha: string): FileDoc {
    return {
      _id: `${repoId}:${path}`,
      repoId,
      path,
      language: extname(path).slice(1) as FileDoc["language"],
      module: MODULE_FOLDER.exec(path)?.[1] ?? "root",
      blobSha,
      content: "",
      lineCount: 0,
      commitSha,
      status: "indexed",
      skipReason: null,
    };
  }

  private async parseFile(repository: Repository, file: FileDoc): Promise<ParsedFile> {
    try {
      file.content = await repository.readFile(file.path);
      file.lineCount = file.content.split("\n").length;
      const chunker = this.isCode(file) ? this.codeChunker : this.textChunker;
      const drafts = await chunker.chunk(file.path, file.content);

      const chunks: Chunk[] = [];
      const found: SymbolDoc[] = [];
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
      const failed: FileDoc = { ...file, status: "error", skipReason: this.messageOf(error) };
      return { file: failed, chunks: [], symbols: [] };
    }
  }

  private async reportFile(jobId: string, { path, skipReason }: FileDoc): Promise<void> {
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
    parsed: ParsedFile[],
    knownSymbols: SymbolDoc[],
  ): Promise<ReferenceDoc[]> {
    const names = new Set(knownSymbols.map((symbol) => symbol.name));
    const found: ReferenceDoc[] = [];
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

  private isCode({ language }: FileDoc): boolean {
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
