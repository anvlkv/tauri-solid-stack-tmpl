/**
 * Landing copy. One flat shape per locale, so a missing or extra key is a type
 * error. Keep the locale list in step with `src/lib/locales.ts`.
 */
export const locales = ["en", "zh-CN"] as const;

export type LandingLocale = (typeof locales)[number];

export interface Copy {
  title: string;
  tagline: string;
  cta: string;
  featuresTitle: string;
  feature1: string;
  feature2: string;
  feature3: string;
  footer: string;
}

export const ui: Record<LandingLocale, Copy> = {
  en: {
    title: "__APP_NAME__",
    tagline: "A Tauri 2 + SolidJS desktop app.",
    cta: "Read the docs",
    featuresTitle: "What is included",
    feature1: "Native windows and docked tabs",
    feature2: "Light and dark themes with exchangeable palettes",
    feature3: "English and Simplified Chinese",
    footer: "Built with Tauri and SolidJS.",
  },
  "zh-CN": {
    title: "__APP_NAME__",
    tagline: "一个 Tauri 2 + SolidJS 桌面应用。",
    cta: "阅读文档",
    featuresTitle: "包含内容",
    feature1: "原生窗口与停靠标签页",
    feature2: "可交换调色板的浅色与深色主题",
    feature3: "英文与简体中文",
    footer: "使用 Tauri 与 SolidJS 构建。",
  },
};

export type UiKey = keyof Copy;

export function tl(locale: string): Copy {
  return ui[locale as LandingLocale] ?? ui.en;
}
