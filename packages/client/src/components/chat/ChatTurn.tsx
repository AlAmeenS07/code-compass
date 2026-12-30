import Markdown from "react-markdown";
import type { Turn } from "../../hooks/useAsk";

const markdownStyle = [
  "space-y-3 break-words leading-6",
  "[&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6",
  "[&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-subtle [&_:not(pre)>code]:px-1",
  "[&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-subtle [&_pre]:p-3",
].join(" ");

export function ChatTurn({ turn }: { turn: Turn }) {
  const { question, answer, status, error } = turn;

  return (
    <article className="rounded-md border border-line">
      <h2 className="border-b border-line bg-subtle px-4 py-2 font-semibold">{question}</h2>
      <div className="p-4">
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
          <Markdown disallowedElements={["img"]}>{answer}</Markdown>
        </div>
      </div>
    </article>
  );
}
