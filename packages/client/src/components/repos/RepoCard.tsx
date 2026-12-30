import type { RepoResponse, RepoStatus } from "@codecompass/shared";
import { Link } from "react-router";
import { isBusy } from "../../hooks/useRepos";
import { buttonStyle } from "../ui/Button";
import { JobProgress } from "./JobProgress";

const statusColors: Record<RepoStatus, string> = {
  pending: "text-attention",
  indexing: "text-attention",
  ready: "text-success",
  failed: "text-danger",
};

export function RepoCard({ repo, jobId }: { repo: RepoResponse; jobId?: string }) {
  const { name, source, status, stats, lastError, lastIndexedAt } = repo;

  return (
    <li className="flex items-start justify-between gap-4 p-4">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-accent">{name}</h2>
          <span
            className={`rounded-full border px-2 text-xs font-medium leading-5 ${statusColors[status]}`}
          >
            {status}
          </span>
        </div>
        <p className="truncate text-muted">{source.type === "url" ? source.url : source.path}</p>
        <p className="text-xs text-muted">
          {stats.files} files · {stats.chunks} chunks · {stats.symbols} symbols
          {lastIndexedAt && ` · Indexed on ${new Date(lastIndexedAt).toLocaleDateString()}`}
        </p>
        {jobId && isBusy(repo) && <JobProgress jobId={jobId} />}
        {status === "failed" && lastError && <p className="text-danger">{lastError}</p>}
      </div>
      {status === "ready" && (
        <Link to={`/repos/${repo.id}/chat`} className={buttonStyle}>
          Chat
        </Link>
      )}
    </li>
  );
}
