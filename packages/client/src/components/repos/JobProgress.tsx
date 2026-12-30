import type { JobResponse } from "@codecompass/shared";
import { useJob } from "../../hooks/useJob";

export function JobProgress({ jobId }: { jobId: string }) {
  const { data: job } = useJob(jobId);
  if (!job) return null;

  if (job.finishedAt) {
    if (job.type !== "sync" || !job.result) return null;
    const { added, updated, deleted, skipped } = job.result;
    return (
      <p role="status" className="text-xs text-success">
        Synced · {added} added, {updated} updated, {deleted} deleted, {skipped} skipped
      </p>
    );
  }

  const { label, done, total } = describe(job);
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted">{label}</p>
      <progress
        aria-label="Indexing progress"
        className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-line [&::-moz-progress-bar]:bg-success [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-success"
        max={total || 1}
        value={done}
      />
    </div>
  );
}

function describe({ phase, progress }: JobResponse) {
  const { processedFiles, totalFiles, embeddedChunks, totalChunks } = progress;

  if (phase === "parsing")
    return {
      label: `Parsing · ${processedFiles} of ${totalFiles} files`,
      done: processedFiles,
      total: totalFiles,
    };
  if (phase === "embedding")
    return {
      label: `Embedding · ${embeddedChunks} of ${totalChunks} chunks`,
      done: embeddedChunks,
      total: totalChunks,
    };
  if (phase === "cloning") return { label: "Cloning…", done: 0, total: 0 };
  if (phase === null) return { label: "Waiting to start…", done: 0, total: 0 };
  return { label: "Saving…", done: 0, total: 0 };
}
