import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { ChatGoogle } from "@langchain/google/node";
import { ChatOllama } from "@langchain/ollama";
import type { Env } from "../config/env.js";

export function createChatModel(env: Env): BaseChatModel {
  const model = env.CHAT_MODEL;
  if (env.CHAT_PROVIDER === "ollama") return new ChatOllama({ model, baseUrl: env.OLLAMA_URL });
  return new ChatGoogle({ model, apiKey: env.GEMINI_API_KEY, maxRetries: 2 });
}
