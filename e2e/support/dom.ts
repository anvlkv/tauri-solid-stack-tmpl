/**
 * In-page DOM primitives. Prefer `browser.execute` reads to element handles
 * inside `waitUntil` polls: element-handle commands occasionally stall in the
 * system WebView.
 */

const PAGE_ATTEMPTS = 3;

function isScriptTimeout(err: unknown): boolean {
  return err instanceof Error && /Script execution timed out/i.test(err.message);
}

/** Retry an in-page read that the embedded driver stalled on a fresh window. */
export async function withRetry<T>(read: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await read();
    } catch (err) {
      if (attempt >= PAGE_ATTEMPTS || !isScriptTimeout(err)) throw err;
    }
  }
}

export async function count(selector: string): Promise<number> {
  return (await withRetry(() =>
    browser.execute((sel: string) => document.querySelectorAll(sel).length, selector),
  )) as number;
}

export async function click(selector: string): Promise<void> {
  await browser.execute((sel: string) => {
    const el = document.querySelector(sel) as HTMLElement | null;
    if (!el) throw new Error(`no element for ${sel}`);
    el.click();
  }, selector);
}

export async function waitFor(
  condition: () => Promise<boolean>,
  timeoutMsg: string,
  timeout = 15_000,
): Promise<void> {
  await browser.waitUntil(condition, { timeout, timeoutMsg });
}

export async function waitForSelector(
  selector: string,
  timeoutMsg: string,
  timeout = 15_000,
): Promise<void> {
  await waitFor(async () => (await count(selector)) > 0, timeoutMsg, timeout);
}
