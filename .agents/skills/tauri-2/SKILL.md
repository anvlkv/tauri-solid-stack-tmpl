---
name: tauri-2
description: Reference for building Tauri 2.x desktop and mobile apps — Rust core + system WebView architecture, the IPC boundary (commands, events, channels, state), the v2 capabilities/permissions security model, tauri.conf.json configuration, plugin/sidecar patterns, and the create-tauri-app / tauri CLI workflow. Use when scaffolding, writing, debugging, or explaining Tauri 2.x projects.
---

# Tauri 2.x

Authoritative reference for Tauri **2.x** (not v1). Build small, fast, secure cross-platform apps with a Rust backend and any frontend that compiles to HTML/JS/CSS. Do **not** apply v1 allowlist semantics (`tauri.conf.json > tauri.allowlist`) — v2 replaced them with a capabilities/permissions model.

## When to use

Load this skill when the task involves any of the following:

- Scaffolding a new Tauri 2 project (`create-tauri-app`, `tauri init`, `cargo tauri dev`) or adding Tauri to an existing frontend.
- Writing or reviewing Rust commands, state, events, channels, or plugin integrations.
- Editing `tauri.conf.json`, capability files, or permission files.
- Configuring bundling, sidecars, mobile (Android/iOS) targets, or the security model.
- Debugging "command not allowed", "not allowed by ACL/capability", or IPC errors.

Do **not** load it for general Rust/JS questions unrelated to Tauri.

## Core architecture

Tauri has two trust groups separated by an IPC boundary:

- **Rust core process** — has full access to system resources. Defined via `tauri::Builder`.
- **System WebView frontend** — has access only to what is exposed through the IPC layer (commands/events), gated by capabilities.

The WebView is never bundled. Tauri uses the OS renderer:
- Windows → Microsoft Edge **WebView2**
- macOS/iOS → **WKWebView**
- Linux → **WebKitGTK**
- Android → **System WebView**

Window creation is handled by the **TAO** crate, webview rendering by **WRY** (both maintained by Tauri).

### Process / project layout

A standard project puts the JS frontend at the top level and the Rust project in `src-tauri/`:

```
.
├── package.json
├── index.html
├── src/                  # frontend source
└── src-tauri/
    ├── Cargo.toml
    ├── Cargo.lock        # commit this (deterministic builds); never commit target/
    ├── build.rs          # contains tauri_build::build()
    ├── tauri.conf.json   # main config; also the marker the CLI uses to find the project
    ├── capabilities/
    │   └── default.json  # which permissions each window/webview gets
    ├── icons/
    └── src/
        ├── main.rs       # desktop entry: calls app_lib::run()
        └── lib.rs        # app logic + mobile entry point
```

> The `vanilla` template instead keeps everything under `src/` (`src/index.html`, `src/main.js`, `src/styles.css`, `src/assets/`) with `build.frontendDist: "../src"` and no top-level `index.html`. The diagram above reflects the Vite-based templates (React/Vue/Svelte/etc.).

- `lib.rs` holds the code and the mobile entry point, marked `#[cfg_attr(mobile, tauri::mobile_entry_point)]`. `main.rs` calls `<lib_name>::run()`. **Edit `lib.rs`, not `main.rs`.**
- Tauri works like a static web host: build the frontend to static assets, then the Rust binary bundles them.

### Minimum builder skeleton

