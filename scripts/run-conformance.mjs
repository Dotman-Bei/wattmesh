// @ts-check
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolveOrigins } from "./assemble-sites.mjs";

export const PINNED_COMMIT = "2775370b561495317472a1edaf879d1dbf28f353";
const BASE_URL = `https://raw.githubusercontent.com/cognizant-ai-labs/agentic-web/${PINNED_COMMIT}/conformance`;

export const CONFORMANCE_FILES = Object.freeze([
  "action_catalog.mjs",
  "address_guard.mjs",
  "address_rules.mjs",
  "agent_match.mjs",
  "batch_run.mjs",
  "cdp_pipe.mjs",
  "check_site.mjs",
  "chrome_session.mjs",
  "criteria.mjs",
  "csv_table.mjs",
  "driver_scripts.mjs",
  "guard_proxy.mjs",
  "key_vault.mjs",
  "manifest_rules.mjs",
  "model_wire.mjs",
  "network_parser.mjs",
  "network_rules.mjs",
  "node_http_fetch.mjs",
  "page_check.mjs",
  "page_driver.mjs",
  "page_evidence.mjs",
  "page_links.mjs",
  "page_rules.mjs",
  "public_fetch.mjs",
  "real_exchange.mjs",
  "report.mjs",
  "request_gate.mjs",
  "saved_fetch.mjs",
  "scripted_model.mjs",
  "secret_scan.mjs",
  "site_check.mjs",
  "tool_arguments.mjs",
]);

/**
 * Recursively copy vendored runtime into cacheRoot so conformance relative imports resolve.
 * @param {string} src
 * @param {string} dest
 */
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

/**
 * Download and cache Cognizant's pinned conformance/*.mjs suite into cacheRoot.
 * @param {string} [cacheRoot]
 * @returns {Promise<string>} Path to check_site.mjs
 */
export async function ensureConformanceSuite(cacheRoot = ".cache/agentic-web") {
  const confDir = path.join(cacheRoot, "conformance");
  const runtimeDest = path.join(cacheRoot, "skills", "agentify-website", "runtime");
  fs.mkdirSync(confDir, { recursive: true });
  copyDir("vendor/wwaw-runtime", runtimeDest);

  for (const file of CONFORMANCE_FILES) {
    const dest = path.join(confDir, file);
    if (fs.existsSync(dest) && fs.statSync(dest).size > 0) continue;
    const url = `${BASE_URL}/${file}`;
    /** @type {unknown} */
    let lastErr = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
        fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (lastErr) throw lastErr;
  }
  return path.join(confDir, "check_site.mjs");
}

/**
 * Run a Node child process asynchronously without blocking the event loop
 * so in-process startLocalMesh servers stay responsive during conformance runs.
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} env
 * @param {number} timeoutMs
 * @returns {Promise<{ exitCode: number, stdout: string, stderr: string }>}
 */
function spawnNodeAsync(args, env, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (/** @type {number} */ exitCode) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ exitCode, stdout, stderr });
    };

    child.stdout?.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (err) => {
      stderr += `\n${err.message}`;
      finish(1);
    });
    child.on("close", (code) => {
      finish(typeof code === "number" ? code : 1);
    });

    const timer = setTimeout(() => {
      stderr += `\nTimed out after ${timeoutMs}ms`;
      child.kill();
      finish(1);
    }, timeoutMs);
  });
}

/**
 * Return true when reportJson.checks is non-empty and contains zero "fail" and zero "review" entries.
 * Cognizant check_site.mjs --files-only intentionally exits 1 with page.not_run === "files-only".
 * @param {unknown} reportJson
 * @returns {boolean}
 */
function computeFilesPassed(reportJson) {
  if (!reportJson || typeof reportJson !== "object") return false;
  const rec = /** @type {{ checks?: unknown }} */ (reportJson);
  if (!Array.isArray(rec.checks) || rec.checks.length === 0) return false;
  return rec.checks.every((entry) => {
    if (!entry || typeof entry !== "object") return false;
    const status = /** @type {{ status?: unknown }} */ (entry).status;
    return status !== "fail" && status !== "review";
  });
}

/**
 * @typedef {{
 *   url: string,
 *   platform: string,
 *   exitCode: number,
 *   passed: boolean,
 *   filesPassed: boolean,
 *   windowsFallbackRecommended: boolean,
 *   stdout: string,
 *   stderr: string,
 *   reportJson: unknown,
 * }} ConformanceRunResult
 */

/**
 * Execute Cognizant conformance/check_site.mjs against a target URL.
 * @param {{
 *   url: string,
 *   filesOnly?: boolean,
 *   localSite?: boolean,
 *   scriptedOnly?: boolean,
 *   showBrowser?: boolean,
 *   cacheRoot?: string,
 *   env?: Record<string, string | undefined>,
 * }} options
 * @returns {Promise<ConformanceRunResult>}
 */
export async function runSiteConformance(options) {
  const checkScript = await ensureConformanceSuite(options.cacheRoot ?? ".cache/agentic-web");
  const args = [checkScript, options.url, "--json"];
  if (options.filesOnly) args.push("--files-only");
  if (options.localSite) args.push("--local-site");
  if (options.scriptedOnly) args.push("--scripted-only");
  if (options.showBrowser) args.push("--show-browser");

  const { exitCode, stdout, stderr } = await spawnNodeAsync(
    args,
    { ...process.env, ...(options.env ?? {}) },
    180000,
  );

  let reportJson = null;
  try {
    reportJson = JSON.parse(stdout);
  } catch {
    reportJson = null;
  }

  const passed = exitCode === 0;
  const filesPassed = computeFilesPassed(reportJson);
  const winPipeIssue =
    process.platform === "win32" &&
    !passed &&
    /chrome|chromium|pipe|EBUSY|EPERM|ENOENT|spawn/i.test(`${stdout}\n${stderr}`);

  return {
    url: options.url,
    platform: process.platform,
    exitCode,
    passed,
    filesPassed,
    windowsFallbackRecommended: winPipeIssue,
    stdout,
    stderr,
    reportJson,
  };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const filesOnly = process.argv.includes("--files-only");
  const localSite = process.argv.includes("--local-site") || process.argv.includes("--local");
  const scriptedOnly = process.argv.includes("--scripted-only");
  const explicitUrl = process.argv.find((a) => /^https?:\/\//.test(a));
  const urlArg = explicitUrl ?? (localSite ? `${resolveOrigins("local").dispatch}/` : undefined);
  if (!urlArg) {
    console.error("Usage: node scripts/run-conformance.mjs <URL> [--files-only] [--local-site] [--scripted-only]");
    process.exit(1);
  }
  runSiteConformance({ url: urlArg, filesOnly, localSite, scriptedOnly })
    .then((r) => {
      console.log(r.stdout || r.stderr);
      process.exit(r.exitCode);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
