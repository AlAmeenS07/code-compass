import { Agent } from "../agent/agent.js";
import { createChatModel } from "../agent/chat-model.js";
import { CitationChecker } from "../agent/citation-checker.js";
import { FindReferencesTool } from "../agent/tools/find-references-tool.js";
import { GetSymbolTool } from "../agent/tools/get-symbol-tool.js";
import { GitHistoryTool } from "../agent/tools/git-history-tool.js";
import { ReadFileTool } from "../agent/tools/read-file-tool.js";
import { SearchCodeTool } from "../agent/tools/search-code-tool.js";
import { AstChunker } from "../chunker/ast-chunker.js";
import { ChunkEnricher } from "../chunker/chunk-enricher.js";
import { TextChunker } from "../chunker/text-chunker.js";
import { env } from "../config/env.js";
import { AskController } from "../controllers/ask-controller.js";
import { JobController } from "../controllers/job-controller.js";
import { RepoController } from "../controllers/repo-controller.js";
import { AstReferenceFinder } from "../indexer/ast-reference-finder.js";
import { GitRepository } from "../indexer/git-repository.js";
import { OllamaEmbedder } from "../indexer/ollama-embedder.js";
import { RepoIndexer } from "../indexer/repo-indexer.js";
import type { IAgent } from "../interfaces/agent/agent.interface.js";
import type { ICitationChecker } from "../interfaces/agent/citation-checker.interface.js";
import type { ITool } from "../interfaces/agent/tool.interface.js";
import type { IChunkEnricher } from "../interfaces/chunker/chunk-enricher.interface.js";
import type { IChunker } from "../interfaces/chunker/chunker.interface.js";
import type { IAskController } from "../interfaces/controllers/ask-controller.interface.js";
import type { IJobController } from "../interfaces/controllers/job-controller.interface.js";
import type { IRepoController } from "../interfaces/controllers/repo-controller.interface.js";
import type { IEmbedder } from "../interfaces/indexer/embedder.interface.js";
import type { IIndexer } from "../interfaces/indexer/indexer.interface.js";
import type { IReferenceFinder } from "../interfaces/indexer/reference-finder.interface.js";
import type { OpenRepository } from "../interfaces/indexer/repository.interface.js";
import type { IRetriever } from "../interfaces/retrieval/retriever.interface.js";
import type { ITextSearch } from "../interfaces/retrieval/text-search.interface.js";
import type { IVectorStore } from "../interfaces/retrieval/vector-store.interface.js";
import type { IAskService } from "../interfaces/services/ask-service.interface.js";
import type { IJobService } from "../interfaces/services/job-service.interface.js";
import type { IRepoService } from "../interfaces/services/repo-service.interface.js";
import { HybridRetriever } from "../retrieval/hybrid-retriever.js";
import { MongoTextSearch } from "../retrieval/mongo-text-search.js";
import { MongoVectorStore } from "../retrieval/mongo-vector-store.js";
import { RerankingRetriever } from "../retrieval/reranking-retriever.js";
import { AskService } from "../services/ask-service.js";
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
const textSearch: ITextSearch = new MongoTextSearch();
const chatModel = createChatModel(env);
const hybridRetriever: IRetriever = new HybridRetriever(vectorStore, textSearch);
const retriever: IRetriever = env.RERANK
  ? new RerankingRetriever(hybridRetriever, chatModel)
  : hybridRetriever;

const indexer: IIndexer = new RepoIndexer(
  openRepository,
  codeChunker,
  textChunker,
  enricher,
  referenceFinder,
  vectorStore,
);

const tools: ITool[] = [
  new SearchCodeTool(retriever),
  new GetSymbolTool(),
  new FindReferencesTool(),
  new ReadFileTool(),
  new GitHistoryTool(openRepository),
];
const citationChecker: ICitationChecker = new CitationChecker();
const agent: IAgent = new Agent(chatModel, tools, citationChecker, env.AGENT_TIMEOUT_MS);

export const jobService: IJobService = new JobService();
const repoService: IRepoService = new RepoService(jobService, indexer, embedder.info);
const askService: IAskService = new AskService(agent);

export const jobController: IJobController = new JobController(jobService);
export const repoController: IRepoController = new RepoController(repoService);
export const askController: IAskController = new AskController(askService);