```rust
// src-tauri/src/lib.rs
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![my_custom_command])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

`generate_context!` reads `tauri.conf.json` and embeds it; on desktop `main.rs` calls this `run()`, on mobile the platform framework loads it as a library.

## Security model (v2 — capabilities & permissions)

v2 replaced the v1 `allowlist` with a **permissions** + **capabilities** system.

- **Permission** — a named description of privileges over commands (allow/deny) and/or scopes (paths, URLs). Shipped by core and plugins.
- **Capability** — a grouping that grants a set of permissions to specific **windows** and/or **webviews** (matched by label or glob). Defined in `src-tauri/capabilities/*.json` (JSON/JSON5/TOML). If a window/webview matches no capability it has **no IPC access at all**.

### Capability file example

```json
// src-tauri/capabilities/default.json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "main-capability",
  "description": "Capability for the main window",
  "windows": ["main"],
  "permissions": [
    "core:path:default",
    "core:event:default",
    "core:window:default",
    "core:app:default",
    "core:resources:default",
    "core:menu:default",
    "core:tray:default",
    "core:window:allow-set-title"
  ]
}
```

Key capability fields: `identifier` (required), `description`, `windows` (glob patterns allowed), `webviews`, `permissions` (required), `platforms` (`["macOS","windows","linux","iOS","android"]`), `remote` (`{ "urls": ["https://*.mydomain.dev"] }` for remote API access), `local` (default `true`).

### Permission identifiers

Form: `<plugin-name>:<permission-name>` (the `tauri-plugin-` prefix is implicit). For app-defined commands no prefix is needed. Common patterns:

- `<name>:default` — the plugin's default permission set.
- `<name>:allow-<command>` — a single command, e.g. `fs:allow-read-text-file`, `shell:allow-open`.
- `core:default` / `core:window:default` / etc. — core plugin permissions.

Scopes (e.g. filesystem paths) are attached via `allow`/`deny` in a permission entry:

```json
{
  "identifier": "fs:allow-write-text-file",
  "allow": [{ "path": "$HOME/test.txt" }]
}
```

Scope variables include `$HOME`, `$APPDATA`, `$APPCONFIG`, `$RESOURCE`, `$TEMP`, `$DESKTOP`, `$DOWNLOAD`, etc. `deny` takes precedence over `allow`.

### Wiring capabilities into config

All files in `capabilities/` are enabled by default; to opt in explicitly (or inline them):

```json
// tauri.conf.json
{
  "app": {
    "security": {
      "capabilities": ["main-capability"]
    }
  }
}
```

### Restricting app-defined commands

By default every command registered via `invoke_handler` is allowed for all windows. To gate them, register a command allowlist in `build.rs`:

```rust
fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["your_command"])),
    )
    .unwrap();
}
```

Registering commands in `AppManifest::commands` generates `allow-<command>` / `deny-<command>` permissions, but gating only takes effect once you also reference `allow-<command>` (or the relevant plugin's `:default`) in the window's capability file (`capabilities/*.json`).

### What the boundary does and does NOT protect

Protects against frontend compromise / accidental system exposure. Does **not** protect against malicious Rust code, too-lax scopes, missing scope checks in command implementations, or WebView 0-days. Always validate inputs crossing the boundary in Rust.

## Configuration (`tauri.conf.json`)

Top-level keys: `identifier` (required, reverse-DNS, e.g. `com.tauri.example`), `productName`, `version`, `app`, `build`, `bundle`, `plugins`, `mainBinaryName`.

```json
{
  "identifier": "com.example.myapp",
  "productName": "my-app",
  "version": "0.1.0",
  "build": {
    "beforeDevCommand": "npm run dev",
    "devUrl": "http://localhost:5173",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [{ "label": "main", "title": "My App", "width": 800, "height": 600 }],
    "security": { "csp": null, "capabilities": [] },
    "withGlobalTauri": false
  },
  "bundle": { "active": true, "targets": "all", "icon": ["icons/icon.png"] },
  "plugins": {}
}
```

Important notes:

- **`build.frontendDist`** — path to static assets (recursively embedded; must contain an `index.html`), a list of files, or a remote/custom URL. **`build.devUrl`** — dev server URL for hot reload.
- **`build.beforeDevCommand` / `beforeBuildCommand` / `beforeBundleCommand`** — shell hooks run by the CLI.
- **`app.windows`** — startup windows. Label defaults to `"main"`; set `"create": false` to defer creation to Rust (`WebviewWindowBuilder::from_config`).
- **`app.withGlobalTauri`** — inject the API on `window.__TAURI__` (alternative to the npm package).
- **`app.security.csp`** / `devCsp` — Content-Security-Policy; Tauri injects nonce/hash sources into asset CSP at compile time.
- **`bundle.externalBin`** — sidecar binaries (see Sidecars).
- **`bundle.targets`** — `["deb","rpm","appimage","nsis","msi","app","dmg"]` or `"all"`.
- The identifier default `com.tauri.dev` is rejected by `tauri build` — change it before building.

Formats: JSON (`tauri.conf.json`), JSON5, or TOML (`Tauri.toml`). Platform-specific overrides merge in via `tauri.macos.conf.json`, `tauri.windows.conf.json`, `tauri.linux.conf.json`, `tauri.android.conf.json`, `tauri.ios.conf.json`.

## Patterns

### Commands (frontend → Rust)

Define with `#[tauri::command]`, register in a single `invoke_handler(tauri::generate_handler![...])` call.

```rust
#[tauri::command]
fn greet(name: String) -> Result<String, String> {
    if name.is_empty() {
        Err("name is empty".into())
    } else {
        Ok(format!("Hello, {}!", name))
    }
}
```

Frontend:

```ts
import { invoke } from '@tauri-apps/api/core';
const message = await invoke<string>('greet', { name: 'World' });
```

Rules and gotchas:

- Command names must be unique across the whole app (not scoped by module).
- Commands defined directly in `lib.rs` must **not** be `pub` (macro collision). In separate modules they **must** be `pub`; reference as `commands::my_cmd` in `generate_handler!` (prefix is ignored in the JS name).
- Arguments must implement `serde::Deserialize`; return values `serde::Serialize`. JS passes camelCase keys by default; use `#[tauri::command(rename_all = "snake_case")]` to accept snake_case.
- Return `Result<T, E>` to reject the JS promise on error. Custom error types (e.g. via `thiserror`) must manually implement `serde::Serialize`.
- You can inject `tauri::AppHandle`, `tauri::WebviewWindow`, `tauri::State<T>`, and `tauri::ipc::Request` / `tauri::ipc::Channel<T>` as command parameters.
- Return `tauri::ipc::Response::new(bytes)` to return raw bytes (e.g. `Vec<u8>`) instead of JSON-serialized values.

### Async commands

Prefer `async` for heavy work (it runs on `tauri::async_runtime`, not the main thread).

```rust
#[tauri::command]
async fn slow() -> Result<String, String> {
    tokio::time::sleep(std::time::Duration::from_secs(2)).await;
    Ok("done".into())
}
```

Async commands **cannot take borrowed arguments** like `&str` or `State<'_, T>`. Workarounds: (1) use owned types (`String` instead of `&str`), or (2) wrap the return in `Result` (works for all types, including borrowed). Example of (2):

```rust
#[tauri::command]
async fn get(state: tauri::State<'_, MyState>) -> Result<String, ()> {
    Ok(state.value.clone())
}
```

### State management

```rust
use std::sync::Mutex;
use tauri::Manager;

struct AppState { counter: u32 }

// in run():
tauri::Builder::default()
    .setup(|app| {
        app.manage(Mutex::new(AppState { counter: 0 }));
        Ok(())
    })
    // ...

#[tauri::command]
fn increment(state: tauri::State<'_, Mutex<AppState>>) -> u32 {
    let mut s = state.lock().unwrap();
    s.counter += 1;
    s.counter
}
```

Gotchas:

- Use interior mutability (`Mutex`/`RwLock`) for shared mutable state — `State<T>` is a shared handle.
- Do **not** wrap state in `Arc`; Tauri manages the `Arc` for you.
- Access state outside commands via `app_handle.state::<T>()` (types implementing `Manager`: `App`, `AppHandle`, `Window`, `WebviewWindow`).
- The `State<T>` type must match exactly what you `manage`d — a mismatch panics at runtime, not compile time. Use a type alias to prevent accidental double-wrapping.
- In async commands use `tokio::sync::Mutex` and `.lock().await` (return type must be `Result`).

### Events (Rust ⇄ frontend)

Bidirectional, JSON payloads, always async, no return values, no type safety, not for high throughput.

Rust → frontend (global vs. webview-specific):

```rust
use tauri::{AppHandle, Emitter};

#[tauri::command]
fn download(app: AppHandle, url: String) {
    app.emit("download-started", url).unwrap();      // all listeners
    app.emit_to("main", "done", ()).unwrap();        // specific webview
    // app.emit_filter("event", payload, |target| ...)  // filtered set
}
```

Frontend listening:

```ts
import { listen, once } from '@tauri-apps/api/event';

const unlisten = await listen<string>('download-started', (event) => {
  console.log(event.payload);
});
// later: unlisten();
```

Gotchas:

- `listen()` returns a **Promise** resolving to the `unlisten` handle — `await` it before calling `unlisten()`.
- Always unlisten on component unmount / scope exit (SPA routers do not auto-clean listeners).
- Event payloads from Rust must implement `Clone + Serialize`; use `#[serde(rename_all = "camelCase")]` to match JS conventions.
- Webview-specific events do NOT hit global listeners; use `{ target: { kind: 'Any' } }` (or `listen_any` in Rust) to catch all.

### Channels (ordered streaming)

For streaming/large ordered data use `tauri::ipc::Channel` instead of events.

```rust
use tauri::ipc::Channel;

#[tauri::command]
async fn stream(on_event: Channel<&[u8]>) {
    for chunk in data {
        on_event.send(chunk).unwrap();
    }
}
```

```ts
import { invoke, Channel } from '@tauri-apps/api/core';
const onEvent = new Channel<ArrayBuffer>();
onEvent.onmessage = (msg) => { /* handle chunk */ };
await invoke('stream', { onEvent });
```

### Accessing app/window from Rust

Use `Manager`-provided getters and the `Emitter`/`Listener` traits:

```rust
use tauri::Manager;

