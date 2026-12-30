import { RepoCard } from "../components/repos/RepoCard";
import { Button } from "../components/ui/Button";
import { Message } from "../components/ui/Message";
import { useRepos } from "../hooks/useRepos";

export function RepositoriesPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Repositories</h1>
      <RepoList />
    </div>
  );
}

function RepoList() {
  const { data: repos, isPending, isError, error, refetch } = useRepos();

  if (isPending) return <Message text="Loading repositories…" />;
  if (isError)
    return (
      <Message text={error.message} isError>
        <Button onClick={() => refetch()}>Try again</Button>
      </Message>
    );
  if (repos.length === 0) return <Message text="No repositories yet." />;

  return (
    <ul className="divide-y divide-line rounded-md border border-line">
      {repos.map((repo) => (
        <RepoCard key={repo.id} repo={repo} />
      ))}
    </ul>
  );
}
