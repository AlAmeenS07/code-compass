import type { RepoResponse } from "@codecompass/shared";
import { useEffect, useRef } from "react";
import { useParams } from "react-router";
import { ChatTurn } from "../components/chat/ChatTurn";
import { QuestionForm } from "../components/chat/QuestionForm";
import { Button } from "../components/ui/Button";
import { Message } from "../components/ui/Message";
import { useAsk } from "../hooks/useAsk";
import { useRepos } from "../hooks/useRepos";

export function ChatPage() {
  const { repoId } = useParams();
  const { data: repos, isPending, isError, error, refetch } = useRepos();

  if (isPending) return <Message text="Loading repository…" />;
  if (isError)
    return (
      <Message text={error.message} isError>
        <Button onClick={() => refetch()}>Try again</Button>
      </Message>
    );

  const repo = repos.find(({ id }) => id === repoId);
  if (!repo) return <Message text="This repository does not exist." isError />;
  if (repo.status !== "ready")
    return <Message text={`This repository is not ready yet. Its status is "${repo.status}".`} />;

  return <Chat key={repo.id} repo={repo} />;
}

function Chat({ repo }: { repo: RepoResponse }) {
  const { turns, ask, isAsking } = useAsk(repo.id);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (turns.length > 0) end.current?.scrollIntoView();
  }, [turns]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{repo.name}</h1>
      {turns.length === 0 && <Message text="No questions yet. Ask one below." />}
      {turns.map((turn) => (
        <ChatTurn key={turn.id} turn={turn} />
      ))}
      <QuestionForm isAsking={isAsking} onAsk={ask} />
      <div ref={end} />
    </div>
  );
}
