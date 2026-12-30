import type { RepoResponse } from "@codecompass/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addRepo, deleteRepo, listRepos, syncRepo } from "../services/repo-service";

export function isBusy({ status }: RepoResponse): boolean {
  return status === "pending" || status === "indexing";
}

export function useRepos() {
  return useQuery({
    queryKey: ["repos"],
    queryFn: listRepos,
    retry: 1,
    refetchInterval: (query) => (query.state.data?.some(isBusy) ? 2000 : false),
  });
}

export function useAddRepo() {
  return useRepoMutation(addRepo);
}

export function useSyncRepo() {
  return useRepoMutation(syncRepo);
}

export function useDeleteRepo() {
  return useRepoMutation(deleteRepo);
}

function useRepoMutation<Input, Result>(mutationFn: (input: Input) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["repos"] }),
  });
}
