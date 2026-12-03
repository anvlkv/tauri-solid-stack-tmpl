/**
 * Pin every spec file to English. A locale is global, persisted state: a spec
 * that reads a label must not depend on what the previous file, or the machine's
 * own saved preference, left behind. Root hooks are the only shape that can fail
 * a whole file.
 */
import { ensureDefaultLocale } from "./locale.ts";

export const mochaHooks = {
  async beforeAll(): Promise<void> {
    await ensureDefaultLocale();
  },
};
