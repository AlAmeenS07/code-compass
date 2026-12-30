import type { ToolStep } from "../../hooks/useAsk";

export function ToolTrace({ steps }: { steps: ToolStep[] }) {
  if (steps.length === 0) return null;

  return (
    <details open className="rounded-md border border-line text-xs">
      <summary className="cursor-pointer bg-subtle px-3 py-2 font-medium">
        {steps.length === 1 ? "1 tool call" : `${steps.length} tool calls`}
      </summary>
      <ol className="divide-y divide-line border-t border-line">
        {steps.map((step, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: steps are only added at the end
          <li key={index} className="space-y-1 px-3 py-2">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-mono font-semibold">{step.tool}</span>
              <span className="shrink-0 text-muted">{step.durationMs} ms</span>
            </div>
            <p className="break-words font-mono">{JSON.stringify(step.input)}</p>
            <p className="break-words text-muted">{step.summary}</p>
          </li>
        ))}
      </ol>
    </details>
  );
}
