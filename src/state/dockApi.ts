import { createSignal } from "solid-js";
import type { DockviewApi } from "dockview";

/** The Workbench's dockview API, set while it is mounted (`null` elsewhere). */
export const [dockApi, setDockApi] = createSignal<DockviewApi | null>(null);
