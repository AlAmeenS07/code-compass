import type { FileResponse } from "@codecompass/shared";
import { Highlight, themes } from "prism-react-renderer";
import { useEffect, useRef } from "react";
import type { Citation } from "../../hooks/useAsk";
import { useFile } from "../../hooks/useFile";
import { Button } from "../ui/Button";
import { Message } from "../ui/Message";

type CodeViewerProps = { repoId: string; citation: Citation; onClose: () => void };

export function CodeViewer({ repoId, citation, onClose }: CodeViewerProps) {
  const { file, startLine, endLine } = citation;
  const { data, isPending, isError, error, refetch } = useFile(repoId, file);

  return (
    <aside
      aria-label="Code viewer"
      className="fixed inset-0 z-10 flex flex-col overflow-hidden border border-line bg-canvas lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)] lg:rounded-md"
    >
      <header className="flex items-center justify-between gap-4 border-b border-line bg-subtle px-4 py-2">
        <h2 className="min-w-0 break-words font-semibold">
          {file}{" "}
          <span className="font-normal text-muted">
            L{startLine}-L{endLine}
          </span>
        </h2>
        <Button onClick={onClose}>Close</Button>
      </header>
      {isPending && <Message text="Loading file…" />}
      {isError && (
        <Message text={error.message} isError>
          <Button onClick={() => refetch()}>Try again</Button>
        </Message>
      )}
      {data && <Code file={data} startLine={startLine} endLine={endLine} />}
    </aside>
  );
}

type CodeProps = { file: FileResponse; startLine: number; endLine: number };

function Code({ file, startLine, endLine }: CodeProps) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const line = box.current?.querySelector<HTMLElement>(`[data-line="${startLine}"]`);
    // Two lines above stay visible, to show where the cited code starts.
    if (box.current && line) box.current.scrollTop = line.offsetTop - 2 * line.offsetHeight;
  }, [startLine]);

  return (
    <div ref={box} className="relative flex-1 overflow-auto">
      <Highlight
        code={file.content.replace(/\n$/, "")}
        language={file.language}
        theme={themes.github}
      >
        {({ tokens, getLineProps, getTokenProps }) => (
          <pre className="w-max min-w-full py-2 text-xs leading-5">
            {tokens.map((line, index) => {
              const number = index + 1;
              const isCited = number >= startLine && number <= endLine;
              return (
                <div
                  key={number}
                  data-line={number}
                  {...getLineProps({ line, className: isCited ? "bg-cited" : "" })}
                >
                  <span className="inline-block w-12 select-none pr-4 text-right text-muted">
                    {number}
                  </span>
                  {line.map((token, tokenIndex) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: tokens never move
                    <span key={tokenIndex} {...getTokenProps({ token })} />
                  ))}
                </div>
              );
            })}
          </pre>
        )}
      </Highlight>
    </div>
  );
}
