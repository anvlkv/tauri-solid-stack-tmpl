---
name: solid-ts
description: Use when writing, debugging, or explaining TypeScript code that consumes the `solid-js` library (SolidJS) to build reactive UIs. Covers the `solid-js` / `solid-js/web` / `solid-js/store` entry points, tsconfig JSX setup, the reactive primitives (createSignal, createMemo, createEffect, createResource, createRoot, on, untrack, batch, createDeferred, createSelector, createReaction), component type helpers (Component, ParentComponent, VoidComponent, FlowComponent, ParentProps, VoidProps, FlowProps, Ref, ComponentProps, ValidComponent), the JSX namespace and native DOM event/ref typing, control flow (For, Show, Switch/Match, Index, Dynamic, Portal, ErrorBoundary, Suspense, SuspenseList), stores (createStore, produce, reconcile, unwrap, createMutable, modifyMutable), context (createContext/useContext), splitProps/mergeProps, and TypeScript-specific reactivity gotchas. Load this whenever a project depends on `solid-js` or ports React/Svelte code to SolidJS in TypeScript.
---

# Writing SolidJS in TypeScript (consumer guide)

`solid-js` is a fine-grained reactive UI library. Its TypeScript surface is small
but has several sharp edges that differ from React/Svelte. This guide focuses on
the **type-level** API and the TS-specific gotchas; use it when writing or
reviewing consumer code against `solid-js`.

## Setup

### tsconfig

```jsonc
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "solid-js",
    "moduleResolution": "bundler",
    "target": "ESNext",
    "strict": true
  }
}
```

- `"jsx": "preserve"` leaves JSX for the build tool; `"jsxImportSource": "solid-js"`
  makes TypeScript resolve the `JSX` namespace and `jsx`/`jsxDEV` factories from
  `solid-js/jsx-runtime`, giving you Solid's element/event/ref types instead of
  React's.
- Solid's compiler runs via `vite-plugin-solid` (Vite), `babel-preset-solid`, or
  `@solidjs/start`. `solid-js` itself is a runtime-only dependency.

### Entry points

| Import             | Purpose                                        |
| ------------------ | ---------------------------------------------- |
| `solid-js`         | reactive core + control flow (SSR-safe)        |
| `solid-js/web`     | DOM render/hydrate, `Portal`, `Dynamic`, `render`, `hydrate` |
| `solid-js/store`   | `createStore`, `produce`, `reconcile`, `unwrap`, `createMutable` |
| `solid-js/universal` | custom-renderer utilities (`createRenderer`, `render`, `createPortal`) |
| `solid-js/h`       | hyperscript API (non-JSX)                      |
| `solid-js/html`    | Tagged-template literal (lit-style) API        |

```ts
import { createSignal, createMemo, For, Show } from "solid-js";
import { render, Portal, Dynamic } from "solid-js/web";
import { createStore, produce } from "solid-js/store";
```

## Mental model

- A **component** is a plain function `(props: P) => JSX.Element`. It runs **once**
  (its body is not re-run on state change); only the reactive expressions inside
  it re-run.
- **Signals** are getter/setter pairs; calling the getter subscribes the enclosing
  reactive scope. `count()` reads, `setCount(...)` writes.
- **Props are getters.** Destructuring `props` in the body **breaks reactivity**.
  Read `props.x` directly inside a reactive scope, or use `splitProps`.
- **Event handlers use native DOM types** (`MouseEvent`, `InputEvent`, etc.),
  not React's `SyntheticEvent`.

## Reactive primitives

### `createSignal`

```ts
// createSignal<T>(): Signal<T | undefined>
const [name, setName] = createSignal<string>();            // () => string | undefined

// createSignal<T>(value: T, options?): Signal<T>
const [count, setCount] = createSignal(0);                 // () => number

setCount(c => c + 1);                                      // functional form
setCount(5);                                               // direct form
```

`Signal<T> = [Accessor<T>, Setter<T>]` where `Accessor<T> = () => T`. The `Setter`
type accepts both a value and `(prev) => next`, so you never need an explicit
updater type. `options.equals` (a comparator or `false`) controls when the signal
is considered changed.

### `createMemo`

```ts
const double = createMemo(() => count() * 2);              // Accessor<number>
const double = createMemo<number>(prev => prev * 2, 1);    // with initial value
```

Returns `Accessor<Next>` (read-only). Memos are lazy and cached; they only
recompute when a tracked dependency changes.

### `createEffect` / `createRenderEffect` / `createComputed`

```ts
createEffect(() => console.log(count()));                  // async, after render
createRenderEffect(() => { /* before paint, writes to DOM */ });
createComputed(() => { /* synchronously, before render */ });
```

All return `void`. Effects are for side effects, not for returning JSX.

### `on` / `untrack` / `batch`

```ts
// run only when `a` changes; `b` is read without subscribing
createEffect(on(a, v => console.log(v, untrack(b))));

// `untrack` reads a signal without tracking it
untrack(() => count());

// `batch` groups writes so downstream effects run once
batch(() => {
  setA(1);
  setB(2);
});
```

