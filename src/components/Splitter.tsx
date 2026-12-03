import type { SplitterHandlers } from "../lib/splitter";
import Tooltip from "./Tooltip";

interface SplitterProps {
  orientation: "horizontal" | "vertical";
  testId: string;
  label: string;
  ariaLabel: string;
  handlers: SplitterHandlers;
}

/** A draggable layout splitter (a `separator`) with tooltip chrome. */
export default function Splitter(props: SplitterProps) {
  return (
    <Tooltip label={props.label}>
      <div
        class={props.orientation === "vertical" ? "app-vsplitter" : "app-splitter"}
        data-testid={props.testId}
        role="separator"
        aria-orientation={props.orientation}
        aria-label={props.ariaLabel}
        onPointerDown={(event) => props.handlers.onPointerDown(event)}
        onPointerMove={(event) => props.handlers.onPointerMove(event)}
        onPointerUp={(event) => props.handlers.onPointerUp(event)}
        onPointerCancel={(event) => props.handlers.onPointerUp(event)}
      />
    </Tooltip>
  );
}