let window = app.get_webview_window("main").unwrap();
window.eval("console.log('hello')")?;        // run JS in the webview
let app_dir = app.path().app_dir();          // resolved paths
```

Run work off the main thread with `tauri::async_runtime::spawn(...)`; `AppHandle` is cheap to clone and can be moved into tasks.

### Plugins

Official plugins (fs, dialog, shell, http, store, sql, updater, notifications, etc.) live at `tauri-plugin-*`. Install with the CLI (recommended) so the default permission is wired up:

```
npm run tauri add tauri-plugin-fs
```

Then register in Rust (`.plugin(tauri_plugin_fs::init())`) and add its permissions to a capability. Plugin JS bindings come from `@tauri-apps/plugin-*` packages.

### Sidecars (external binaries)

Declare in `tauri.conf.json`:

```json
{ "bundle": { "externalBin": ["binaries/my-sidecar"] } }
```

Provide a per-target binary with a `-$TARGET_TRIPLE` suffix (find yours with `rustc --print host-tuple`, or `rustc -Vv | grep host` on older Rust). Run from Rust via the shell plugin:

```rust
use tauri_plugin_shell::ShellExt;
let (mut rx, child) = app.shell().sidecar("my-sidecar")?.spawn()?;
```

`sidecar()` takes the **filename** (e.g. `"my-sidecar"`), not the full path. From JS, grant `shell:allow-execute` (or `shell:allow-spawn`) scoped with `"sidecar": true` in the capability, then use `Command.sidecar('binaries/my-sidecar', args)`.

## CLI & prerequisites

### Prerequisites

- **Rust** via `rustup` (Windows: select the MSVC default host triple; use `rustup default stable-msvc`).
- **Linux**: `libwebkit2gtk-4.1-dev`, `build-essential`, `libssl-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, plus `curl/wget/file/libxdo-dev` (varies by distro).
- **macOS**: Xcode (`xcode-select --install` for desktop-only).
- **Windows**: Microsoft C++ Build Tools ("Desktop development with C++") + WebView2 Runtime (preinstalled on Win 10 1803+).
- **Node.js** (LTS) only if using a JS frontend.
- **Mobile**: Android Studio (set `JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME`; `rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`); iOS requires Xcode on macOS + Cocoapods (`rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim`).