### `createResource` (async)

```ts
// without source: fetcher receives `true`
const [data, { mutate, refetch }] = createResource(fetcher);

// with source: fetcher receives the source value
const [user] = createResource(id, fetchUser);

// with initialValue: data is never undefined
const [user] = createResource(id, fetchUser, { initialValue: {} as User });
```

`data` is `Resource<T>` — an accessor with `.loading`, `.error`, `.state`,
`.latest` getters. With `initialValue`, the return type narrows to
`InitializedResource<T>`. `createResource` has overloads for each shape, so
prefer passing `initialValue` instead of widening `T` to include `undefined`.

## Component type helpers

```ts
type Component<P extends Record<string, any> = {}> = (props: P) => JSX.Element;
type ParentComponent<P = {}> = Component<P & { children?: JSX.Element }>;
type VoidComponent<P = {}>    = Component<P & { children?: never }>;
type FlowComponent<P = {}, C = JSX.Element> = Component<P & { children: C }>;
```

```ts
const Greeting: ParentComponent<{ name: string }> = props => (
  <h1>Hello {props.name}</h1>
);

const Tag: VoidComponent<{ label: string }> = props => (
  <span>{props.label}</span>
);

// children must be a function (like <For>/<Show>)
const List: FlowComponent<{ each: string[] }, (item: string) => JSX.Element> = ...
```

Other helpers (all exported from `solid-js`):

- `ParentProps<P>`, `VoidProps<P>`, `FlowProps<P, C>` — prop objects for use in
  plain interfaces.
- `PropsWithChildren<P>` — **deprecated**; use `ParentProps`.
- `Ref<T> = T | ((val: T) => void)` — type of `props.ref`.
- `ComponentProps<T>` — extracts props from a component **or** an intrinsic
  element: `ComponentProps<typeof MyComp>`, `ComponentProps<'div'>`.
- `ValidComponent` — union accepted by `<Dynamic>`.

## JSX namespace, events, refs

`JSX` is exported as a type from `solid-js`: `import type { JSX } from "solid-js";`.

```ts
const onClick: JSX.EventHandlerUnion<HTMLButtonElement, MouseEvent> = e => { ... };
// or inline:
<button onClick={e => console.log(e.currentTarget)} />

// onChange for inputs is a native InputEvent:
<input onInput={e => setValue(e.currentTarget.value)} />
<input onInput={e => setValue((e.currentTarget as HTMLInputElement).value)} />
```

Useful JSX types:

- `JSX.Element` — anything renderable (element, array, string, `null`, etc.).
- `JSX.IntrinsicElements` — map of tag → props (`JSX.IntrinsicElements['div']`).
- `JSX.EventHandler<T, E>`, `JSX.EventHandlerUnion<T, E>`, `JSX.EventHandler` (the
  shared event map).
- `JSX.HTMLAttributes<T>`, `JSX.SVGAttributes<T>`, `JSX.ButtonHTMLAttributes<T>`,
  etc. — spreadable attribute types.

**Refs** use a callback, not an object:

```tsx
let el!: HTMLDivElement;
<div ref={el} />                          // callback form
<Component ref={el => (el as HTMLInputElement).focus()} />
```

## Control flow

All are exported from `solid-js` (re-exported by `solid-js/web`).

```tsx
<Show when={user()} fallback={<p>Loading…</p>}>
  {u => <p>{u.name}</p>}                  {/* non-keyed: Accessor<NonNullable<T>> */}
</Show>

<Show when={user()} keyed fallback={<p>Loading…</p>}>
  {u => <p>{u.name}</p>}                  {/* keyed: NonNullable<T> (value) */}
</Show>

<For each={items()} fallback={<p>Empty</p>}>
  {(item, index) => <div>{index()}: {item}</div>}   {/* index is Accessor<number> */}
</For>

<Index each={items()}>
  {(item, index) => <div>{index}: {item()}</div>}   {/* item is Accessor<T>, index is number */}
</Index>

<Switch fallback={<NotFound />}>
  <Match when={tab() === "home"}><Home /></Match>
  <Match when={tab() === "settings"}><Settings /></Match>
</Switch>

<Dynamic component={cond() ? A : B} {...props} />
<Portal mount={document.getElementById("modal")}>…</Portal>

<ErrorBoundary fallback={(err, reset) => <button onClick={reset}>Retry</button>}>
  <Risky />
</ErrorBoundary>

<Suspense fallback={<Spinner />}>
  <AsyncComponent />
</Suspense>
```

Type notes:

- `<For>`: children is `(item: T[number], index: Accessor<number>) => U` — keyed by
  reference, use for lists whose items are added/removed/reordered.
- `<Index>`: children is `(item: Accessor<T[number]>, index: number) => U` — non-keyed,
  use for fixed-length lists with changing values.
- `<Show>`: `keyed` switches the callback argument between an accessor (default,
  `false`) and a plain value (`true`).
