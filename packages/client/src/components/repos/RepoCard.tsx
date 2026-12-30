import type { AddRepoResponse, RepoResponse, RepoStatus } from "@codecompass/shared";
import { Link } from "react-router";
import { isBusy, useDeleteRepo, useSyncRepo } from "../../hooks/useRepos";
import { Button, buttonStyle } from "../ui/Button";
import { JobProgress } from "./JobProgress";

const statusColors: Record<RepoStatus, string> = {
  pending: "text-attention",
  indexing: "text-attention",
  ready: "text-success",
  failed: "text-danger",
};

type RepoCardProps = {
  repo: RepoResponse;
  jobId?: string;
  onSyncStarted: (started: AddRepoResponse) => void;
};

export function RepoCard({ repo, jobId, onSyncStarted }: RepoCardProps) {
  const { name, source, status, stats, lastError, lastIndexedAt } = repo;
  const sync = useSyncRepo();
  const remove = useDeleteRepo();
  const isLocked = isBusy(repo) || sync.isPending || remove.isPending;
  const actionError = sync.error ?? remove.error;

  const confirmAndRemove = () => {
    if (window.confirm(`Delete ${name} and its index?`)) remove.mutate(repo.id);
  };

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
        {jobId && <JobProgress jobId={jobId} />}
        {status === "failed" && lastError && <p className="text-danger">{lastError}</p>}
        {actionError && (
          <p role="alert" className="text-danger">
            {actionError.message}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        {status === "ready" && (
          <Link to={`/repos/${repo.id}/chat`} className={buttonStyle}>
            Chat
          </Link>
        )}
        <Button
          disabled={isLocked || !repo.lastIndexedSha}
          onClick={() => sync.mutate(repo.id, { onSuccess: onSyncStarted })}
        >
          Sync
        </Button>
        <Button variant="danger" disabled={isLocked} onClick={confirmAndRemove}>
          Delete
        </Button>
      </div>
    </li>
  );
}
