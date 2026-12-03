import { Button as KButton } from "@kobalte/core/button";
import type { ComponentProps } from "solid-js";

/**
 * The one button primitive. A thin wrapper over Kobalte's `Button` gives every
 * control the same focus/disabled handling and `data-*` styling hooks.
 */
export default function Button(props: ComponentProps<"button">) {
  return <KButton type="button" {...props} />;
}
