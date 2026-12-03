import { readdirSync } from "node:fs";
import { dirname, extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** Repository root (the directory that holds `package.json`). */
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Build output, caches and vendored trees are never rewritten. */
export const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".npm-cache",
  "dist",
  "target",
  "gen",
  "artifacts",
  ".astro",
]);

/**
 * Files that define, search for, or document the placeholders are never rewritten:
 * `AGENTS.md` lists the tokens by name, and rewriting it would turn the list into
 * example values.
 */
export const SKIP_FILES = new Set([
  "scripts/init-template.mjs",
  "scripts/check-template.mjs",
  "AGENTS.md",
]);

/** Extensions treated as UTF-8 text. Binary assets are left alone. */
const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".cjs",
  ".json",
  ".jsonc",
  ".toml",
  ".rs",
  ".html",
  ".css",
  ".md",
  ".yml",
  ".yaml",
  ".astro",
  ".ftl",
  ".txt",
  ".gitignore",
  ".gitattributes",
]);

const TEXT_NAMES = new Set([".gitignore", ".gitattributes", "LICENSE"]);

export function isTextFile(rel) {
  return TEXT_EXTENSIONS.has(extname(rel)) || TEXT_NAMES.has(rel.split("/").pop());
}

/** Every text file under `root`, as repo-relative POSIX paths. */
export function textFiles(root = ROOT) {
  const out = [];
  const visit = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        visit(join(dir, entry.name));
        continue;
      }
      const rel = relative(root, join(dir, entry.name)).split(sep).join("/");
      if (SKIP_FILES.has(rel)) continue;
      if (isTextFile(rel)) out.push(rel);
    }
  };
  visit(root);
  return out.sort();
}
