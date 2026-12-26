// @ts-check
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PINNED_COMMIT = "2775370b561495317472a1edaf879d1dbf28f353";
const BASE_URL = `https://raw.githubusercontent.com/cognizant-ai-labs/agentic-web/${PINNED_COMMIT}/skills/agentify-website/runtime`;

export const RUNTIME_FILES = Object.freeze([
  "LICENSE.txt",
  "README.md",
  "action-bridge.js",
  "action-transport.js",
  "actions.js",
  "byok.js",
  "cruse-render.js",
  "cruse.js",
  "discovered-actions.js",
  "engine.js",
  "enter-key.js",
  "execution-stream.js",
  "form-actions.js",
  "hocon.js",
  "in-use-line.js",
  "index.js",
  "kernel.js",
  "langchain-runner.mjs",
  "llm.js",
  "mcp.js",
  "model.js",
  "openrouter-connect.js",
  "otari-connect.js",
  "provider-error.js",
  "provider-http-error.js",
  "remote.js",
  "runner.js",
  "sandbox-worker.js",
  "sandbox.js",
  "trace.js",
  "trusted-types.js",
  "turn-control.js",
  "turn-status.js",
  "ui.js",
  "web-crypto.js",
  "generated/agent-runner.bundle.js",
  "generated/graph.gen.mjs",
  "generated/sly_data.gen.mjs",
  "generated/validation.gen.mjs",
]);

/**
 * Fetch all 39 pinned Cognizant WWAW 0.3 runtime files verbatim into targetDir.
 * @param {string} [targetDir]
 */
export async function fetchCognizantRuntime(targetDir = "vendor/wwaw-runtime") {
  fs.mkdirSync(path.join(targetDir, "generated"), { recursive: true });
  for (const rel of RUNTIME_FILES) {
    const url = `${BASE_URL}/${rel}`;
    const dest = path.join(targetDir, rel);
    /** @type {unknown} */
    let lastError = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(dest, buf);
        lastError = null;
        break;
      } catch (err) {
        lastError = err;
      }
    }
    if (lastError) throw lastError;
  }
  return { count: RUNTIME_FILES.length, commit: PINNED_COMMIT, targetDir };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  fetchCognizantRuntime()
    .then((info) => console.log(`Fetched ${info.count} files from ${info.commit} into ${info.targetDir}`))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
