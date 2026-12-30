import { type AskEvent, type AskRequest, askEventSchema } from "@codecompass/shared";
import { api } from "./api";

export async function askQuestion(
  request: Omit<AskRequest, "stream">,
  onEvent: (event: AskEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const { data } = await api.post<ReadableStream<BufferSource>>(
    "/ask",
    { ...request, stream: true },
    { adapter: "fetch", responseType: "stream", signal },
  );

  const reader = data.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let isFinished = false;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    // One read can hold half an event or many events, so the unfinished rest waits in the buffer.
    const blocks = (buffer + value).split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      const event = toEvent(block);
      isFinished = event.type === "done" || event.type === "error";
      onEvent(event);
    }
  }
  if (!isFinished) throw new Error("The connection closed before the answer was complete");
}

function toEvent(block: string): AskEvent {
  const [eventLine = "", dataLine = ""] = block.split("\n");
  return askEventSchema.parse({
    type: eventLine.replace("event: ", ""),
    data: JSON.parse(dataLine.replace("data: ", "")),
  });
}
