import { AstChunker } from "../chunker/ast-chunker.js";
import { ChunkEnricher } from "../chunker/chunk-enricher.js";
import { TextChunker } from "../chunker/text-chunker.js";
import { env } from "../config/env.js";
import { JobController } from "../controllers/job-controller.js";
import { RepoController } from "../controllers/repo-controller.js";
import { AstReferenceFinder } from "../indexer/ast-reference-finder.js";
import { GitRepository } from "../indexer/git-repository.js";
import { OllamaEmbedder } from "../indexer/ollama-embedder.js";
import { RepoIndexer } from "../indexer/repo-indexer.js";
import type { IChunkEnricher } from "../interfaces/chunker/chunk-enricher.interface.js";
import type { IChunker } from "../interfaces/chunker/chunker.interface.js";
import type { IJobController } from "../interfaces/controllers/job-controller.interface.js";
import type { IRepoController } from "../interfaces/controllers/repo-controller.interface.js";
import type { IEmbedder } from "../interfaces/indexer/embedder.interface.js";
import type { IIndexer } from "../interfaces/indexer/indexer.interface.js";
import type { IReferenceFinder } from "../interfaces/indexer/reference-finder.interface.js";
import type { OpenRepository } from "../interfaces/indexer/repository.interface.js";
import type { IVectorStore } from "../interfaces/retrieval/vector-store.interface.js";
import type { IJobService } from "../interfaces/services/job-service.interface.js";
import type { IRepoService } from "../interfaces/services/repo-service.interface.js";
import { MongoVectorStore } from "../retrieval/mongo-vector-store.js";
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
