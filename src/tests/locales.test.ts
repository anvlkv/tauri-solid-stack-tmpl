import { describe, expect, it } from "vitest";
import { catalogues, namespaces, type Catalogue } from "../i18n/catalogues";
import { normaliseLocale } from "../lib/locales";

function keysOf(catalogue: Catalogue, prefix = ""): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(catalogue)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out.push(path);
    else out.push(...keysOf(value, path));
  }
  return out.sort();
}

function emptyKeys(catalogue: Catalogue, prefix = ""): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(catalogue)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      if (value.trim() === "") out.push(path);
    } else {
      out.push(...emptyKeys(value, path));
    }
  }
  return out;
}

describe("normaliseLocale", () => {
  it("maps system tags onto a supported locale", () => {
    expect(normaliseLocale("en-GB")).toBe("en");
    expect(normaliseLocale("zh-Hans")).toBe("zh-CN");
    expect(normaliseLocale("zh-TW")).toBe("zh-CN");
    expect(normaliseLocale("zh_CN")).toBe("zh-CN");
  });

  it("falls back to English for unknown or empty values", () => {
    expect(normaliseLocale("xx-YY")).toBe("en");
    expect(normaliseLocale("")).toBe("en");
    expect(normaliseLocale(null)).toBe("en");
  });
});

describe("catalogues", () => {
  it("have the same keys in every locale", () => {
    for (const namespace of namespaces) {
      const english = keysOf(catalogues.en[namespace]);
      const chinese = keysOf(catalogues["zh-CN"][namespace]);
      expect(chinese, namespace).toEqual(english);
    }
  });

  it("contain no empty strings", () => {
    for (const namespace of namespaces) {
      expect(emptyKeys(catalogues.en[namespace]), `en/${namespace}`).toEqual([]);
      expect(emptyKeys(catalogues["zh-CN"][namespace]), `zh-CN/${namespace}`).toEqual([]);
    }
  });
});
