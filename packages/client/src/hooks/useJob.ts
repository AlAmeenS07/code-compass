import { useQuery } from "@tanstack/react-query";
import { getJob } from "../services/repo-service";

export function useJob(jobId: string) {
  return useQuery({
    queryKey: ["jobs", jobId],
    queryFn: () => getJob(jobId),
    refetchInterval: (query) => (query.state.data?.finishedAt ? false : 1000),
  });
}
