---
name: astro
description: Reference for building content-driven sites with the Astro web framework — .astro components (frontmatter + template), file-based routing and dynamic routes, layouts and slots, content collections + loaders (glob/file), islands architecture with client:* directives, rendering modes (static / server / hybrid) and adapters, integrations, middleware, actions, image handling, and the Astro CLI. Use when working in an Astro project, writing or editing .astro files, adding pages/routes, setting up content collections, choosing SSR vs SSG, adding an adapter, or answering Astro API questions.
---

# Astro

Reference for **Astro** — a content-first web framework that ships zero JavaScript by default and hydrates interactive "islands" on demand. Always verify exact signatures against the installed version and [docs.astro.build](https://docs.astro.build); Astro ships breaking changes across majors (see *Version notes*).

The docs index for LLMs is at <https://docs.astro.build/llms.txt>.

## When to use

- Writing or editing `.astro` components, pages, layouts, or API routes.
- File-based routing, dynamic routes, redirects, rewrites.
- Content collections (blog/docs/data) and the content layer loaders.
- Choosing between static (SSG), server (SSR), and on-demand rendering; adding an adapter.
- Islands / `client:*` hydration, view transitions, image optimization, middleware, actions.

Astro is a **build-time** framework: the frontmatter (`---` block) runs on the server at build or request time, the template renders to HTML. Only island components hydrate in the browser.

## Project structure

```
my-app/
├── src/
│   ├── pages/          # REQUIRED — file-based routes
│   ├── components/     # convention, not enforced
│   ├── layouts/        # convention, not enforced
│   ├── content/        # content collection entries (per collection)
│   ├── content.config.ts  # content collections config (Astro 5+; was src/content/config.ts in v4)
│   ├── assets/         # build-processed images (Image, getImage) — v5+
│   └── styles/
├── public/             # copied as-is; no processing
├── astro.config.{js,mjs,cjs,ts}   # our config
├── tsconfig.json       # extends "astro/tsconfigs/strict" (recommended)
└── package.json
```

Config is found at `./astro.config.{js,mjs,cjs,ts}` (a `.mjs` is preferred for ESM). Use `--config` for a custom path. Keep the project `type: "module"`.

## CLI

```sh
npx astro dev          # dev server (default http://localhost:4321)
npx astro build        # build to dist/
npx astro preview      # serve the build output locally
npx astro check        # typecheck + diagnostics (astro check)
npx astro sync         # regenerate .astro/types + content collection types
npx astro add <name>   # add an integration/adapter and update config
npx astro add node --yes
```

After adding or changing plugins **re-run `astro sync`** (or `astro dev`) so generated types (`astro:content`, `astro:env`, etc.) refresh. `astro check` needs `@astrojs/check` and `typescript` installed.

## The `.astro` component

Two parts: a **component script** (frontmatter, fenced by `---`) that runs on the server, and a **component template** (below) rendered to HTML.

```astro
---
// src/components/Card.astro
import { Image } from 'astro:assets';
interface Props {
  title: string;
  body?: string;
  image?: ImageMetadata;
}
const { title, body, image } = Astro.props;
---
<article class="card">
  {image && <Image src={image} alt={title} width={320} />}
  <h2>{title}</h2>
  {body && <p>{body}</p>}
</article>
```

Key rules:

- `Astro.props` is untyped unless you declare `interface Props`. Use `Astro.props` with defaults: `const { title = 'Untitled', ...rest } = Astro.props`.
- Only **one** component script block per file; the template may be any HTML/JSX-like markup.
- `<slot />` is the default slot; named slots via `<slot name="header" />` (child fills with `<div slot="header">`), or `Astro.slots.render('header')` in the frontmatter. Slots can also accept fallback content inside `<slot>fallback</slot>`.
- Class lists: `<div class:list={['a', { active: isActive }]}>`.
- Inline scripts/styles in a component are **hoisted and bundled** by default (`<script>` is processed and deduped across includes); use `is:inline` to keep it raw in place, and `define:vars` to pass server values into a script/style.
- Redirect from frontmatter: `return Astro.redirect('/login', 302)`.
- Set status: `Astro.response.status = 404`.

## Pages and routing

A file in `src/pages` **is** a route. `.astro` is preferred; `.md`/`.mdx` pages are supported as routes; route names map to segments.

```
src/pages/index.astro            → /
src/pages/about.astro            → /about
src/pages/blog/index.astro       → /blog
src/pages/blog/[slug].astro      → /blog/:slug      (dynamic)
src/pages/[...path].astro        → catch-all
src/pages/docs/[lang]/[page].astro
```

Dynamic routes export `getStaticPaths()` (SSG) or read params from `Astro.params` / `Astro.request` (SSR).

```astro
---
// src/pages/blog/[slug].astro — static generation
import { getCollection } from 'astro:content';
import BlogPost from '../../layouts/BlogPost.astro';

export async function getStaticPaths() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}
const { post } = Astro.props;
const { Content } = await post.render();
---
<BlogPost title={post.data.title}>
  <Content />
</BlogPost>
```

- `getStaticPaths` is **only for `output: 'static'`** routes. In `output: 'server'`, omit it and handle missing params yourself (`Astro.params`, `Astro.redirect`).
- `prerender` export overrides per route / per layout: `export const prerender = false;` (on-demand) or `true`.

### API / endpoint routes

A route can export HTTP handlers instead of rendering HTML:

```ts
// src/pages/api/health.ts
import type { APIRoute } from 'astro';
export const GET: APIRoute = () => new Response(JSON.stringify({ ok: true }), {
  headers: { 'Content-Type': 'application/json' },
});
```

`.ts`/`.js` files inside `src/pages` become endpoints; export `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `ALL`. Use `new Response`, `new Request`, `Astro.request`, `Astro.cookies`. Return `Response` or any serializable value (Astro wraps it). Static endpoints (`output: 'static'` + no `prerender = false`) write their body at build time.

## Layouts

A layout is a component (usually in `src/layouts`) that wraps pages via `<slot />`. Pages import and use it with `Astro.props` for page-specific values; use `<slot name="head" />` for extra `<head>` content.

```astro
---
// src/layouts/Base.astro
const { title = 'My Site' } = Astro.props;
import '../styles/global.css';
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <slot name="head" />
  </head>
  <body><slot /></body>
</html>
```

Nest layouts (a `BlogPost` layout wrapping `Base`) by using `<Base>` inside `<BlogPost>` and passing `<slot />` through.

## Content collections (Astro 5+)

The content layer uses **loaders** and a config at **`src/content.config.ts`**. In `astro.config` set `site` for absolute URLs (OG images, RSS).

```ts
// src/content.config.ts
import { defineCollection, z } from 'astro:content';
import { glob, file } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    pubDate: z.coerce.date(),
    cover: image().optional(),
    draft: z.boolean().default(false),
  }),
});

