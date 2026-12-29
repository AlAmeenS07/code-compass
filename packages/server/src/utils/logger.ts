import { AsyncLocalStorage } from "node:async_hooks";
import { pino } from "pino";

const requestIds = new AsyncLocalStorage<string>();

export const logger = pino({
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: { level: (label) => ({ level: label }) },
  mixin: () => ({ requestId: requestIds.getStore() }),
});

export function runWithRequestId(requestId: string, work: () => void): void {
  requestIds.run(requestId, work);
}
