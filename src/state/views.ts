import { translate } from "../lib/i18nT";

/** The Workbench views this template ships. Add an id and a renderer to grow it. */
export const VIEW_IDS = ["overview", "settings"] as const;

export type ViewId = (typeof VIEW_IDS)[number];

export interface ViewDef {
  id: ViewId;
  icon: string;
}

export const VIEWS: ViewDef[] = [
  { id: "overview", icon: "◍" },
  { id: "settings", icon: "⚙" },
];

export function isViewId(value: string): value is ViewId {
  return (VIEW_IDS as readonly string[]).includes(value);
}

/** A view's title in the active locale (reads the i18n revision signal). */
export function viewTitle(id: string): string {
  return isViewId(id) ? translate("shell", `views.${id}`) : id;
}
