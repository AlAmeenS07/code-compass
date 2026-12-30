import { useQuery } from "@tanstack/react-query";
import { getFile } from "../services/repo-service";

export function useFile(repoId: string, path: string) {
  return useQuery({
    queryKey: ["files", repoId, path],
    queryFn: () => getFile(repoId, path),
    retry: 1,
  });
}
