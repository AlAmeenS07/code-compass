import type { AskEvent, AskResponse } from "@codecompass/shared";
import { useEffect, useRef, useState } from "react";
import { askQuestion } from "../services/ask-service";

export type Citation = AskResponse["citations"][number];
export type ToolStep = AskResponse["trace"][number];

export type Turn = {
  id: number;
  question: string;
  answer: string;
  citations: Citation[];
  trace: ToolStep[];
  status: "asking" | "done" | "failed";
  error?: string;
};

export function useAsk(repoId: string) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const connection = useRef<AbortController>(null);

  // Leaving the page stops the request, so the server stops asking the model.
  useEffect(() => () => connection.current?.abort(), []);

  const updateLast = (change: (turn: Turn) => Turn) =>
    setTurns((current) =>
      current.map((turn, i) => (i === current.length - 1 ? change(turn) : turn)),
    );

  const ask = async (question: string) => {
    connection.current = new AbortController();
    const { signal } = connection.current;
    setTurns((current) => [
      ...current,
      { id: current.length, question, answer: "", citations: [], trace: [], status: "asking" },
    ]);
    try {
      await askQuestion({ repoId, question }, (event) => updateLast(withEvent(event)), signal);
    } catch (error) {
      if (signal.aborted) return;
      const message = error instanceof Error ? error.message : "Something went wrong";
      updateLast((turn) => fail(turn, message));
    }
  };

  return { turns, ask, isAsking: turns.at(-1)?.status === "asking" };
}

function withEvent(event: AskEvent) {
  return (turn: Turn): Turn => {
    switch (event.type) {
      case "tool":
        // Text before a tool call is not the answer.
        return { ...turn, answer: "", trace: [...turn.trace, event.data] };
      case "token":
        return { ...turn, answer: turn.answer + event.data.text };
      case "done":
        return {
          ...turn,
          answer: event.data.answer,
          citations: event.data.citations,
          status: "done",
        };
      case "error":
        return fail(turn, event.data.message);
    }
  };
}

function fail(turn: Turn, error: string): Turn {
  return { ...turn, answer: "", status: "failed", error };
}