- `Dynamic` / `Portal` / `render` / `hydrate` come from `solid-js/web`.

## Stores (`solid-js/store`)

```ts
const [state, setState] = createStore<{ todos: { id: number; text: string }[] }>({
  todos: [],
});

// path-based updates
setState("todos", todos => [...todos, { id: 1, text: "hi" }]);
setState("todos", 0, "text", "edited");
setState("todos", t => t.id === 1, "text", "edited");   // selector form
```

Type notes:

- `Store<T> = T` — the store type **is** the plain type, so annotate it normally;
  there is no `Store<T>` wrapper you must apply at call sites.
- `SetStoreFunction<T>` is the setter type; `Part<T>`/`StoreSetter<T>` are
  partial-update and updater-fn types.
- `produce` gives Immer-style mutation (nested `set` traps write back reactively):

  ```ts
  setState(produce(s => { s.todos[0].text = "done"; }));
  ```

- `reconcile(value, { key: "id", merge: true })` diffs a plain object/array into a
  store with minimal updates (common when a server response replaces list data).
- `unwrap(state)` returns the raw (non-proxy) object — use before `JSON.stringify`
  or passing to non-reactive code.
- `createMutable(state)` returns a mutable proxy with the same type (`T`), and
  `modifyMutable(state, fn)` batches mutations. Prefer `createStore` unless you
  specifically need the mutable API.

## Context

```ts
const ThemeCtx = createContext<Theme>();          // Context<Theme | undefined>
const ThemeCtx = createContext<Theme>(defaultTheme); // Context<Theme>

<ThemeCtx.Provider value={theme}>{props.children}</ThemeCtx.Provider>

const theme = useContext(ThemeCtx)!;   // or guard undefined when no default
```

`createContext<T>()` returns `Context<T | undefined>`; pass a default to get
`Context<T>`.

## `splitProps` / `mergeProps`

```ts
// split props to avoid losing reactivity on destructure
const [local, others] = splitProps(props, ["name", "count"]);
// local.name, local.count are reactive; others is the rest

const merged = mergeProps(defaults, props, { extra: true });
```

`splitProps` returns a tuple of reactive prop groups with exact literal key
types; `mergeProps` returns an intersection/override type (`MergeProps<T>`).

## Lifecycle & helpers

```ts
onMount(() => { /* after initial render */ });
onCleanup(() => { /* on scope dispose */ });
onError(err => { /* catch error in this scope */ });

const resolved = children(() => props.children);   // Accessor + .toArray()

lazy(() => import("./AsyncComponent"));            // code-split, use inside <Suspense>
createUniqueId();                                  // id for SSR-safe keys
createContext, useContext
catchError(fn, onError)                            // imperative error boundary
```

## Gotchas (TS + reactivity)

1. **Props are getters — don't destructure.** `const { name } = props` freezes the
   value. Read `props.name` in a reactive scope or use `splitProps`.
2. **Events are native DOM events.** Use `MouseEvent`, `InputEvent`, `KeyboardEvent`,
   `FocusEvent`, etc., not React's `SyntheticEvent`. Type `currentTarget` if
   narrowing is needed.
3. **Signals hold values; accessors read them.** Every signal/memo accessor must be
   **called** (`count()`), including inside JSX: `{count()}`. Passing `count`
   (the function) instead of `count()` is a type error where a value is expected
   and silently breaks reactivity where an accessor is expected.
4. **`createSignal()` with no argument widens to `T | undefined`.** Provide an
   initial value or annotate explicitly to avoid pervasive `undefined` checks.
5. **Store type is the plain type.** `Store<T> = T`; don't double-wrap. `Part<T>`
   is only needed for writing custom setter helpers.
6. **`Show`/`Switch` callback arg changes with `keyed`.** Non-keyed gives an
   `Accessor`, keyed gives the value — type the callback accordingly.
7. **`For` index is an accessor, `Index` item is an accessor.** Don't read them as
   plain values.
8. **`ref` is a callback**, `(el: T) => void`, not `{ current }`. Use `let el!: T`
   to declare the element.
9. **Effects don't return JSX** — `createEffect` returns `void`. Use JSX directly
   in the component body or return `createMemo(...)` where a value is needed.
10. **`JSX.Element` allows arrays/strings/null**; `ResolvedJSXElement` excludes
    arrays. Use `ParentComponent`/`children()` for child-manipulating components.

## Pitfalls checklist

- `jsxImportSource` missing/mis-set → JSX resolves to React types or errors.
- Destructured `props` → frozen values, no reactivity.
- Forgot to call an accessor (`count` vs `count()`) → stale value or type error.
- Used a React event type in an `on*` handler.
- Widened a resource type with `undefined` instead of using `initialValue`.
- Treated a store as needing a `Store<T>` wrapper type.
- Read `<For>` index as a value (it's an accessor) or `<Index>` item as a value.
- Mutated `props.*` directly (props are readonly getters).
