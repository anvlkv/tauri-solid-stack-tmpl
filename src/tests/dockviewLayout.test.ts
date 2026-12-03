import type { SerializedDockview } from "dockview";
import { describe, expect, it } from "vitest";
import { sanitizeLayout } from "../lib/dockviewLayout";

function layout(): SerializedDockview {
  return {
    grid: {
      root: {
        type: "branch",
        data: [
          {
            type: "leaf",
            data: { id: "group-1", views: ["overview", "settings"], activeView: "overview" },
          },
        ],
      },
      width: 800,
      height: 600,
      orientation: "HORIZONTAL",
    },
    panels: {
      overview: { id: "overview" },
      settings: { id: "settings" },
    },
    activeGroup: "group-1",
  } as unknown as SerializedDockview;
}

describe("sanitizeLayout", () => {
  it("drops a panel and re-points the active view", () => {
    const result = sanitizeLayout(layout(), (id) => id === "overview");
    expect(Object.keys(result?.panels ?? {})).toEqual(["settings"]);
    const leaf = (result?.grid.root as { data: { data: { activeView?: string } }[] }).data[0];
    expect(leaf.data.activeView).toBeUndefined();
  });

  it("returns null when every panel is dropped", () => {
    expect(sanitizeLayout(layout(), () => true)).toBeNull();
  });

  it("returns null for a null layout", () => {
    expect(sanitizeLayout(null, () => false)).toBeNull();
  });
});
