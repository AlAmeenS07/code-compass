import type { RepoResponse } from "@codecompass/shared";
import { render, screen } from "@testing-library/react";
import { describe, it, vi } from "vitest";
import { App } from "./App";
import { api } from "./services/api";

const repo: RepoResponse = {
  id: "repo-1",
  name: "p-limit",
  source: { type: "url", url: "https://github.com/sindresorhus/p-limit" },
  branch: "main",
  status: "ready",
  lastIndexedSha: "a8a6fbe",
  stats: { files: 10, chunks: 36, symbols: 24 },
  lastError: null,
  createdAt: "2026-12-29T07:55:14.431Z",
  lastIndexedAt: "2026-12-29T07:55:57.919Z",
};

describe("App", () => {
  it("opens on the list of repositories", async () => {
    vi.spyOn(api, "get").mockResolvedValue({ data: [repo] });

    render(<App />);

    await screen.findByRole("heading", { name: "p-limit" });
    screen.getByRole("link", { name: "Chat" });
  });
});
