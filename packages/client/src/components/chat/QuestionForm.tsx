import { useState } from "react";
import { Button } from "../ui/Button";

type QuestionFormProps = { isAsking: boolean; onAsk: (question: string) => void };

export function QuestionForm({ isAsking, onAsk }: QuestionFormProps) {
  const [question, setQuestion] = useState("");

  return (
    <form
      className="sticky bottom-0 flex gap-2 bg-canvas py-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (isAsking || !question.trim()) return;
        onAsk(question.trim());
        setQuestion("");
      }}
    >
      <input
        required
        maxLength={2000}
        aria-label="Question"
        placeholder="Ask about this repository…"
        className="flex-1 rounded-md border border-line px-3 py-2 outline-accent"
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
      />
      <Button type="submit" variant="primary" disabled={isAsking}>
        {isAsking ? "Asking…" : "Ask"}
      </Button>
    </form>
  );
}
