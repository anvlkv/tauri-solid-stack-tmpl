import { createResource, Show } from "solid-js";
import EmptyState from "./components/EmptyState";
import ViewContent from "./components/ViewContent";
import { useNsT } from "./lib/i18nT";
import { invoke } from "./lib/ipc";
import { viewTitle } from "./state/views";

/**
 * A popped-out tab: a native window that shows one Workbench view. The core
 * aliases its label to the parent window, so shared state resolves to the same
 * place; `popout_view` says which view to render.
 */
export default function PopoutApp() {
  const t = useNsT("shell");
  const [view] = createResource(() => invoke<string | null>("popout_view"));

  return (
    <div class="popout-shell" data-testid="region.popout">
      <header class="popout-header">
        {view() ? viewTitle(view()!) : t("workbench.watermarkTitle")}
      </header>
      <div class="popout-body">
        <Show
          when={view()}
          fallback={
            <EmptyState
              icon="◫"
              title={t("workbench.watermarkTitle")}
              hint={t("workbench.watermarkHint")}
            />
          }
        >
          {(id) => <ViewContent id={id()} />}
        </Show>
      </div>
    </div>
  );
}
