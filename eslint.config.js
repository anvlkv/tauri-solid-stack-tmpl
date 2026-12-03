import js from "@eslint/js";
import prettierConfig from "eslint-config-prettier";
import solid from "eslint-plugin-solid/configs/typescript";
import globals from "globals";
import tseslint from "typescript-eslint";

/**
 * Flat ESLint config for the frontend, the E2E suite and the repo scripts.
 * Formatting is Prettier's job, not ESLint's.
 */
export default tseslint.config(
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      "landing/**",
      "src-tauri/target/**",
      "src-tauri/gen/**",
      "src/bindings/**",
      "e2e/artifacts/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  solid,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser },
    },
  },
  {
    files: [
      "*.ts",
      "vite.config.ts",
      "vitest.config.ts",
      "wdio.conf.ts",
      "e2e/**/*.ts",
      "scripts/**/*.{ts,mjs,js}",
      "src/tests/**/*.ts",
    ],
    languageOptions: { globals: { ...globals.node } },
  },
  prettierConfig,
);
