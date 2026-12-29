import type { BaseLanguageModelInput } from "@langchain/core/language_models/base";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import {
  type AIMessageChunk,
  type BaseMessage,
  HumanMessage,
  SystemMessage,
  type ToolCall,
  ToolMessage,
} from "@langchain/core/messages";
import type { Runnable } from "@langchain/core/runnables";
import { z } from "zod";
import type {
  IAgent,
  IAgentAnswer,
  IToolTrace,
  OnProgress,
} from "../interfaces/agent/agent.interface.js";
import type { ICitationChecker } from "../interfaces/agent/citation-checker.interface.js";
import type {
  ISourceLines,
  ITool,
  IToolContext,
  IToolResult,
} from "../interfaces/agent/tool.interface.js";
import { AppError } from "../utils/app-error.js";
import { HttpStatus } from "../utils/http-status.js";
import { logger } from "../utils/logger.js";
import { FINAL_ANSWER_PROMPT, SYSTEM_PROMPT } from "./system-prompt.js";

const MAX_ROUNDS = 6;
const MAX_SUMMARY_CHARS = 200;

export class Agent implements IAgent {
  constructor(
    private readonly model: BaseChatModel,
    private readonly tools: ITool[],
    private readonly citationChecker: ICitationChecker,
    private readonly timeoutMs: number,
  ) {}

  async ask(
    question: string,
    repoId: string,
    signal?: AbortSignal,
    onProgress?: OnProgress,
  ): Promise<IAgentAnswer> {
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), this.timeoutMs);
    const stop = signal ? AbortSignal.any([signal, timeout.signal]) : timeout.signal;
    try {
      const answer = await this.runLoop(question, { repoId, signal: stop }, onProgress);
      return answer;
    } catch (error) {
      if (timeout.signal.aborted) throw this.timedOut();
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  private async runLoop(
    question: string,
    context: IToolContext,
    onProgress?: OnProgress,
  ): Promise<IAgentAnswer> {
    const { signal } = context;
    const modelWithTools = this.bindTools();
    const messages: BaseMessage[] = [new SystemMessage(SYSTEM_PROMPT), new HumanMessage(question)];
    const trace: IToolTrace[] = [];
    const seen: ISourceLines[] = [];

    for (let round = 1; round <= MAX_ROUNDS; round++) {
      const reply = await this.askModel(modelWithTools, messages, signal, onProgress);
      const toolCalls = reply.tool_calls ?? [];
      if (toolCalls.length === 0) return { ...this.citationChecker.check(reply.text, seen), trace };

      messages.push(reply);
      const calls = toolCalls.map((call) => this.callTool(call, context, onProgress));
      const outcomes = await Promise.all(calls);
      for (const { message, step, sources } of outcomes) {
        messages.push(message);
        trace.push(step);
        seen.push(...sources);
      }
    }

    messages.push(new HumanMessage(FINAL_ANSWER_PROMPT));
    const lastReply = await this.askModel(this.model, messages, signal, onProgress);
    return { ...this.citationChecker.check(lastReply.text, seen), trace };
  }

  private bindTools() {
    if (!this.model.bindTools) throw new Error("This chat model cannot use tools");
    return this.model.bindTools(
      this.tools.map(({ name, description, schema }) => ({ name, description, schema })),
    );
  }

  private async askModel(
    model: Runnable<BaseLanguageModelInput, AIMessageChunk>,
    messages: BaseMessage[],
    signal?: AbortSignal,
    onProgress?: OnProgress,
  ): Promise<AIMessageChunk> {
    try {
      const stream = await model.stream(messages, { signal });
      let reply: AIMessageChunk | undefined;
      for await (const chunk of stream) {
        if (chunk.text) onProgress?.({ type: "token", data: { text: chunk.text } });
        reply = reply ? reply.concat(chunk) : chunk;
      }
      if (!reply) throw new Error("The reply was empty");
      return reply;
    } catch (error) {
      signal?.throwIfAborted();
      const reason = error instanceof Error ? error.message : String(error);
      logger.error({ reason }, "Chat model failed");
      throw new AppError(
        HttpStatus.ServiceUnavailable,
        "MODEL_UNAVAILABLE",
        "The AI model is not available right now. Please try again later.",
      );
    }
  }

  private async callTool(call: ToolCall, context: IToolContext, onProgress?: OnProgress) {
    const startedAt = performance.now();
    const toolResult = await this.runTool(call, context);
    const durationMs = Math.round(performance.now() - startedAt);

    const { content, sources } = toolResult;
    const summary = this.summarize(toolResult);
    const step: IToolTrace = { tool: call.name, input: call.args, summary, durationMs };
    onProgress?.({ type: "tool", data: step });
    const message = new ToolMessage({ content, name: call.name, tool_call_id: call.id ?? "" });
    return { message, step, sources };
  }

  private async runTool({ name, args }: ToolCall, context: IToolContext): Promise<IToolResult> {
    const tool = this.tools.find((candidate) => candidate.name === name);
    if (!tool) return { content: `Unknown tool: ${name}`, sources: [] };
    try {
      const toolResult = await tool.run(args, context);
      return toolResult;
    } catch (error) {
      context.signal?.throwIfAborted();
      if (error instanceof z.ZodError)
        return { content: `Invalid input: ${z.prettifyError(error)}`, sources: [] };
      logger.error({ err: error, tool: name }, "Tool failed");
      return { content: "Tool failed", sources: [] };
    }
  }

  private summarize({ content, sources }: IToolResult): string {
    const ranges = sources.map(
      ({ file, startLine, endLine }) => `${file}:L${startLine}-L${endLine}`,
    );
    const text = ranges.length > 0 ? ranges.join(", ") : content;
    return text.slice(0, MAX_SUMMARY_CHARS);
  }

  private timedOut(): AppError {
    return new AppError(
      HttpStatus.GatewayTimeout,
      "AGENT_TIMEOUT",
      `No answer within ${this.timeoutMs / 1000} seconds`,
    );
  }
}
