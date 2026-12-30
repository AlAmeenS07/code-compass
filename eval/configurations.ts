import { Agent } from "../packages/server/src/agent/agent.js";
import { createChatModel } from "../packages/server/src/agent/chat-model.js";
import { CitationChecker } from "../packages/server/src/agent/citation-checker.js";
import { FindReferencesTool } from "../packages/server/src/agent/tools/find-references-tool.js";
import { GetSymbolTool } from "../packages/server/src/agent/tools/get-symbol-tool.js";
import { GitHistoryTool } from "../packages/server/src/agent/tools/git-history-tool.js";
import { ReadFileTool } from "../packages/server/src/agent/tools/read-file-tool.js";
import { SearchCodeTool } from "../packages/server/src/agent/tools/search-code-tool.js";
import { AstChunker } from "../packages/server/src/chunker/ast-chunker.js";
import { ChunkEnricher } from "../packages/server/src/chunker/chunk-enricher.js";
import { TextChunker } from "../packages/server/src/chunker/text-chunker.js";
import { env } from "../packages/server/src/config/env.js";
import { AstReferenceFinder } from "../packages/server/src/indexer/ast-reference-finder.js";
import { GitRepository } from "../packages/server/src/indexer/git-repository.js";
import { OllamaEmbedder } from "../packages/server/src/indexer/ollama-embedder.js";
import { RepoIndexer } from "../packages/server/src/indexer/repo-indexer.js";
import type { IAgent } from "../packages/server/src/interfaces/agent/agent.interface.js";
import type { IChunker } from "../packages/server/src/interfaces/chunker/chunker.interface.js";
import type { OpenRepository } from "../packages/server/src/interfaces/indexer/repository.interface.js";
import type { IRetriever } from "../packages/server/src/interfaces/retrieval/retriever.interface.js";
import type { ITextSearch } from "../packages/server/src/interfaces/retrieval/text-search.interface.js";
import type { IRepoService } from "../packages/server/src/interfaces/services/repo-service.interface.js";
import { HybridRetriever } from "../packages/server/src/retrieval/hybrid-retriever.js";
import { MongoTextSearch } from "../packages/server/src/retrieval/mongo-text-search.js";
import { MongoVectorStore } from "../packages/server/src/retrieval/mongo-vector-store.js";
import { RerankingRetriever } from "../packages/server/src/retrieval/reranking-retriever.js";
import { JobService } from "../packages/server/src/services/job-service.js";
import { RepoService } from "../packages/server/src/services/repo-service.js";
import { NaiveChunker } from "./naive-chunker.js";

export type IndexName = "naive" | "ast";

export type Configuration = {
  name: string;
  index: IndexName;
  retriever: IRetriever;
  agent: IAgent;
};

const openRepository: OpenRepository = (folder) => new GitRepository(folder);
const embedder = new OllamaEmbedder(env.OLLAMA_URL, env.EMBEDDING_MODEL, env.EMBEDDING_DIMS);
const vectorStore = new MongoVectorStore(embedder);
const chatModel = createChatModel(env);
const naiveChunker = new NaiveChunker();

// Without a word search, the hybrid search only searches by meaning.
const noTextSearch: ITextSearch = { search: async () => [] };
const byMeaning = new HybridRetriever(vectorStore, noTextSearch);
const hybrid = new HybridRetriever(vectorStore, new MongoTextSearch());

export const jobService = new JobService();

export const repoServices: Record<IndexName, IRepoService> = {
  naive: createRepoService(naiveChunker, naiveChunker),
  ast: createRepoService(new AstChunker(), new TextChunker()),
};

export const configurations: Configuration[] = [
  createConfiguration("naive", "naive", byMeaning),
  createConfiguration("ast", "ast", byMeaning),
  createConfiguration("ast-hybrid-rerank", "ast", new RerankingRetriever(hybrid, chatModel)),
];

function createRepoService(codeChunker: IChunker, textChunker: IChunker): IRepoService {
  const indexer = new RepoIndexer(
    openRepository,
    codeChunker,
    textChunker,
    new ChunkEnricher(),
    new AstReferenceFinder(),
    vectorStore,
  );
  return new RepoService(jobService, indexer, embedder.info);
}

function createConfiguration(name: string, index: IndexName, retriever: IRetriever): Configuration {
  const tools = [
    new SearchCodeTool(retriever),
    new GetSymbolTool(),
    new FindReferencesTool(),
    new ReadFileTool(),
    new GitHistoryTool(openRepository),
  ];
  const agent = new Agent(chatModel, tools, new CitationChecker(), env.AGENT_TIMEOUT_MS);
  return { name, index, retriever, agent };
}