### Scaffold

```
npm create tauri-app@latest        # or: yarn create tauri-app / pnpm create tauri-app
cargo install create-tauri-app --locked && cargo create-tauri-app
```

Templates: vanilla, vanilla-ts, vue, vue-ts, svelte, svelte-ts, react, react-ts, solid, solid-ts, yew, leptos, sycamore, angular, preact, preact-ts, blazor, dioxus. To add Tauri to an existing frontend: `npm install -D @tauri-apps/cli@latest` then `npm run tauri init`.

### Run / build

```
npm run tauri dev      # desktop dev (hot-reloads Rust; --no-watch to disable)
npm run tauri build    # release build + bundles
npm run tauri bundle   # bundles only (app already built)
npm run tauri android dev|build|run
npm run tauri ios dev|build|run     # macOS only
npm run tauri add <plugin>          # add a plugin
npm run tauri migrate               # migrate v1 → v2
npm run tauri info                  # environment diagnostics
npm run tauri icon [input.png]      # generate icons
npm run tauri signer generate       # updater signing keys
```

Also available: `tauri permission new|add|rm|ls` and `tauri capability new`. For physical iOS devices the dev server must listen on `process.env.TAURI_DEV_HOST`; use `--host` / `--force-ip-prompt`.

## Common gotchas

- **"Command not allowed" / ACL error**: the window's capability is missing the command's permission. Add it to `capabilities/*.json`.
- **`com.tauri.dev` rejected at build**: set a real reverse-DNS `identifier`.
- **Multiple `invoke_handler` calls**: only the last call counts — register all commands in one `generate_handler!`.
- **Borrowed args in `async` commands**: use owned types or wrap the return in `Result`.
- **Wrong `State<T>` type**: runtime panic, not compile error.
- **`unlisten` before the promise resolves**: `listen()` returns a Promise — `await` it first.
- **Commit `Cargo.lock`; ignore `target/`**.
- **Vite watching `src-tauri`**: set `server.watch.ignored: ["**/src-tauri/**"]` to avoid rebuild loops.
- **Dev server security**: Tauri's built-in dev server has no auth/encryption — never use on untrusted networks.

## Sources

- https://v2.tauri.app/ (start, prerequisites, create-project, project-structure)
- https://v2.tauri.app/develop/ (calling-rust, calling-frontend, state-management, sidecar)
- https://v2.tauri.app/security/ (overview, permissions, capabilities)
- https://v2.tauri.app/reference/config/ and https://v2.tauri.app/reference/cli/
- https://v2.tauri.app/plugin/

When unsure about an exact config field, command, or permission name, prefer consulting the current docs at https://v2.tauri.app/ over guessing.
