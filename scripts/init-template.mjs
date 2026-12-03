#!/usr/bin/env node
/**
 * Turn this template into a named app.
 *
 * Interactive:   node scripts/init-template.mjs
 * Non-interactive:
 *   node scripts/init-template.mjs --name "My App" --slug my-app \
 *     --bundle-id com.example.myapp --author "Me" --repo https://github.com/me/my-app
 *
 * The template cannot compile until this runs: `src/lib/identity.ts` and
 * `src-tauri/src/identity.rs` import generated files this script writes.
 *
 * It also removes the scaffolding that only matters while this is a template:
 * the vendored `.agents/` skills, the init/check scripts, the `template` CI job,
 * and the template-only sections of `README.md` / `AGENTS.md`.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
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

/** Files and directories that exist only to author the template. */
const TEMPLATE_ONLY = [
  ".agents",
  "scripts/init-template.mjs",
  "scripts/check-template.mjs",
  "scripts/template-files.mjs",
];

function readArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (!key.startsWith("--")) continue;
    const value = argv[i + 1];
    if (value == null || value.startsWith("--")) continue;
    args[key.slice(2)] = value;
    i++;
  }
  return args;
}

function slugify(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function validate(slug, bundleId) {
  if (!/^[a-z][a-z0-9-]*$/.test(slug)) {
    throw new Error(`slug must match ^[a-z][a-z0-9-]*$ (got "${slug}")`);
  }
  if (!/^[a-zA-Z][a-zA-Z0-9.-]+$/.test(bundleId)) {
    throw new Error(`bundle id looks invalid (got "${bundleId}")`);
  }
}

async function ask(question, fallback) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`${question}${fallback ? ` [${fallback}]` : ""}: `)).trim();
  rl.close();
  return answer || fallback || "";
}

function readText(rel) {
  const file = join(ROOT, rel);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
}

function writeText(rel, text) {
  writeFileSync(join(ROOT, rel), text);
}

/** Remove an `<!-- template:remove:start --> … <!-- template:remove:end -->` block. */
function stripTemplateBlocks(text) {
  return text.replace(
    /<!--\s*template:remove:start\s*-->[\s\S]*?<!--\s*template:remove:end\s*-->\n?/g,
    "",
  );
}

function finalisePackageJson() {
  const before = readText("package.json");
  if (before == null) return;
  const after = before
    .replace(/\n {4}"init": "node scripts\/init-template\.mjs",/, "")
    .replace(/\n {4}"check:template": "node scripts\/check-template\.mjs",/, "")
    .replace(/,\n {4}"pretypecheck": "npm run check:template"/, "")
    .replace(" desktop template.", " desktop app.");
  writeText("package.json", after);
}

function finaliseCi() {
  const before = readText(".github/workflows/ci.yml");
  if (before == null) return;
  const after = before
    .replace(
      /\n {2}# A generated app passes this;[\s\S]*?\n {6}- run: node scripts\/check-template\.mjs\n/,
      "",
    )
    .replaceAll("needs: [changes, template]", "needs: changes")
    .replaceAll(" && needs.template.result == 'success'", "")
    .replace(
      "# The template ships no lock file (its package name is invalid until\n# `init-template.mjs` runs), so jobs install with `npm install` and omit\n# `cache: npm` — which fails without a lock file. Once a generated repo commits\n# `package-lock.json`, add `cache: npm` back to each `setup-node` step.",
      "# No lock file is committed yet, so jobs install with `npm install` and omit\n# `cache: npm` — which fails without a lock file. Once you commit\n# `package-lock.json`, add `cache: npm` back to each `setup-node` step.",
    )
    .replace(
      "# The template ships no lock file; the first install creates one. Commit it",
      "# No lock file is committed; the first install creates one. Commit it",
    );
  writeText(".github/workflows/ci.yml", after);
}

