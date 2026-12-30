import type { AddRepoRequest, AddRepoResponse } from "@codecompass/shared";
import { useState } from "react";
import { useAddRepo } from "../../hooks/useRepos";
import { Button } from "../ui/Button";

export function AddRepoForm({ onAdded }: { onAdded: (added: AddRepoResponse) => void }) {
  const [source, setSource] = useState("");
  const { mutate, isPending, error } = useAddRepo();

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        mutate(toRequest(source.trim()), {
          onSuccess: (added) => {
            setSource("");
            onAdded(added);
          },
        });
      }}
    >
      <div className="flex gap-2">
        <input
          required
          aria-label="Repository URL or local path"
          placeholder="https://github.com/owner/repo or a full local path"
          className="flex-1 rounded-md border border-line px-3 py-1 outline-accent"
          value={source}
          onChange={(event) => setSource(event.target.value)}
        />
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? "Adding…" : "Add"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="whitespace-pre-line text-danger">
          {error.message}
        </p>
      )}
    </form>
  );
}

function toRequest(source: string): AddRepoRequest {
  return source.includes("://") ? { url: source } : { path: source };
}
