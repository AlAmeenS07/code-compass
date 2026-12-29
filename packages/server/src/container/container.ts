import { AstChunker } from "../chunker/ast-chunker.js";
import { ChunkEnricher } from "../chunker/chunk-enricher.js";
import type { IChunkEnricher, IChunker } from "../chunker/chunker.js";
import { TextChunker } from "../chunker/text-chunker.js";
import { env } from "../config/env.js";
import type { IJobController, IRepoController } from "../controllers/interfaces.js";
import { JobController } from "../controllers/job-controller.js";
import { RepoController } from "../controllers/repo-controller.js";
import { AstReferenceFinder } from "../indexer/ast-reference-finder.js";
import type { IEmbedder } from "../indexer/embedder.js";
import { GitRepository } from "../indexer/git-repository.js";
import type { IIndexer } from "../indexer/indexer.js";
import { OllamaEmbedder } from "../indexer/ollama-embedder.js";
import type { IReferenceFinder } from "../indexer/reference-finder.js";
import { RepoIndexer } from "../indexer/repo-indexer.js";
import type { OpenRepository } from "../indexer/repository.js";
import { MongoVectorStore } from "../retrieval/mongo-vector-store.js";
import type { IVectorStore } from "../retrieval/vector-store.js";
import type { IJobService, IRepoService } from "../services/interfaces.js";
import { JobService } from "../services/job-service.js";
import { RepoService } from "../services/repo-service.js";

const openRepository: OpenRepository = (folder) => new GitRepository(folder);
const codeChunker: IChunker = new AstChunker();
const textChunker: IChunker = new TextChunker();
const enricher: IChunkEnricher = new ChunkEnricher();
const referenceFinder: IReferenceFinder = new AstReferenceFinder();
const embedder: IEmbedder = new OllamaEmbedder(
  env.OLLAMA_URL,
  env.EMBEDDING_MODEL,
  env.EMBEDDING_DIMS,
);
const vectorStore: IVectorStore = new MongoVectorStore(embedder);

const indexer: IIndexer = new RepoIndexer(
  openRepository,
  codeChunker,
  textChunker,
  enricher,
  referenceFinder,
  vectorStore,
);

export const jobService: IJobService = new JobService();
const repoService: IRepoService = new RepoService(jobService, indexer, embedder.info);

export const jobController: IJobController = new JobController(jobService);
export const repoController: IRepoController = new RepoController(repoService);
