/**
 * App identity.
 *
 * `identity.generated` is written by `scripts/init-template.mjs`. While it is
 * missing, `tsc` fails with TS2307 — deliberately: an uninitialised template must
 * not look like a working app.
 */
import { APP_BUNDLE_ID, APP_NAME, APP_SLUG } from "./identity.generated";

export { APP_BUNDLE_ID, APP_NAME, APP_SLUG };
