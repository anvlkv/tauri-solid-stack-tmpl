/**
 * Startup diagnostics. Imported first by `index.tsx` so a module that throws
 * while loading, or a failure during the first paint, is reported instead of
 * leaving a blank window.
 */
export function reportStartupFailure(message: string, error?: unknown): void {
  console.error(`[startup] ${message}`, describe(error));
}

function describe(error: unknown): string {
  if (error == null) return "";
  if (error instanceof Error) return error.stack ?? `${error.name}: ${error.message}`;
  return String(error);
}

window.addEventListener("error", (event) => {
  if (event.message.startsWith("ResizeObserver loop")) return;
  reportStartupFailure(
    `uncaught error at ${event.filename}:${event.lineno}`,
    event.error ?? event.message,
  );
});

window.addEventListener("unhandledrejection", (event) =>
  reportStartupFailure("unhandled rejection", event.reason),
);
