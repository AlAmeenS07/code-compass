import { type ComponentProps, memo } from "react";
import Markdown from "react-markdown";
import type { Citation, Turn } from "../../hooks/useAsk";
import { ToolTrace } from "./ToolTrace";

const LINK = "#citation-";

const markdownStyle = [
  "space-y-3 break-words leading-6",
  "[&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6",
  "[&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-subtle [&_:not(pre)>code]:px-1",
  "[&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-subtle [&_pre]:p-3",
].join(" ");

type ChatTurnProps = { turn: Turn; onOpenCitation: (citation: Citation) => void };

// memo: opening a citation or streaming a new answer does not redraw the older answers.
export const ChatTurn = memo(function ChatTurn({ turn, onOpenCitation }: ChatTurnProps) {
  const { question, answer, citations, trace, status, error } = turn;

  const showLink = ({ href, children }: ComponentProps<"a">) => {
    const citation = href?.startsWith(LINK) && citations[Number(href.slice(LINK.length))];
    if (!citation) return <a href={href}>{children}</a>;
    return (
      <button
        type="button"
        className="cursor-pointer text-accent hover:underline"
        onClick={() => onOpenCitation(citation)}
      >
        [{labelOf(citation)}]
      </button>
    );
  };

  return (
    <article className="rounded-md border border-line">
      <h2 className="border-b border-line bg-subtle px-4 py-2 font-semibold">{question}</h2>
      <div className="space-y-4 p-4">
        <ToolTrace steps={trace} />
        {status === "asking" && !answer && (
          <p role="status" className="animate-pulse text-muted">
            Searching the code…
          </p>
        )}
        {status === "failed" && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <div className={markdownStyle}>
          {/* An image could send data to another site, and answers never need one. */}
          <Markdown disallowedElements={["img"]} components={{ a: showLink }}>
            {withLinks(answer, citations)}
          </Markdown>
        </div>
      </div>
    </article>
  );
});

function labelOf({ file, startLine, endLine }: Citation): string {
  return `${file}:L${startLine}-L${endLine}`;
}

// Turns [index.js:L1-L2] into the Markdown link [index.js:L1-L2](#citation-0).
function withLinks(answer: string, citations: Citation[]): string {
  return citations.reduce((text, citation, index) => {
    const label = `[${labelOf(citation)}]`;
    const link = `${label}(${LINK}${index})`;
    return text.replaceAll(`\`${label}\``, label).replaceAll(label, link);
  }, answer);
}
