import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { simpleGit } from "simple-git";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GitRepository } from "./git-repository.js";

describe("GitRepository", () => {
  let root: string;

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), "codecompass-"));
  });

  afterAll(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("clones a repo, lists the files we index and reads them", async () => {
    const original = join(root, "original");
    await mkdir(join(original, "src"), { recursive: true });
    await writeFile(join(original, "README.md"), "# Demo");
    await writeFile(join(original, "src/app.ts"), "const a = 1;");
    await writeFile(join(original, "logo.png"), "image");
    const git = simpleGit(original, {
      config: ["user.name=Test", "user.email=test@example.com"],
    });
    await git.init();
    await git.add(".");
    await git.commit("first commit");

    const repo = new GitRepository(join(root, "clone"));
    await repo.clone(original);
    const files = await repo.listFiles();

    expect(files.map((f) => f.path)).toEqual(["README.md", "src/app.ts"]);
    expect(await repo.readFile("src/app.ts")).toBe("const a = 1;");
  });
});
