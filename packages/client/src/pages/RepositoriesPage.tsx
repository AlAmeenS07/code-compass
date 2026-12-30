import type { AddRepoResponse } from "@codecompass/shared";
import { useState } from "react";
import { AddRepoForm } from "../components/repos/AddRepoForm";
import { RepoCard } from "../components/repos/RepoCard";
import { Button } from "../components/ui/Button";
import { Message } from "../components/ui/Message";
import { useRepos } from "../hooks/useRepos";

export function RepositoriesPage() {
  const [jobIds, setJobIds] = useState<Record<string, string>>({});
  const rememberJob = ({ repoId, jobId }: AddRepoResponse) =>
    setJobIds((current) => ({ ...current, [repoId]: jobId }));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Repositories</h1>
      <AddRepoForm onAdded={rememberJob} />
      <RepoList jobIds={jobIds} onSyncStarted={rememberJob} />
    </div>
  );
}

type RepoListProps = {
  jobIds: Record<string, string>;
  onSyncStarted: (started: AddRepoResponse) => void;
};

function RepoList({ jobIds, onSyncStarted }: RepoListProps) {
  const { data: repos, isPending, isError, error, refetch } = useRepos();

  if (isPending) return <Message text="Loading repositories…" />;
  if (isError)
    return (
      <Message text={error.message} isError>
        <Button onClick={() => refetch()}>Try again</Button>
      </Message>
    );
  if (repos.length === 0) return <Message text="No repositories yet. Add one above." />;

  return (
    <ul className="divide-y divide-line rounded-md border border-line">
      {repos.map((repo) => (
        <RepoCard key={repo.id} repo={repo} jobId={jobIds[repo.id]} onSyncStarted={onSyncStarted} />
      ))}
    </ul>
  );
}
