import type { ReactNode } from "react";

type MessageProps = { text: string; isError?: boolean; children?: ReactNode };

export function Message({ text, isError = false, children }: MessageProps) {
  return (
    <div
      role={isError ? "alert" : "status"}
      className="flex flex-col items-center gap-4 rounded-md border border-line p-10"
    >
      <p className={isError ? "text-danger" : "text-muted"}>{text}</p>
      {children}
    </div>
  );
}
