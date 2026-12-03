import { Dialog } from "@kobalte/core/dialog";
import { createResource } from "solid-js";
import { appInfo } from "../lib/appInfo";
import { useNsT } from "../lib/i18nT";
import { APP_BUNDLE_ID, APP_NAME } from "../lib/identity";
import Button from "./Button";

export default function AboutDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useNsT("shell");
  const [info] = createResource(appInfo);

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay class="dialog-overlay" />
        <Dialog.Content class="dialog-content" data-testid="about.dialog">
          <Dialog.Title class="dialog-title">{t("about.title")}</Dialog.Title>
          <Dialog.Description class="dialog-body">{t("about.body")}</Dialog.Description>

          <dl class="about-facts">
            <dt>{t("about.version")}</dt>
            <dd>{info()?.version ?? "…"}</dd>
            <dt>{t("about.identifier")}</dt>
            <dd>{APP_BUNDLE_ID}</dd>
          </dl>

          <div class="dialog-actions">
            <Button
              class="control-btn"
              data-testid="about.close"
              onClick={() => props.onOpenChange(false)}
            >
              {t("about.close")}
            </Button>
          </div>
          <span class="dialog-app-name">{APP_NAME}</span>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
