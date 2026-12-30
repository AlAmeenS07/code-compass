import type { RepoResponse } from "@codecompass/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addRepo, listRepos } from "../services/repo-service";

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
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addRepo,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["repos"] }),
  });
}
