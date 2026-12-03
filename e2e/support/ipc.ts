/**
 * Call a real Tauri command from the test. The app's own IPC façade
 * (`src/lib/ipc.ts`) exists so command results can be mocked; this helper calls
 * the core directly, which is what a language or window test needs.
 */
export async function invokeCore<T = unknown>(
  command: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  return (await browser.tauri.execute(
    (tauri, c, a) => tauri.core.invoke(c as string, a as Record<string, unknown>),
    command,
    args,
  )) as T;
}
