import { describe, expect, it } from "vitest";
import { normalisePreference, themeById } from "../state/themes";

describe("normalisePreference", () => {
  it("accepts a legacy bare mode string", () => {
    expect(normalisePreference("light")).toEqual({
      mode: "light",
      darkThemeId: "builtin:graphite",
      lightThemeId: "builtin:paper",
    });
  });

  it("keeps valid stored fields", () => {
    expect(
      normalisePreference({
        mode: "auto",
        darkThemeId: "custom:dark",
        lightThemeId: "custom:light",
      }),
    ).toEqual({ mode: "auto", darkThemeId: "custom:dark", lightThemeId: "custom:light" });
  });

  it("repairs invalid or missing fields", () => {
    const preference = normalisePreference({ mode: "sepia", darkThemeId: 3 });
    expect(preference.mode).toBe("dark");
    expect(preference.darkThemeId).toBe("builtin:graphite");
    expect(preference.lightThemeId).toBe("builtin:paper");
    expect(normalisePreference(null).mode).toBe("dark");
  });
});

describe("themeById", () => {
  it("finds a built-in theme", () => {
    expect(themeById("builtin:paper")?.meta.base).toBe("light");
    expect(themeById("missing")).toBeUndefined();
  });
});
