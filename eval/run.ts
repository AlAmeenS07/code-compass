import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "zod";
import { ensureIndexes } from "../packages/server/src/db/indexes.js";
import { closeMongo, connectToMongo } from "../packages/server/src/db/mongo.js";
import { type Configuration, configurations } from "./configurations.js";
import { prepareIndexes } from "./prepare.js";
import { buildTable, isHit, isPassed, type Question, type Result } from "./score.js";

const QUESTIONS_FILE = "eval/questions.yaml";
const RESULTS_FILE = "eval/results.json";
const RESULTS_PER_SEARCH = 5;
const MAX_FAILURES_IN_A_ROW = 3;

const questionsSchema = z.object({
  repo: z.url(),
  commit: z.string(),
  questions: z.array(
    z.object({
      q: z.string(),
      expectFiles: z.array(z.string()).min(1),
      expectSymbols: z.array(z.string()).min(1),
    }),
  ),
});

async function main(): Promise<void> {
  const { repo, commit, questions } = questionsSchema.parse(
    parse(readFileSync(QUESTIONS_FILE, "utf8")),
  );
  // "npm run eval -- 1" asks only the first question.
  const limit = z.coerce.number().int().positive().default(questions.length).parse(process.argv[2]);
  const results: Result[] = existsSync(RESULTS_FILE)
    ? JSON.parse(readFileSync(RESULTS_FILE, "utf8"))
    : [];

  await connectToMongo();
  await ensureIndexes();
  const repoIds = await prepareIndexes(repo, commit);
  await askAll(questions.slice(0, limit), results, repoIds);

  const names = configurations.map(({ name }) => name);
  console.log(`\n${buildTable(names, questions, results)}`);
}

async function askAll(
  questions: Question[],
  results: Result[],
  repoIds: Record<Configuration["index"], string>,
): Promise<void> {
  let failures = 0;
  for (const question of questions) {
    for (const configuration of configurations) {
      const { name, index } = configuration;
      if (results.some((r) => r.configuration === name && r.q === question.q)) continue;
      try {
        const result = await ask(question, configuration, repoIds[index]);
        // Saved after every answer, so a stopped run can continue later.
        results.push(result);
        writeFileSync(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
        failures = 0;
        const mark = isPassed(question, result) ? "passed" : "failed";
        console.log(`${name}: ${mark}, hit@5 ${isHit(question, result)} | ${question.q}`);
      } catch (error) {
        // An error is not a wrong answer: the question stays open for the next run.
        console.error(`${name}: no answer (${(error as Error).message}) | ${question.q}`);
        failures++;
        if (failures === MAX_FAILURES_IN_A_ROW) {
          console.error("Stopped after 3 failures in a row. Run it again later to continue.");
          return;
        }
      }
    }
  }
}

async function ask(
  { q }: Question,
  { name, retriever, agent }: Configuration,
  repoId: string,
): Promise<Result> {
  const found = await retriever.retrieve(q, RESULTS_PER_SEARCH, { repoId });

  let rawAnswer = "";
  const startedAt = performance.now();
  const { answer, citations, trace } = await agent.ask(q, repoId, undefined, (event) => {
    // Text before a tool call is not part of the final answer.
    if (event.type === "tool") rawAnswer = "";
    else rawAnswer += event.data.text;
  });
  const latencyMs = Math.round(performance.now() - startedAt);

  return {
    configuration: name,
    q,
    foundFiles: found.map(({ file }) => file),
    rawAnswer,
    answer,
    citations,
    latencyMs,
    toolCalls: trace.length,
  };
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(closeMongo);
