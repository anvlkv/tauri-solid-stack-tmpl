/// <reference types="@wdio/tauri-service" />
import { execFileSync } from "node:child_process";
import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import type { Options } from "@wdio/types";

/**
 * WebdriverIO drives the **release** binary through the embedded W3C driver
 * (`tauri-plugin-wdio-webdriver`). Build first:
 *
 *   npm run tauri build -- --no-bundle
 */
const here = path.dirname(fileURLToPath(import.meta.url));
const WEBDRIVER_PORT = 4445;
const ARTIFACTS_DIR = "./e2e/artifacts";
const LOG_DIR = path.join(ARTIFACTS_DIR, "logs");

function pids(cmd: string, args: string[]): number[] {
  try {
    return execFileSync(cmd, args, { encoding: "utf8" })
      .split("\n")
      .map((line) => Number.parseInt(line.trim(), 10))
      .filter((pid) => Number.isInteger(pid) && pid > 0);
  } catch {
    return [];
  }
}

/** The embedded driver binds a fixed port; a survivor would steal the session. */
async function resetStaleApps(): Promise<void> {
  const stale = new Set<number>([
    ...pids("lsof", ["-ti", `tcp:${WEBDRIVER_PORT}`, "-sTCP:LISTEN"]),
    ...pids("pgrep", ["-f", "target/release/__APP_SLUG__"]),
    ...pids("pgrep", ["-f", "MacOS/__APP_SLUG__"]),
  ]);
  for (const pid of stale) {
    if (pid === process.pid) continue;
    try {
      process.kill(pid, "SIGTERM");
    } catch {
      /* already gone */
    }
  }
  for (let attempt = 0; attempt < 30; attempt++) {
    if (pids("lsof", ["-ti", `tcp:${WEBDRIVER_PORT}`, "-sTCP:LISTEN"]).length === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

const appBinaryPath =
  process.env.__APP_PREFIX___BINARY ??
  path.join(
    here,
    "src-tauri",
    "target",
    "release",
    process.platform === "win32" ? "__APP_SLUG__.exe" : "__APP_SLUG__",
  );

function screenshotName(suite: string, title: string): string {
  const slug = (text: string) =>
    text
      .replace(/[^\w.-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
  return `${slug(suite)}.${slug(title)}.png`;
}

export const config: Options.Testrunner & { capabilities: Record<string, unknown>[] } = {
  runner: "local",
  specs: ["./e2e/specs/**/*.spec.ts"],
  outputDir: ARTIFACTS_DIR,
  maxInstances: 1,
  maxInstancesPerCapability: 1,
  capabilities: [
    {
      browserName: "tauri",
      "tauri:options": { application: appBinaryPath },
    },
  ],
  services: [
    [
      "@wdio/tauri-service",
      {
        driverProvider: "embedded",
        appBinaryPath,
        captureBackendLogs: true,
        captureFrontendLogs: true,
        backendLogLevel: "info",
        frontendLogLevel: "info",
        commandTimeout: 30_000,
        startTimeout: 90_000,
        // The app's log file target: a writable directory inside the run's
        // artifacts, so a CI upload carries it and no OS log path is touched.
        env: { __APP_PREFIX___LOG_DIR: LOG_DIR },
      },
    ],
  ],
  logLevel: "info",
  bail: 0,
  waitforTimeout: 15_000,
  connectionRetryTimeout: 120_000,
  connectionRetryCount: 2,
  framework: "mocha",
  reporters: ["spec", ["json", {}]],
  mochaOpts: {
    ui: "bdd",
    // A root hook plugin is the only shape that can fail a whole spec file.
    require: ["./e2e/support/localeHook.ts"],
    timeout: 120_000,
  },
  async afterSession() {
    await browser.tauri.switchWindow("main").catch(() => {});
  },
  async afterTest(test, _context, result) {
    if (!result.error) return;
    await browser
      .saveScreenshot(path.join(ARTIFACTS_DIR, screenshotName(test.parent, test.title)))
      .catch(() => {});
  },
  async onPrepare() {
    await resetStaleApps();
    await mkdir(ARTIFACTS_DIR, { recursive: true });
    await rm(LOG_DIR, { recursive: true, force: true });
    for (const name of await readdir(ARTIFACTS_DIR)) {
      if (name.endsWith(".json")) await rm(path.join(ARTIFACTS_DIR, name), { force: true });
    }
  },
  async onComplete() {
    const { default: mergeResults } = await import("@wdio/json-reporter/mergeResults");
    await mergeResults(ARTIFACTS_DIR, /\.json$/, "wdio-report.json");
  },
};
