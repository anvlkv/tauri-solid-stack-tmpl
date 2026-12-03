---
name: tauri-webdriver-e2e
description: Reference for setting up and writing end-to-end tests for Tauri v2 desktop apps with WebdriverIO's @wdio/tauri-service. Covers scaffolding, the wdio.conf.ts shape, driverProvider values (official/crabnebula/embedded), the tauri-plugin-wdio-webdriver Cargo crate and @wdio/tauri-plugin npm package, capabilities (browserName 'wry', tauri:options), browser.tauri.execute(), IPC mocking, log forwarding, deeplink testing, the wdio session CLI target, and CI. Use when wiring up or debugging Tauri E2E tests.
---

# Tauri WebDriver E2E Testing

End-to-end testing for Tauri v2 desktop apps. The supported stack is WebdriverIO
plus the `@wdio/tauri-service`. It drives Tauri apps on **Windows (WebView2)**,
**macOS (WKWebView)**, and **Linux (WebKitGTK)** so one suite works everywhere.

## Packages

| Package | Type | Purpose |
|---------|------|---------|
| `@wdio/tauri-service` | npm, dev dep | The WDIO service. Discovers, launches, and drives the app. |
| `@wdio/tauri-plugin` | npm, dev dep (optional) | Richer in-webview integration: `browser.tauri.execute()`, IPC command mocking. |
| `tauri-plugin-wdio-webdriver` | Rust crate | Runs the embedded WebDriver server inside the app. Required for the `embedded` provider. |

> The service implementation lives in the `webdriverio/desktop-mobile` monorepo
> (`packages/tauri-service/`), **not** in the main webdriverio repo. In the main
> repo, Tauri docs are vendored in via `infra/docs/src/tauriDocs.ts` and the
> scaffolding lives in `packages/create-wdio`.

## Scaffolding

```sh
npm create wdio@latest ./
```

Pick **Desktop Testing** → **Tauri**. The wizard prompts for:

- `tauriDriverProvider` — `official` | `crabnebula` | `embedded`
- `tauriUseFrontendPlugin` — install `@wdio/tauri-plugin` (defaults to true)
- `tauriAppBinaryPath` — path to the built binary (blank = `cargo tauri build` output)

The wizard installs npm packages and prints the Cargo additions to stdout.
For a TypeScript config it also emits `/// <reference types="@wdio/tauri-service" />`.

Non-interactive: `npm create wdio@latest ./ -- --runner desktop --desktop-framework tauri`
(`--desktop-framework` accepts `electron`, `tauri`, `dioxus`, `macos`).

## Configuration

Generated `wdio.conf.ts` shape:

```ts
export const config: WebdriverIO.Config = {
    services: [
        ['tauri', {
            driverProvider: 'embedded',          // 'official' | 'crabnebula' | 'embedded'
            appBinaryPath: './src-tauri/target/release/my-tauri-app',
        }],
        'tauri-plugin',                          // only if the frontend plugin was chosen
    ],
}
```

`driverProvider` values (as written by the wizard):

| Value | Driver | Rust-side requirement |
|-------|--------|----------------------|
| `embedded` | In-app W3C server (`tauri-plugin-wdio-webdriver`) | Add the crate + register the plugin |
| `official` | Official `tauri-driver`, Cargo-installed | `cargo install tauri-driver --locked` |
| `crabnebula` | CrabNebula's managed/cross-platform `tauri-driver` | API key (macOS) |

## Rust-side setup per provider

**`embedded`** — add to `src-tauri/Cargo.toml`:

```toml
[dependencies]
tauri-plugin-wdio-webdriver = "1"
```

…and register in `src-tauri/src/lib.rs`:

```rust
tauri::Builder::default()
    .plugin(tauri_plugin_wdio_webdriver::init())
    // ...
```

**`official`** — install the driver:

```sh
cargo install tauri-driver --locked
```

On Linux, also set `WEBKIT_DISABLE_DMABUF_RENDERER=1` when running tests.

**`crabnebula`** — follow https://crabnebula.dev/docs/tauri-driver (paid API key
required for macOS).

## Manual setup (existing project)

```sh
npm install --save-dev @wdio/tauri-service
npm install --save-dev @wdio/tauri-plugin   # optional
```

## Capabilities / driver protocol

The service targets a WebDriver session with `browserName: 'wry'` and app
metadata under the `tauri:options` capability:

```ts
{
    browserName: 'wry',
    'tauri:options': { application: '/abs/path/to/app', args: ['--flag'] }
}
```

The `tauri-driver` route spawns `tauri-driver --port <port>` and points WDIO at
`localhost:<port>/`. The embedded route runs that server inside the app instead.

## Test APIs

- **`browser.tauri.execute()`** — call Tauri backend APIs from a test (needs `@wdio/tauri-plugin`).
- **IPC command mocking** — mock `invoke()` to assert on command arguments and return values.
- **Log forwarding** — Rust (backend) + frontend logs stream into the WDIO reporter.
- **Deeplink / protocol handler testing** — launch the app via a custom scheme.
- **Multiple windows** — open and drive additional windows.
- **Multiremote** — run several app instances in one session.

## Browser mode (renderer-only)

Fast UI tests without a native build: the Tauri frontend runs in plain Chrome
against a Vite dev server, with `invoke()` intercepted so commands can be mocked
and asserted. No binary, driver, or plugin required.

## `wdio session` CLI target

`@wdio/session` has a native `tauri` target:

```sh
wdio session open tauri ./path/to/my-app
```

It requires `@wdio/tauri-service` and, when the service does **not** export a
standalone `startWdioSession()`, spawns `tauri-driver` from `PATH`
(`cargo install tauri-driver --locked`). `wdio session doctor` checks both
`package:@wdio/tauri-service` and `binary:tauri-driver`.

## Docs map (webdriver.io)

Published under `/docs/desktop-testing/tauri/*`, sourced from
`packages/tauri-service/docs/` in `webdriverio/desktop-mobile`:

`quick-start`, `configuration`, `api`, `plugin-setup`, `platform-support`,
`usage-examples`, `log-forwarding`, `edge-webdriver-windows`, `deeplink-testing`,
`crabnebula-setup`, `troubleshooting`.

## Platform notes

- **Windows** — WebView2; the Edge WebView2 driver is bundled, so the service keeps
  it in sync for you.
- **macOS** — WKWebView; only `embedded` (or `crabnebula` with an API key) works.
- **Linux** — WebKitGTK; export `WEBKIT_DISABLE_DMABUF_RENDERER=1`. Headless
  (no `DISPLAY`/`WAYLAND_DISPLAY`) needs Xvfb or weston; Tauri (GTK) picks
  Wayland from `WAYLAND_DISPLAY`/`GDK_BACKEND`.

## Workflow checklist

1. Build the app in release mode; `appBinaryPath` points at that binary.
2. Pick `embedded` for zero external driver (and the only macOS route without an API key).
3. For `embedded`, add `tauri-plugin-wdio-webdriver = "1"` and register it in `lib.rs`.
4. Add `@wdio/tauri-plugin` when you need `browser.tauri.execute()` or IPC mocking.

## References

- Tauri guide: https://v2.tauri.app/develop/tests/webdriver/
- WDIO Tauri docs: https://webdriver.io/docs/desktop-testing/tauri
- CrabNebula: https://crabnebula.dev/docs/tauri-driver