const authors = defineCollection({
  loader: file('./src/data/authors.json'),
  schema: z.object({ name: z.string(), bio: z.string().optional() }),
});

export const collections = { blog, authors };
```

- `glob()` reads a folder of Markdown/MDX (or any file via parser); entries' `id` is the path relative to `base` **without extension** (`blog/post-1`).
- `file()` reads a JSON/CSV/etc. file (`idKey` option picks the id field). Custom loaders implement `load({ store, logger, parseData, renderMarkdown })`.
- Reading entries:

```astro
---
import { getCollection, getEntry, render } from 'astro:content';
const posts = await getCollection('blog', ({ data }) => !data.draft);
// v5: render() standalone, or body via post.render()
const post = await getEntry('blog', 'post-1');
const { Content, headings } = await render(post);
---
<Content />
```

- **v5 notes vs v4:** config moved to `src/content.config.ts`; `glob`/`file` loaders replace the old `type: 'content' | 'data'`; `slug` became `id`; `post.render()` still exists but the `render(entry)` helper is canonical; `z` is re-exported from `astro:content` (no separate re-declare needed) and `astro:content` supports `image()` via the schema callback.
- Use `getEntry`/`getCollection` in pages/routes; `reference('authors')` in a schema for relations.

Alerts when the collection is large: prefer `getCollection` filters and `defineCollection` schema (it validates and type-narrows `data`). Run `astro sync` after editing the config.

## Islands architecture

By default, an imported framework component (React/Vue/Svelte/Solid/Preact) renders **to static HTML** and does **not** hydrate. Add a `client:*` directive on the component in a `.astro` file to ship its JS.

| Directive | Hydrates |
| --- | --- |
| `client:load` | Immediately on page load. |
| `client:idle` | When the browser is idle (`requestIdleCallback`). |
| `client:visible` | When the element enters the viewport (IntersectionObserver). |
| `client:media="(max-width: 600px)"` | When a media query matches. |
| `client:only="react" \| "vue" \| "svelte" \| "solid" \| "preact"` | Skip SSR; render only in the browser (needed when a component can't SSR). |

```astro
---
import Counter from '../components/Counter.tsx';
---
<Counter start={3} client:visible />
```

- Each island is independently hydrated — no global app runtime; isolated, possibly multiple framework runtimes.
- `client:*` only serializes **serializable** props; functions/classes/JSX can't cross the boundary. Use `server:defer` + `Astro.slots`/`getStaticPaths` patterns where needed, or move logic into the island.
- Use `Astro.slots.render('name')` to pass pre-rendered server HTML into an island as `set:html`.

## Rendering modes and adapters

`output` in config controls default rendering:

| `output` | Meaning |
| --- | --- |
| `'static'` (default) | All pages prerendered at build; dynamic routes need `getStaticPaths`. |
| `'server'` | All pages on-demand by default; opt specific pages back in with `export const prerender = true`. |
| `'hybrid'` | *(removed in v5 — use `'static'` + per-route `prerender = false`.)* |

`'server'` / per-route on-demand rendering **needs an adapter**:

```sh
npx astro add node --yes
npx astro add vercel --yes
npx astro add netlify --yes
npx astro add cloudflare --yes
```

```ts
// astro.config.mjs
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  site: 'https://example.com',
  output: 'server',                 // omit for a fully static site
  adapter: node({ mode: 'standalone' }),
});
```

- `output: 'static'` with an adapter lets individual routes opt into SSR via `export const prerender = false`.
- Adapters: Node (`mode: 'standalone' | 'middleware'`), Vercel, Netlify, Cloudflare, Deno, AWS, etc. `astro add` writes the adapter into the config.

## Common config options

```ts
import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://example.com',      // absolute URLs, sitemap, canonical, RSS
  base: '/docs',                    // deploy under a subpath
  trailingSlash: 'ignore',          // 'always' | 'never' | 'ignore'
  build: { format: 'directory' },   // 'directory' (/about/) | 'file' (/about.html)
  vite: { /* vite config */ },
  prefetch: true,
  image: { /* service: sharp by default, domains for remote */ domains: ['images.example.com'] },
  server: { port: 4321 },
});
```

`site` matters: `Astro.url`, `Astro.site`, `Astro.origin`, and RSS/sitemap generation use it. With `base`, import helper `import.meta.env.BASE_URL` for asset/link prefixes and use `import.meta.glob`.

## Integrations

`astro add` wires both the dependency and the config. Popular ones: `@astrojs/mdx`, `@astrojs/react|vue|svelte|solid|preact`, `@astrojs/tailwind` (or `@tailwindcss/vite` in v5), `@astrojs/sitemap`, `@astrojs/partytown`, `@astrojs/db`. Re-run `astro sync` after `astro add`.

## Middleware

`src/middleware.ts` exports `middleware` (`defineMiddleware`) that runs before rendering; use it for auth, headers, redirects, locals.

```ts
// src/middleware.ts
import { defineMiddleware } from 'astro:middleware';
export const middleware = defineMiddleware(async (context, next) => {
  if (context.url.pathname.startsWith('/admin') && !context.cookies.has('session')) {
    return context.redirect('/login');
  }
  const response = await next();
  response.headers.set('X-Frame-Options', 'DENY');
  return response;
});
```

Chain multiple handlers with `sequence` from `astro:middleware`. Share typed request-scoped data via `context.locals` (declare in `src/env.d.ts` `App.Locals`).

## Actions (Astro 5+)

Server functions callable from the client, for forms/mutations without hand-written endpoints.

```ts
// src/actions/index.ts
import { defineAction } from 'astro:actions';
import { z } from 'astro:schema';
export const server = {
  like: defineAction({
    input: z.object({ postId: z.string() }),
    handler: async ({ postId }) => ({ likes: 1 }),
  }),
};
```

Export from `src/actions/index.ts` and call in the frontend via `import { actions } from 'astro:actions'` (`actions.like(...)`); forms get progressive enhancement when imported. Requires `output` with an adapter (or it runs at build for prerendered pages).

## Images

Astro 5 processes images in `src/assets` (and remote URLs with `image.domains`).

```astro
---
import { Image, Picture, getImage } from 'astro:assets';
import hero from '../assets/hero.jpg';
---
<Image src={hero} alt="Hero" width={800} heights={600} />
<Image src="/local.png" alt="" inferSize />      { /* public/ needs inferSize */ }
<Image src="https://example.com/x.jpg" alt="" width={400} height={300} />
```

- `<Image />` outputs a responsive `<img>` with optimized `srcset`; `<Picture />` picks formats (`formats={['avif', 'webp']}`).
- `getImage()` returns `{ src, srcSet, ... }` metadata for use in `srcset`/backgrounds; `image()` in collection schemas types frontmatter images.
- `public/` images bypass optimization — use `inferSize` or explicit sizes, or move into `src/assets`.
- Remote images need `image.domains` (subdomains) or `image.remotePatterns` in config.

## View transitions

`Preferences`-style client routing: add `<ClientRouter />` (from `astro:transitions`, v5; was `<ViewTransitions />` in v4) to `<head>` in a layout, then `transition:name`, `transition:animate`, and `astro:page-load` / `astro:before-swap` events for re-running scripts. Components must run JS on `astro:page-load` rather than `DOMContentLoaded` to survive client navigation.

## Common gotchas

- **Top-level `await` and Node APIs are server-only** — they run at build/request, never in the browser (and are removed from bundled client code).
- `import.meta.env.*` exposes build-time env: only `PUBLIC_`-prefixed vars are shipped to the client (Vite rule). Server secrets live in `process.env` / `astro:env`.
- Client scripts/`<style>` are **deduplicated and hoisted**; use `is:inline` for per-instance inline code, and `define:vars` for server values.
- `<script>` in `.astro` is a module; it does **not** share scope with the frontmatter — pass data via `define:vars` or `data-*` attributes.
- An importable component used **without** `client:*` won't hydrate; state updates won't run. This is the #1 "why doesn't my JS work" issue.
- `getStaticPaths` must be `export`ed from a dynamic `.astro` page in `output: 'static'`; **omit** it in `output: 'server'` fully on-demand routes.
- Slots: `Astro.slots.has('x')`, `Astro.slots.render('x')`; you cannot read arbitrary named slot content synchronously inside the template — do it in the frontmatter.
- `Astro.site` is `undefined` unless `site` is set in config; canonical/RSS URLs break without it.
- Run `astro sync` whenever you change collections, adapters, or integrations so `.astro/types` and `astro:content` types regenerate.
- SSG endpoints run at build; a data-fetching `pages/api/*` endpoint used at runtime requires an adapter and `prerender = false`.

## Version notes (verify against installed version)

- **v5:** content layer loaders (`glob`/`file`) and `src/content.config.ts` replace v4 `type` + `src/content/config.ts`; `slug` → `id`; `ViewTransitions` → `ClientRouter`; `output: 'hybrid'` removed (use `'static'` + per-route `prerender = false`); `astro:actions` / `astro:schema` added; `astro:env` typed env vars; `getStaticPaths` still required for static dynamic routes.
- **v4:** `src/content/config.ts`, `type: 'content' | 'data'`, `ViewTransitions`, `output: 'hybrid'` existed. Do not mix v4 config with v5 APIs.
- Pin/follow the project's `astro` version in `package.json` and its `engines` (Node requirement) rather than assuming latest APIs.

## Resources

- Docs: <https://docs.astro.build>
- Config reference: <https://docs.astro.build/en/reference/configuration-reference/>
- Content collections: <https://docs.astro.build/en/guides/content-collections/>
- Integrations: <https://docs.astro.build/en/guides/integrations-guide/>
- GitHub: <https://github.com/withastro/astro>