function finaliseAgents() {
  const before = readText("AGENTS.md");
  if (before == null) return;
  const after = before
    .replace(/\n## First run\n[\s\S]*?(?=\n## Workflow\n)/, "\n")
    .replace(
      /Load via the `skill` tool before working in that area\. The skills are vendored in\n`\.agents\/skills\/`[^\n]*/,
      "Load via the `skill` tool before working in that area.",
    )
    .replace(
      /\n- \*\*Placeholders:\*\*[\s\S]*?Never reintroduce the template's original name\.\n/,
      "\n",
    )
    .replace(
      "└── scripts/             init, template check, file-size budget",
      "└── scripts/             file-size budget",
    );
  writeText("AGENTS.md", after);
}

function finaliseReadme() {
  const before = readText("README.md");
  if (before == null) return;
  writeText("README.md", stripTemplateBlocks(before).replace(/\n{3,}/g, "\n\n"));
}

function finalise() {
  for (const rel of TEMPLATE_ONLY) {
    const target = join(ROOT, rel);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
  finalisePackageJson();
  finaliseCi();
  finaliseAgents();
  finaliseReadme();
}

async function main() {
  if (existsSync(join(ROOT, "src/lib/identity.generated.ts"))) {
    console.error("This app is already initialised (src/lib/identity.generated.ts exists).");
    process.exit(1);
  }

  const args = readArgs(process.argv.slice(2));
  const name = args.name ?? (await ask("App name", "My App"));
  const slug = args.slug ?? (await ask("Package / binary slug", slugify(name)));
  const bundleId =
    args["bundle-id"] ?? (await ask("Bundle identifier", `com.example.${slug.replace(/-/g, "")}`));
  const author = args.author ?? (await ask("Author", "Your Name"));
  const repo = args.repo ?? (await ask("Repository URL", `https://github.com/${author}/${slug}`));
  const year = args.year ?? String(new Date().getFullYear());

  validate(slug, bundleId);

  const values = {
    __APP_NAME__: name,
    __APP_SLUG__: slug,
    __APP_UNDERSCORE__: slug.replace(/-/g, "_"),
    __APP_PREFIX__: slug.replace(/-/g, "_").toUpperCase(),
    __APP_BUNDLE_ID__: bundleId,
    __APP_AUTHOR__: author,
    __APP_REPO__: repo,
    __APP_YEAR__: year,
  };

  let changed = 0;
  for (const rel of textFiles()) {
    const file = join(ROOT, rel);
    const before = readFileSync(file, "utf8");
    let after = before;
    for (const token of TOKENS) after = after.split(token).join(values[token]);
    if (after !== before) {
      writeFileSync(file, after);
      changed++;
    }
  }

  const generatedTs = `// Generated by scripts/init-template.mjs. Committed with your app.
export const APP_NAME = ${JSON.stringify(name)};
export const APP_SLUG = ${JSON.stringify(slug)};
export const APP_BUNDLE_ID = ${JSON.stringify(bundleId)};
`;
  writeFileSync(join(ROOT, "src/lib/identity.generated.ts"), generatedTs);

  const generatedRs = `// Generated by scripts/init-template.mjs. Committed with your app.
#[allow(dead_code)]
pub const APP_NAME: &str = ${JSON.stringify(name)};
#[allow(dead_code)]
pub const APP_SLUG: &str = ${JSON.stringify(slug)};
#[allow(dead_code)]
pub const APP_BUNDLE_ID: &str = ${JSON.stringify(bundleId)};
`;
  writeFileSync(join(ROOT, "src-tauri/src/identity.generated.rs"), generatedRs);

  finalise();

  console.log(`\nInitialised ${name} (${slug}). ${changed} file(s) rewritten.`);
  console.log("Generated src/lib/identity.generated.ts and src-tauri/src/identity.generated.rs.");
  console.log("Removed the template-only skills, scripts, CI job and docs sections.");
  console.log("\nNext:");
  console.log("  npm install");
  console.log("  npm run typecheck && npm run test:unit");
  console.log("  npm run tauri dev");
  console.log("\nCommit the two generated identity files with the rest of the scaffold.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
