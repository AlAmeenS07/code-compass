import { OllamaEmbeddings } from "@langchain/ollama";
import type { IEmbedder } from "../interfaces/indexer/embedder.interface.js";

export class OllamaEmbedder implements IEmbedder {
  readonly info: IEmbedder["info"];
  private readonly client: OllamaEmbeddings;

  constructor(
    private readonly url: string,
    model: string,
    dims: number,
  ) {
    this.info = { provider: "ollama", model, dims };
    this.client = new OllamaEmbeddings({ baseUrl: url, model, truncate: true, maxRetries: 2 });
  }

  embedDocuments(texts: string[]): Promise<number[][]> {
    return this.embed(texts.map((text) => `search_document: ${text}`));
  }

  async embedQuery(text: string): Promise<number[]> {
    const [vector] = await this.embed([`search_query: ${text}`]);
    if (!vector) throw new Error("Ollama returned no vector for the question");
    return vector;
  }

  private async embed(texts: string[]): Promise<number[][]> {
    const { model, dims } = this.info;
    const vectors = await this.client.embedDocuments(texts).catch((error: Error) => {
      throw new Error(`Ollama failed (${model} at ${this.url}): ${error.message}`, {
        cause: error,
      });
    });

    const wrong = vectors.find((vector) => vector.length !== dims);
    if (wrong) {
      throw new Error(`${model} returned ${wrong.length} numbers, but EMBEDDING_DIMS is ${dims}`);
    }
    return vectors;
  }
}
