---
name: kobalte-ui
description: Reference for building SolidJS apps with Kobalte (@kobalte/core) — an unstyled, accessible, composable UI toolkit. Covers installation, per-component imports, the composable Root/Trigger/Content part pattern, the polymorphic `as` prop and its TypeScript types, `data-*` state attributes for styling, the TailwindCSS and Vanilla Extract styling plugins, form controls, toasts, i18n, color mode, and the full component list. Use when writing, debugging, or explaining SolidJS code that consumes Kobalte, or when scaffolding SolidJS UI with Kobalte.
---

# Kobalte UI (Consumer Reference)

Kobalte is an **unstyled**, **accessible**, **composable** UI toolkit for [SolidJS](https://solidjs.com), analogous to Radix UI / React Aria / Ariakit for React. It ships **zero styles** and provides granular, composable component parts so you can build a design system on top of it.

- Docs: https://kobalte.dev
- Source: https://github.com/kobaltedev/kobalte

## Packages

| Package | Purpose |
| --- | --- |
| `@kobalte/core` | The unstyled components and primitives. |
| `@kobalte/tailwindcss` | Tailwind CSS v3 plugin for styling `data-*` state attributes with modifiers like `ui-expanded:*`. |
| `@kobalte/vanilla-extract` | `componentStateStyles` helper for styling `data-*` attributes with Vanilla Extract. |

## Installation

```bash
# core (peer dependency: solid-js ^1.9.x)
npm install @kobalte/core
# or
pnpm add @kobalte/core

# optional styling plugins (dev dependencies)
npm install -D @kobalte/tailwindcss
npm install -D @kobalte/vanilla-extract
```

`solid-js` is a peer dependency. Kobalte works out of the box with SolidStart (SSR).

## Imports — always prefer the per-component subpath

**Do not import the namespace from the top-level `@kobalte/core` entry.** That entry is deprecated and logs a console warning. Instead, import each component from its own subpath:

```tsx
// ✅ preferred
import { Dialog } from "@kobalte/core/dialog";

// ✅ also valid — named part imports
import { Root, Trigger, Content, CloseButton } from "@kobalte/core/dialog";

// ❌ deprecated — logs a warning
import { Dialog } from "@kobalte/core";
```

Every component folder is a subpath: `@kobalte/core/<component>` (e.g. `@kobalte/core/select`, `@kobalte/core/popover`). Shared helpers are also subpaths:

- `@kobalte/core/polymorphic` → `Polymorphic`, `PolymorphicProps`, `PolymorphicCallbackProps`, `ElementOf`
- `@kobalte/core/form-control` → `createFormControl`, `FormControlLabel`, `FormControlDescription`, `FormControlErrorMessage`
- `@kobalte/core/i18n` → `I18nProvider` and locale helpers
- `@kobalte/core/color-mode` → `ColorModeProvider`, `ColorModeScript`, storage managers
- `@kobalte/core/toast` → `Toast` namespace + `toaster`

## Component anatomy (composable parts)

Most components are **namespaced objects**: the root component has attached parts as properties, built via `Object.assign(Root, { ... })`. You compose them by nesting:

```tsx
import { Dialog } from "@kobalte/core/dialog";

<Dialog>
  <Dialog.Trigger>Open</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay />
    <Dialog.Content>
      <Dialog.Title>Title</Dialog.Title>
      <Dialog.Description>Description</Dialog.Description>
      <Dialog.CloseButton>Close</Dialog.CloseButton>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog>;
```

`Dialog` is equivalent to the `Root` export (and the deprecated `Dialog.Root`). Overlays (Popover, Tooltip, HoverCard, DropdownMenu, ContextMenu, Select, Combobox, etc.) use a `Portal` part and position with Floating UI, and usually expose an `Arrow` part.

## Controlled vs uncontrolled state

Every stateful component follows the same SolidJS convention: an uncontrolled default prop plus a controlled prop and change handler.

```tsx
// uncontrolled
<Dialog defaultOpen>...</Dialog>

// controlled
const [open, setOpen] = createSignal(false);
<Dialog open={open()} onOpenChange={setOpen}>...</Dialog>
```

The pattern generalizes: `defaultValue` / `value` / `onChange` (Select, Tabs, Slider, NumberField, TextField, etc.), `defaultChecked` / `checked` / `onChange` (Checkbox, Switch), `defaultOpen` / `open` / `onOpenChange` (disclosure components). A controlled prop accepts a **reactive accessor value** (e.g. `open={open()}`), not a raw function.

## Polymorphism (`as` prop)

Any part that renders a DOM element supports an `as` prop to change the rendered element/component while preserving behavior and accessibility:

```tsx
<Tabs.Trigger value="one" as="a" href="/one">A Trigger</Tabs.Trigger>
<Tabs.Trigger value="two" as={MyCustomButton}>Custom</Tabs.Trigger>
```

`as` can also be a **callback** for full control over forwarded props. When using a callback:

- Always spread the provided props (`<MyButton {...props} />`).
- Custom props are forwarded unchanged; Kobalte's own options are **not** passed.
- Event handlers must be defined on the parent, not the callback element.

```tsx
<Tabs.Trigger value="one" as={(props) => <MyCustomButton value="custom" {...props} />}>
  Custom
</Tabs.Trigger>
```

Type the callback with `PolymorphicCallbackProps`:

```tsx
import type { PolymorphicCallbackProps } from "@kobalte/core/polymorphic";
import type { TabsTriggerOptions, TabsTriggerRenderProps } from "@kobalte/core/tabs";

as={(props: PolymorphicCallbackProps<MyButtonProps, TabsTriggerOptions, TabsTriggerRenderProps>) => ...}
```

**Custom event handlers on a Kobalte part run *before* Kobalte's internal handlers.**

### Four core prop types (for library authors / wrappers)

Each component exposes four types, e.g. `Tabs.Trigger` → `TabsTriggerOptions`, `TabsTriggerCommonProps<T>`, `TabsTriggerRenderProps`, `TabsTriggerProps<T>`:

- `Options` — internal Kobalte props (not valid HTML, not forwarded, not passed to `as` callbacks).
- `CommonProps<T>` — optional HTML attributes (`id`, `ref`, event handlers) forwarded to the DOM; `T` defaults to `HTMLElement`.
- `RenderProps` — extends `CommonProps` with attributes fully controlled by Kobalte; do not override them.
- `Props<T>` — public props type: `Options & Partial<CommonProps<ElementOf<T>>>`.

Use `PolymorphicProps<T, Props>` when building a wrapper that exposes `as`:

```tsx
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import type { ValidComponent } from "@kobalte/utils";
import { splitProps } from "solid-js";

interface CustomProps<T extends ValidComponent = "button"> extends TabsTriggerProps<T> {
  variant: "default" | "outline";
}

function CustomTrigger<T extends ValidComponent = "button">(props: PolymorphicProps<T, CustomProps<T>>) {
  const [local, others] = splitProps(props as CustomProps, ["variant"]);
  return (
    <Tabs.Trigger as="button" class={local.variant === "default" ? "d" : "o"} {...others} />
  );
}
```

For a fixed-element wrapper (no `as` support), use `OverrideComponentProps<"button", CustomProps>` from `@kobalte/utils`.

## Styling via `data-*` attributes

Components are unstyled; every part accepts a `class` prop (forwarded to the DOM). Component **state** is exposed through `data-*` attributes, so you style states with attribute selectors:

```css
.popover__trigger[data-disabled] { opacity: 0.4; }
.popover__content[data-expanded] { animation: fadeIn 300ms; }
```

Common state attributes (vary per component): `data-disabled`, `data-selected`, `data-checked`, `data-indeterminate`, `data-expanded`, `data-closed`, `data-highlighted`, `data-current`, `data-valid`, `data-invalid`, `data-required`, `data-readonly`, `data-pressed`, `data-placeholder-shown`.

### Tailwind CSS (v3)

```js
// tailwind.config.js
plugins: [
  require("@kobalte/tailwindcss"),               // default prefix "ui"
  require("@kobalte/tailwindcss")({ prefix: "kb" }), // custom prefix
],
```

```tsx
<Popover.Trigger class="ui-disabled:bg-slate-100">Open</Popover.Trigger>
<Popover.Content class="ui-expanded:shadow-md">...</Popover.Content>
```

Modifiers: `ui-valid`, `ui-invalid`, `ui-required`, `ui-disabled`, `ui-readonly`, `ui-checked`, `ui-indeterminate`, `ui-selected`, `ui-pressed`, `ui-expanded`, `ui-highlighted`, `ui-current`, `ui-placeholder-shown`; plus inverse (`ui-not-*`) and group/peer (`ui-group-*`, `ui-peer-*`) forms. **Tailwind v4+ does not need this plugin** — use native data-attribute variants (`data-expanded:shadow-md`) directly.

### Vanilla Extract

```ts
import { componentStateStyles } from "@kobalte/vanilla-extract";
import { style } from "@vanilla-extract/css";

const button = style([
  { background: "blue", padding: "2px 6px" },
  componentStateStyles({
    disabled: { opacity: 0.4 },
    invalid: { backgroundColor: "red", not: { backgroundColor: "yellow" } },
  }),
]);
```

## Form controls

Form fields (TextField, NumberField, Select, Combobox, Checkbox, Switch, RadioGroup, etc.) re-export `Label`, `Description`, `ErrorMessage`, and `HiddenSelect`/`HiddenInput` parts. They share a common validation API (`validationState: "valid" | "invalid"`, `required`, `disabled`, `readOnly`).

```tsx
import { TextField } from "@kobalte/core/text-field";

<TextField validationState="invalid">
  <TextField.Label>Email</TextField.Label>
  <TextField.Input />
  <TextField.Description>We'll never share it.</TextField.Description>
  <TextField.ErrorMessage>Required.</TextField.ErrorMessage>
</TextField>
```

For building **custom** form controls, use the `createFormControl` primitive plus the `FormControlLabel` / `FormControlDescription` / `FormControlErrorMessage` components (from `@kobalte/core/form-control`).

## Toasts

Toasts use a singleton `toaster` (not JSX-only). Mount a `Toast.Region` (which contains a `Toast.List`), then call `toaster.show(...)` imperatively:

```tsx
import { Toast } from "@kobalte/core/toast";

<Toast.Region>
  <Toast.List>
    {(toast) => (
      <Toast>
        <Toast.Title />
        <Toast.Description />
        <Toast.CloseButton />
      </Toast>
    )}
  </Toast.List>
</Toast.Region>
```

```ts
import { toaster } from "@kobalte/core/toast";

toaster.show((props) => <MyToast toastId={props.toastId} />);
toaster.promise(promise, (props) => <MyToast state={props.state} />); // pending / fulfilled / rejected
toaster.update(id, (props) => <MyToast />);
toaster.dismiss(id);
toaster.clear();
```

The toast render callback receives `props.toastId`. `toaster.promise` re-renders the toast in `pending`, `fulfilled`, and `rejected` states automatically.

## i18n and color mode

- **i18n**: wrap the app in `I18nProvider` (from `@kobalte/core/i18n`) with a `locale` to override built-in strings (e.g. dialog close label, `dismiss` labels).
- **Color mode**: `ColorModeProvider` + `ColorModeScript` (from `@kobalte/core/color-mode`) provide dark/light theming with storage managers (localStorage/cookie).

## Animation and unmounting

Disclosure components suspend unmount while a CSS exit animation plays. For JS animation libraries that need to control unmounting, pass `forceMount` (available on Dialog, Popover, Select, Toast, FormControl.ErrorMessage, and others) and drive mount/unmount from the animation library.

```css
.popover__content { animation: fadeOut 300ms ease-in forwards; }
.popover__content[data-expanded] { animation: fadeIn 300ms ease-out; }
```

## Component list

Subpath imports for every component (`import { X } from "@kobalte/core/x"`):

**Core / common:** `accordion`, `alert`, `alert-dialog`, `badge`, `breadcrumbs`, `button`, `checkbox`, `collapsible`, `dialog`, `link`, `listbox`, `pagination`, `popover`, `progress`, `radio-group`, `separator`, `skeleton`, `slider`, `switch`, `tabs`, `text-field`, `toggle-button`, `toggle-group`, `tooltip`.

**Menus / overlays:** `dropdown-menu`, `context-menu`, `menubar`, `hover-card`, `navigation-menu`.

**Selection / input:** `select`, `combobox`, `number-field`, `file-field`, `time-field`, `search`, `segmented-control`, `meter`, `rating`, `image`.

**Color (newer/experimental):** `color-field`, `color-area`, `color-slider`, `color-swatch`, `color-wheel`, `color-channel-field`.

**Feedback:** `toast` (with the `toaster` singleton).

## Gotchas

- `Dialog` / `Popover` content is portaled; style it with its own class (positioning comes from Floating UI, an `Arrow` part is optional).
- Overlay components unmount from the DOM when closed unless `forceMount` is set — style exit animations against `[data-expanded]`/`[data-closed]`.
- Pass **reactive values** to controlled props (`open={open()}`), not accessors/functions.
- Menu-like collections use `Item`, `ItemLabel`, `ItemDescription`, `ItemIndicator`, `Section` parts (`Listbox.Item`, `Select.Item`, `Combobox.Item`, etc.).
- When in doubt about a part's exact props or data attributes, check the source: `packages/core/src/<component>/<part>.tsx` (each file's `XxxRenderProps` interface lists the `data-*` attributes).
