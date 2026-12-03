import { Tooltip as KTooltip } from "@kobalte/core/tooltip";
import { createSignal, type JSX } from "solid-js";
import { useAnchorLifetime } from "../lib/anchorLifetime";
import { createPopupMount } from "../lib/popupMount";

/**
 * A theme-styled tooltip. The trigger is a single-child column flexbox: it has a
 * real box for Floating UI to anchor to, yet stays layout-transparent.
 */
export default function Tooltip(props: {
  label: JSX.Element;
  placement?: "top" | "bottom" | "left" | "right";
  children: JSX.Element;
}) {
  const portal = createPopupMount();
  const [open, setOpen] = createSignal(false);
  useAnchorLifetime({ anchor: portal.anchor, open, onClose: () => setOpen(false) });

  return (
    <KTooltip
      open={open()}
      placement={props.placement ?? "bottom"}
      gutter={6}
      openDelay={400}
      closeDelay={0}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) portal.refresh();
      }}
    >
      <KTooltip.Trigger ref={portal.ref} as="span" class="tooltip-anchor">
        {props.children}
      </KTooltip.Trigger>
      <KTooltip.Portal mount={portal.mount()}>
        <KTooltip.Content class="tooltip-content">{props.label}</KTooltip.Content>
      </KTooltip.Portal>
    </KTooltip>
  );
}
