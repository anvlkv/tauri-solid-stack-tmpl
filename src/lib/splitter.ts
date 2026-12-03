/** Pointer-drag handling shared by every layout splitter. */
export interface SplitterHandlers {
  onPointerDown: (event: PointerEvent) => void;
  onPointerMove: (event: PointerEvent) => void;
  onPointerUp: (event: PointerEvent) => void;
}

interface SplitterOptions {
  /** The drag axis: a column resizes on `x`, a row on `y`. */
  axis: "x" | "y";
  read: () => number;
  write: (value: number) => void;
  /** Whether a growing coordinate grows the size (`1`) or shrinks it (`-1`). */
  sign?: 1 | -1;
  clamp?: (value: number) => number;
}

/** The `onPointerDown/Move/Up` triple for one splitter. */
export function createSplitter(options: SplitterOptions): SplitterHandlers {
  const sign = options.sign ?? 1;
  const coordinate = (event: PointerEvent) =>
    options.axis === "x" ? event.clientX : event.clientY;
  let drag: { origin: number; size: number } | null = null;
  const commit = (value: number) => options.write(options.clamp ? options.clamp(value) : value);

  return {
    onPointerDown(event) {
      const el = event.currentTarget as HTMLElement;
      drag = { origin: coordinate(event), size: options.read() };
      el.setPointerCapture(event.pointerId);
      event.preventDefault();
    },
    onPointerMove(event) {
      if (!drag) return;
      commit(drag.size + sign * (coordinate(event) - drag.origin));
    },
    onPointerUp(event) {
      drag = null;
      const el = event.currentTarget as HTMLElement;
      if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
    },
  };
}
