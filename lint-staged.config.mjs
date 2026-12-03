/**
 * Staged-file gate. The repo-wide checks (knip, jscpd, clippy) run in
 * `.husky/pre-push` and CI through `npm run maid`.
 */
export default {
  "*.{ts,tsx,js,mjs,cjs,jsx,css,html,json,yml,yaml}": "prettier --write",
  "*.{ts,tsx}": "eslint --fix --no-warn-ignored",
  "*.rs": () => "cargo fmt --manifest-path src-tauri/Cargo.toml --check",
  "*": () => "node scripts/checkFileSize.mjs",
};
