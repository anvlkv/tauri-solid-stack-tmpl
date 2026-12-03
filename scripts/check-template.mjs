#!/usr/bin/env node
/**
 * Fail while the template still carries any `__APP_*__` token.
 *
 * Wired into `npm run typecheck` (via `pretypecheck`) and CI. The app also cannot
 * compile before setup: the identity modules import generated files.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { ROOT, textFiles } from "./template-files.mjs";

const TOKENS = [
  "__APP_NAME__",
  "__APP_SLUG__",
  "__APP_UNDERSCORE__",
  "__APP_PREFIX__",
  "__APP_BUNDLE_ID__",
  "__APP_AUTHOR__",
  "__APP_REPO__",
  "__APP_YEAR__",
];

const offenders = [];

for (const rel of textFiles()) {
  const text = readFileSync(join(ROOT, rel), "utf8");
  if (TOKENS.some((token) => text.includes(token))) offenders.push(rel);
}

if (offenders.length > 0) {
  console.error(
    "This repository is still a template. Run `node scripts/init-template.mjs` before building.\n",
  );
  for (const rel of offenders) console.error(`  ${rel}`);
  process.exit(1);
}

console.log("✔ no template placeholders remain.");
