import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { simpleGit } from "simple-git";
import { env } from "../packages/server/src/config/env.js";
import { db } from "../packages/server/src/db/mongo.js";
import { repos } from "../packages/server/src/models/repo.js";
import { type IndexName, jobService, repoServices } from "./configurations.js";

const EVAL_DATABASE = "codecompass_eval";

/** Indexes the pinned commit once for each index, and returns the repository IDs. */
export async function prepareIndexes(
  url: string,
  commit: string,
): Promise<Record<IndexName, string>> {
  if (db.databaseName !== EVAL_DATABASE)
    throw new Error(
      `The evaluation must use the ${EVAL_DATABASE} database, not ${db.databaseName}`,
    );

  // A run that was stopped in the middle leaves unfinished jobs behind.
  await jobService.failUnfinished();
  const naive = await prepareIndex("naive", url, commit);
  const ast = await prepareIndex("ast", url, commit);
  return { naive, ast };
}

async function prepareIndex(name: IndexName, url: string, commit: string): Promise<string> {
  const folder = resolve(env.DATA_DIR, "sources", name);
  const existing = await repos.findOne({ sourceKey: folder });
  if (existing?.status === "ready" && existing.lastIndexedSha === commit) return existing._id;

  await checkout(folder, url, commit);
  const repoService = repoServices[name];
  if (existing) await repoService.remove(existing._id);
  const { repoId, jobId } = await repoService.add({ path: folder });
  await finishJob(name, jobId);
  return repoId;
}

async function checkout(folder: string, url: string, commit: string): Promise<void> {
  if (!existsSync(folder)) await simpleGit({ config: ["core.autocrlf=false"] }).clone(url, folder);
  await simpleGit(folder).checkout(commit);
}

async function finishJob(name: IndexName, jobId: string): Promise<void> {
  while (true) {
    const job = await jobService.getById(jobId);
    if (job.status === "succeeded") return;
    if (job.status === "failed") throw new Error(`Indexing "${name}" failed: ${job.error}`);
    const { embeddedChunks, totalChunks } = job.progress;
    console.log(`Indexing "${name}": ${job.phase ?? "waiting"} ${embeddedChunks}/${totalChunks}`);
    await wait(5000);
  }
}
