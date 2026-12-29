import type { AskRequest, AskResponse } from "@codecompass/shared";
import type { IAgent, OnProgress } from "../interfaces/agent/agent.interface.js";
import type { IAskService } from "../interfaces/services/ask-service.interface.js";
import { repos } from "../models/repo.js";
import { AppError } from "../utils/app-error.js";
import { HttpStatus } from "../utils/http-status.js";

export class AskService implements IAskService {
  constructor(private readonly agent: IAgent) {}

  async ask(
    { repoId, question }: AskRequest,
    signal: AbortSignal,
    onProgress?: OnProgress,
  ): Promise<AskResponse> {
    await this.checkRepo(repoId);
    const answer = await this.agent.ask(question, repoId, signal, onProgress);
    return answer;
  }

  private async checkRepo(repoId: string): Promise<void> {
    const repo = await repos.findOne({ _id: repoId });
    if (!repo)
      throw new AppError(HttpStatus.NotFound, "REPO_NOT_FOUND", "No repository with this ID");
    if (repo.status !== "ready")
      throw new AppError(
        HttpStatus.Conflict,
        "REPO_NOT_READY",
        `This repository is not ready (status: ${repo.status})`,
      );
  }
}
