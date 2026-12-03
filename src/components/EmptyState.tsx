import { Show, type JSX } from "solid-js";

/** An icon, a title and a hint that points at the next action. */
export default function EmptyState(props: {
  icon: string;
  title: string;
  hint?: string;
  action?: JSX.Element;
}) {
  return (
    <div class="empty-state">
      <span class="empty-state-icon" aria-hidden="true">
        {props.icon}
      </span>
      <span class="empty-state-title">{props.title}</span>
      <Show when={props.hint}>
        <span class="empty-state-hint">{props.hint}</span>
      </Show>
      <Show when={props.action}>
        <div class="empty-state-action">{props.action}</div>
      </Show>
    </div>
  );
}
