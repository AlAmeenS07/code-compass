import type { ISourceLines, IToolResult } from "../../interfaces/agent/tool.interface.js";
import type { IFileDoc } from "../../interfaces/models/file.interface.js";

const MAX_LINES = 300;

export function showCode({ file, startLine, endLine }: ISourceLines, code: string): string {
  const lines = code.split("\n").map((line, index) => `${startLine + index}| ${line}`);
  return [`${file}:L${startLine}-L${endLine}`, ...lines].join("\n");
}

export function showFileLines(file: IFileDoc, startLine: number, endLine: number): IToolResult {
  const lastLine = Math.min(endLine, file.lineCount, startLine + MAX_LINES - 1);
  const source = { file: file.path, startLine, endLine: lastLine };
  const code = file.content.split("\n").slice(startLine - 1, lastLine);
  const note = `(${file.path} has ${file.lineCount} lines)`;
  return { content: `${showCode(source, code.join("\n"))}\n${note}`, sources: [source] };
}
