import { defineConfig } from "vitest/config";

/**
 * Browser-free unit suites: pure helpers only (locale normalisation, theme
 * resolution, layout sanitation). They live under `src/` so `tsc --noEmit`
 * typechecks them, and nothing in the app imports them.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/tests/**/*.test.ts"],
  },
});
