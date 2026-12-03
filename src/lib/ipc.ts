import { invoke as tauriInvoke, type InvokeArgs, type InvokeOptions } from "@tauri-apps/api/core";

/**
 * The app's single IPC façade. The E2E suite substitutes command results here:
 * Tauri injects `__TAURI_INTERNALS__` as non-writable, so the bundled `invoke`
 * cannot be patched — a seam in our own code can.
 */
export type InvokeHandler = <T>(
  cmd: string,
  args?: InvokeArgs,
  options?: InvokeOptions,
) => Promise<T>;

let override: InvokeHandler | null = null;

/** Test-only seam: substitute command results. Pass `null` to restore real IPC. */
export function setInvokeOverride(next: InvokeHandler | null): void {
  override = next;
}

export function invoke<T>(cmd: string, args?: InvokeArgs, options?: InvokeOptions): Promise<T> {
  const call = override ? override<T>(cmd, args, options) : tauriInvoke<T>(cmd, args, options);
  return call.catch((err: unknown) => {
    console.error(`[ipc] ${cmd} failed: ${errorMessage(err)}`);
    throw err;
  });
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

declare global {
  var __template_test__:
    { setInvokeOverride: typeof setInvokeOverride; real: typeof tauriInvoke } | undefined;
}

globalThis.__template_test__ = { setInvokeOverride, real: tauriInvoke };
