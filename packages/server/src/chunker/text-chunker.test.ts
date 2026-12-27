import { describe, expect, it } from "vitest";
import { TextChunker } from "./text-chunker.js";

const chunker = new TextChunker();

describe("TextChunker", () => {
  it("cuts a long Markdown file at its headings", async () => {
    const paragraph = Array(30).fill("Some text that explains how this project works.").join("\n");
    const text = `# Intro\n\n${paragraph}\n\n## Install\n\n${paragraph}\n\n## Usage\n\n${paragraph}\n`;
    const chunks = await chunker.chunk("README.md", text);

    expect(chunks.map((c) => [c.kind, c.content.split("\n")[0], c.startLine, c.endLine])).toEqual([
      ["markdown", "# Intro", 1, 32],
      ["markdown", "## Install", 34, 65],
      ["markdown", "## Usage", 67, 98],
    ]);
  });

  it("gives repeated text its own line numbers", async () => {
    const notes = `## Notes\n\n${Array(30).fill("Some text that explains how this project works.").join("\n")}`;
    const chunks = await chunker.chunk("README.md", `# Intro\n\n${notes}\n\n${notes}\n`);

    expect(chunks.map((c) => [c.startLine, c.endLine])).toEqual([
      [1, 34],
      [36, 67],
    ]);
  });

  it("keeps a small package.json as one chunk", async () => {
    const text = '{\n  "name": "demo",\n  "version": "1.0.0"\n}';
    const chunks = await chunker.chunk("package.json", text);

    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toMatchObject({ kind: "json", content: text, startLine: 1, endLine: 4 });
  });
});
