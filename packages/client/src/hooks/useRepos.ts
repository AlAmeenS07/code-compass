import { useQuery } from "@tanstack/react-query";
import { listRepos } from "../services/repo-service";

export function useRepos() {
  return useQuery({ queryKey: ["repos"], queryFn: listRepos, retry: 1 });
}
