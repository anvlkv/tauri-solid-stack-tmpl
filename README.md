# __APP_NAME__

A Tauri 2 + SolidJS desktop app template: native windows, docked tabs, themes,
English/Simplified Chinese localisation, unit + E2E tests, Husky gates, an Astro
landing, and a docs structure.

<!-- template:remove:start -->
> **This is a template repo.** The code carries `__APP_*__` placeholders and
> **does not compile until you initialise it.** Two modules import generated
> identity files that only the setup script writes.

A generated, initialised copy lives at
[`anvlkv/tauri-solid-stack-smoke`](https://github.com/anvlkv/tauri-solid-stack-smoke)
with its landing deployed at
<https://anvlkv.github.io/tauri-solid-stack-smoke/en/> — use it to see the
finished scaffolding and a passing CI run.
<!-- template:remove:end -->

<!-- template:remove:start -->
## Create your app

```sh
# from the template's "Use this template" page, or:
gh repo create my-app --template owner/template-repo --clone
cd my-app

node scripts/init-template.mjs
```

The script asks for the app name, slug, bundle identifier, author and repo URL,
writes `src/lib/identity.generated.ts` and `src-tauri/src/identity.generated.rs`,
and replaces every placeholder in the tree. Non-interactive:

```sh
node scripts/init-template.mjs \
  --name "My App" --slug my-app \
  --bundle-id com.example.myapp \
  --author "Me" --repo https://github.com/me/my-app
```

Then:

```sh
npm install
npm run typecheck && npm run test:unit
npm run tauri dev
```

Commit the two generated identity files with the rest of the scaffold.
<!-- template:remove:end -->

## Repository setup

Two one-time settings in the generated repo:

- **GitHub Pages** — Settings → Pages → Source: **GitHub Actions**. Without it,
  the `Landing` workflow's deploy step fails with `Ensure GitHub Pages has been
  enabled` (the build job still succeeds).
- **No lock file ships** — CI installs with `npm install`. Once you commit
  `package-lock.json`, switch CI to `npm ci` and add `cache: npm` back to each
  `setup-node` step.

## What is included

| Area                                     | Where                                                      |
| ---------------------------------------- | ---------------------------------------------------------- |
| Tauri 2 + SolidJS + TypeScript + Vite    | `src/`, `src-tauri/`                                       |
| Native windows and popped-out views      | `src-tauri/src/window.rs`, `src-tauri/src/commands.rs`     |
| Workbench tabs (`dockview`)              | `src/components/Workbench.tsx`, `src/state/workbench.ts`   |
| Themes and UI tokens                     | `src/state/themes.ts`, `src/styles/base.css`               |
| English + Simplified Chinese             | `src/i18n/`, `src/lib/locales.ts`, `src-tauri/src/i18n.rs` |
| Unit tests (vitest)                      | `src/tests/`                                               |
| E2E tests (WebdriverIO, embedded driver) | `e2e/`, `wdio.conf.ts`                                     |
| Husky + the `maid` quality gates         | `.husky/`, `package.json`, `scripts/`                      |
| Astro landing                            | `landing/`                                                 |
| Docs structure                           | `docs/`                                                    |
| GitHub workflows                         | `.github/workflows/`                                       |

Deliberately **not** included: a CLI, a sidecar binary, an MCP server, an
updater, a video workspace, or any product domain. Add them when a product needs
them.

## Scripts

| Command                  | What it does                                                |
| ------------------------ | ----------------------------------------------------------- |
| `npm run dev`            | Vite only (UI work)                                         |
| `npm run tauri dev`      | The desktop app                                             |
| `npm run typecheck`      | `tsc --noEmit` (also checks placeholders first)             |
| `npm run test:unit`      | Vitest suites                                               |
| `npm run test:e2e`       | WebdriverIO over the release binary                         |
| `npm run test:e2e:build` | Build the release binary, then run E2E                      |
| `npm run build`          | Frontend bundle                                             |
| `npm run build:landing`  | Astro landing                                               |
| `npm run check:landing`  | Astro type check                                            |
| `npm run maid`           | Format, lint, file size, duplication, dead code, Rust lints |

## Requirements

Rust ≥ 1.90 and Node ≥ 22.19. Prefer the npm Tauri CLI over a `cargo`-installed
one (they drift). E2E drives the **release** binary:

```sh
npm run tauri build -- --no-bundle
npm run test:e2e
```

## Icons

The full icon set is checked in (`icon.ico` for Windows, `icon.icns` for macOS,
and the PNG logos) because `tauri build` needs `icon.ico` on Windows. The source
is a placeholder — replace it and regenerate everything:

```sh
npm run tauri icon path/to/icon.png
```

## Docs

See [`docs/README.md`](docs/README.md). Start with
[`docs/development/001_architecture.md`](docs/development/001_architecture.md).
