/** Text glyphs keep the template font-free. Swap for an SVG set when you add one. */
export type IconName = "overview" | "settings" | "menu" | "theme" | "info" | "plus";

const GLYPHS: Record<IconName, string> = {
  overview: "◍",
  settings: "⚙",
  menu: "☰",
  theme: "◐",
  info: "i",
  plus: "+",
};

export default function Icon(props: { name: IconName }) {
  return (
    <span class="icon" aria-hidden="true">
      {GLYPHS[props.name]}
    </span>
  );
}
