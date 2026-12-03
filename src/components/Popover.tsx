import { Popover as KPopover } from "@kobalte/core/popover";
import { createSignal, type JSX } from "solid-js";
import { useAnchorLifetime } from "../lib/anchorLifetime";
import { createPopupMount } from "../lib/popupMount";
import Tooltip from "./Tooltip";

/**
 * A portaled popover whose panel opens in the trigger's own document, so a
 * popped-out tab still shows its popover in the right window.
 */
export default function Popover(props: {
  label: string;
  title?: string;
  triggerClass?: string;
  testid?: string;
  children: JSX.Element;
}) {
  const portal = createPopupMount();
  const [open, setOpen] = createSignal(false);
  useAnchorLifetime({ anchor: portal.anchor, open, onClose: () => setOpen(false) });

  // The trigger must stay inline: a hoisted JSX value is evaluated before the
  // Kobalte root provides its context.
  return (
    <KPopover
      open={open()}
      placement="bottom-end"
      gutter={6}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) portal.refresh();
      }}
    >
      <Tooltip label={props.title ?? props.label}>
        <KPopover.Trigger
          ref={portal.ref}
          class={`pop-trigger ${props.triggerClass ?? ""}`}
          aria-label={props.label}
          data-testid={props.testid}
        >
          {props.label}
        </KPopover.Trigger>
      </Tooltip>
      <KPopover.Portal mount={portal.mount()}>
        <KPopover.Content class="pop-panel">
          <KPopover.Arrow class="pop-arrow" />
          {props.children}
        </KPopover.Content>
      </KPopover.Portal>
    </KPopover>
  );
}
