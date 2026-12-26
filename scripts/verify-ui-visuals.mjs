// @ts-check
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { startLocalMesh } from "./serve-mesh.mjs";

/**
 * @typedef {{
 *   name: string,
 *   originKey: "dispatch" | "solarCoop" | "evFleet" | "arbiter",
 *   route: string,
 *   viewport: string,
 * }} CaptureSpec
 */

/** @type {readonly CaptureSpec[]} */
export const CAPTURE_SPECS = Object.freeze([
  { name: "dispatch-landing-desktop.png", originKey: "dispatch", route: "/", viewport: "1440,900" },
  { name: "dispatch-landing-mobile.png", originKey: "dispatch", route: "/", viewport: "390,844" },
  { name: "dispatch-negotiate-desktop.png", originKey: "dispatch", route: "/?peak=17&zeroDiesel=1", viewport: "1440,900" },
  { name: "dispatch-console-desktop.png", originKey: "dispatch", route: "/console.html", viewport: "1440,900" },
  { name: "dispatch-console-mobile.png", originKey: "dispatch", route: "/console.html", viewport: "390,844" },
  { name: "solar-coop-desktop.png", originKey: "solarCoop", route: "/", viewport: "1440,900" },
  { name: "ev-fleet-desktop.png", originKey: "evFleet", route: "/", viewport: "1440,900" },
  { name: "arbiter-desktop.png", originKey: "arbiter", route: "/", viewport: "1440,900" },
]);

/**
 * Run a child process asynchronously without blocking the Node.js event loop
 * so the in-process local mesh servers can respond to Playwright requests.
 * @param {string} command
 * @param {string[]} args
 * @param {{ shell?: boolean, timeoutMs?: number }} [opts]
 * @returns {Promise<{ status: number | null, stdout: string, stderr: string }>}
 */
function runAsync(command, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      shell: opts.shell ?? false,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr?.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    const timer = opts.timeoutMs
      ? setTimeout(() => {
          child.kill();
          reject(new Error(`Command timed out after ${opts.timeoutMs}ms: ${stderr || stdout}`));
        }, opts.timeoutMs)
      : null;
    child.on("error", (err) => {
      if (timer) clearTimeout(timer);
      reject(err);
    });
    child.on("close", (status) => {
      if (timer) clearTimeout(timer);
      resolve({ status, stdout, stderr });
    });
  });
}

/**
 * Launch the assembled local 4-origin mesh and capture full-page Playwright screenshots into outDir.
 * @param {{ outDir?: string }} [options]
 * @returns {Promise<string[]>}
 */
export async function captureBuiltScreenshots(options = {}) {
  const outDir = options.outDir ?? "docs/design/build";
  fs.mkdirSync(outDir, { recursive: true });
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  /** @type {string[]} */
  const outputs = [];
  try {
    for (const spec of CAPTURE_SPECS) {
      const url = `${mesh.origins[spec.originKey]}${spec.route}`;
      const dest = path.join(outDir, spec.name);
      const rawArgs = [
        "--yes",
        "playwright",
        "screenshot",
        "--browser",
        "chromium",
        "--wait-for-timeout=6000",
        "--full-page",
        `--viewport-size=${spec.viewport}`,
        url,
        dest,
      ];
      // Quote shell metacharacters (&, spaces, etc.) when invoking npx through cmd.exe on Windows
      const args =
        process.platform === "win32"
          ? rawArgs.map((a) => (/[&|<>^\s]/.test(a) ? `"${a}"` : a))
          : rawArgs;
      const res = await runAsync("npx", args, {
        shell: process.platform === "win32",
        timeoutMs: 90000,
      });
      if (res.status !== 0) {
        throw new Error(`Playwright screenshot failed for ${spec.name} (${url}): ${res.stderr || res.stdout}`);
      }
      outputs.push(dest);
    }
  } finally {
    await mesh.close();
  }
  return outputs;
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  captureBuiltScreenshots()
    .then((files) => console.log(`Captured ${files.length} screenshots into docs/design/build/`))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
