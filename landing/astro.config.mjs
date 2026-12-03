import { defineConfig } from "astro/config";

/**
 * Locales are generated from `src/pages/[locale]/index.astro`; keeping one
 * dynamic page avoids duplicating the landing per language.
 *
 * GitHub **project** pages serve under `/<repo>/`, so the build needs a
 * non-root base. `pages.yml` passes `BASE_PATH=/<repo>/` at build time; local
 * builds and the template default to `/`.
 */
const base = (process.env.BASE_PATH ?? "/").replace(/\/$/, "") || "/";

export default defineConfig({ base });
