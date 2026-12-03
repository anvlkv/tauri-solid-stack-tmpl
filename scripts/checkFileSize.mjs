#!/usr/bin/env node
/**
 * File-length budget: a source file may not grow past `CEILING` lines.
 *
 *   node scripts/checkFileSize.mjs             # check (CI + pre-push)
 *   node scripts/checkFileSize.mjs --init      # snapshot the backlog once
 *   node scripts/checkFileSize.mjs --update    # ratchet, never raise
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE_PATH = join(ROOT, "scripts", "maid-baseline", "fileSizes.json");
const CEILING = 400;
const EXTENSIONS = new Set([".ts", ".tsx", ".css", ".rs", ".mjs", ".js"]);

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".npm-cache",
  "dist",
  "landing",
  "logs",
  "target",
  "gen",
  "artifacts",
  "public",
]);
const SKIP_PATHS = [join("src", "bindings")];

function countLines(text) {
  if (text.length === 0) return 0;
  let lines = 0;
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) lines++;
  return text.endsWith("\n") ? lines : lines + 1;
}

function collect() {
  const files = [];
  const visit = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const full = join(dir, entry.name);
      const rel = relative(ROOT, full);
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        if (SKIP_PATHS.some((skip) => rel === skip || rel.startsWith(skip + sep))) continue;
        visit(full);
      } else if (EXTENSIONS.has(extname(entry.name))) {
        files.push({
          path: rel.split(sep).join("/"),
          lines: countLines(readFileSync(full, "utf8")),
        });
      }
    }
  };
  visit(ROOT);
  return files.sort((a, b) => b.lines - a.lines || a.path.localeCompare(b.path));
}

function readBaseline() {
  try {
    return JSON.parse(readFileSync(BASELINE_PATH, "utf8"));
  } catch {
    return {};
  }
}

function writeBaseline(budget) {
  const sorted = Object.fromEntries(Object.entries(budget).sort(([a], [b]) => a.localeCompare(b)));
  mkdirSync(dirname(BASELINE_PATH), { recursive: true });
  writeFileSync(BASELINE_PATH, JSON.stringify(sorted, null, 2) + "\n");
}

function main() {
  const mode = process.argv.includes("--init")
    ? "init"
    : process.argv.includes("--update")
      ? "update"
      : "check";
  const files = collect();
  const over = files.filter((file) => file.lines > CEILING);
  const budget = readBaseline();

  if (mode === "init" || mode === "update") {
    const raised =
      mode === "update"
        ? over.filter((file) => budget[file.path] != null && file.lines > budget[file.path])
        : [];
    if (raised.length > 0) {
      console.error("Refusing to raise a budget — split these files instead:\n");
      for (const file of raised) {
        console.error(`  ${file.path}: ${budget[file.path]} → ${file.lines} lines`);
      }
      process.exit(1);
    }
    writeBaseline(Object.fromEntries(over.map((file) => [file.path, file.lines])));
    console.log(`fileSizes: budget ${mode === "init" ? "initialised" : "updated"}.`);
    return;
  }

  const failures = over
    .filter((file) => budget[file.path] == null || file.lines > budget[file.path])
    .map((file) =>
      budget[file.path] == null
        ? `${file.path} is ${file.lines} lines and is not in the budget`
        : `${file.path} grew to ${file.lines} lines (budget ${budget[file.path]})`,
    );

  if (failures.length > 0) {
    console.error(
      `\n✖ fileSizes: ${failures.length} problem(s) with the ${CEILING}-line ceiling.\n`,
    );
    for (const failure of failures) console.error(`  ${failure}`);
    console.error("\nSplit the file into focused modules.\n");
    process.exit(1);
  }
  console.log(`✔ fileSizes: no file past its budget (${over.length} over ${CEILING}).`);
}

main();
