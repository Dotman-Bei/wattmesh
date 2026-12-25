# Conformance, Local Mesh, README & Human-Gated Deployment Implementation Plan

**Goal:** Build the local 4-origin + `/mcp` HTTP mesh server, integrate Cognizant's pinned `conformance/check_site.mjs` runner with an early Windows compatibility probe and Ubuntu Linux CI fallback, author the locked `R1-web-app v1` root `README.md`, and define the five `human_gate: true` deploy/verification/submission tasks.
**Architecture:** `scripts/serve-mesh.mjs` serves all four assembled `dist/` origins on distinct loopback hostnames/ports while applying Cloudflare Pages `_headers` CORS and CSP rules verbatim alongside the local `/mcp` handler. `scripts/run-conformance.mjs` caches Cognizant's pinned `conformance/*.mjs` suite under `.cache/agentic-web/` (wired to our local `vendor/wwaw-runtime/`), enabling both automated local Windows checks and identical Ubuntu Chromium CI verification via `.github/workflows/conformance.yml`. All live Cloudflare deploys, real BYOK/Otari key conformance runs, repo visibility flips, and Devpost submission steps carry `human_gate: true` and `Model tier: top`.
**Tech Stack:** Node.js `v22.23.4`, Cognizant `conformance/check_site.mjs` (commit `2775370b561495317472a1edaf879d1dbf28f353`), `wrangler ^4.0.0` (local devDependency), GitHub Actions (`ubuntu-latest`), `gh` CLI.
**Source spec:** docs/build/specs/2026-12-25-wattmesh-design.md

---

### Task 1: Build local 4-origin and local `/mcp` HTTP mesh server (`scripts/serve-mesh.mjs`)

**Files:**
- Create: `scripts/serve-mesh.mjs`
- Test: `tests/serve-mesh.test.mjs`

**Depends on:** agentic-sites:7, mcp-worker:2, frontend-data:3
**Effort:** medium
**Provides:** `startLocalMesh(options) -> Promise<LocalMeshHandle>`
**Requires:** `assembleSites(options) -> Promise<AssemblySummary>`, `resolveOrigins(mode, env) -> ResolvedOrigins`, `handleMcpRequest(request) -> Promise<Response>`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import { startLocalMesh } from "../scripts/serve-mesh.mjs";

      test("startLocalMesh serves all 4 origins with _headers CORS * and worker CSP", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          for (const key of ["dispatch", "solarCoop", "evFleet", "arbiter"]) {
            const url = mesh.origins[key];
            const res = await fetch(`${url}/agent-manifest.json`);
            assert.equal(res.status, 200, `${key} manifest failed`);
            assert.equal(res.headers.get("access-control-allow-origin"), "*", `${key} missing CORS *`);
            const workerRes = await fetch(`${url}/runtime/sandbox-worker.js`);
            assert.equal(workerRes.status, 200);
            assert.match(workerRes.headers.get("content-security-policy") ?? "", /script-src blob:/);
            const bridgeRes = await fetch(`${url}/bridge/action-bridge.html`);
            assert.equal(bridgeRes.status, 200);
            assert.equal(bridgeRes.headers.get("x-frame-options"), null);
          }
        } finally {
          await mesh.close();
        }
      });

      test("startLocalMesh serves live JSON-RPC /mcp endpoint with CORS *", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const health = await fetch(mesh.origins.mcp.replace(/\/mcp$/, "/health"));
          assert.equal(health.status, 200);
          assert.equal(health.headers.get("access-control-allow-origin"), "*");
          const rpc = await fetch(mesh.origins.mcp, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
          });
          assert.equal(rpc.status, 200);
          const json = await rpc.json();
          assert.equal(json.result.tools.length, 3);
        } finally {
          await mesh.close();
        }
      });

      test("dispatch manifest served by startLocalMesh references live local peer origins", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await fetch(`${mesh.origins.dispatch}/agent-manifest.json`);
          const manifest = await res.json();
          assert.ok(manifest.allowed_peers.includes(mesh.origins.solarCoop));
          assert.ok(manifest.allowed_peers.includes(mesh.origins.evFleet));
          assert.ok(manifest.allowed_peers.includes(mesh.origins.arbiter));
        } finally {
          await mesh.close();
        }
      });

      test("startLocalMesh serves dispatch data/index.js with valid JavaScript MIME type", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await fetch(`${mesh.origins.dispatch}/data/index.js`);
          assert.equal(res.status, 200);
          assert.match(res.headers.get("content-type") ?? "", /javascript/);
        } finally {
          await mesh.close();
        }
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/serve-mesh.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `scripts/serve-mesh.mjs`:
      ```js
      // @ts-check
      import http from "node:http";
      import fs from "node:fs";
      import os from "node:os";
      import path from "node:path";
      import { fileURLToPath } from "node:url";
      import { assembleSites, resolveOrigins } from "./assemble-sites.mjs";
      import { handleMcpRequest } from "../workers/mcp/src/mcp-handler.js";

      /** @type {Record<string, string>} */
      const MIME_TYPES = {
        ".html": "text/html; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".svg": "image/svg+xml",
        ".txt": "text/plain; charset=utf-8",
        ".png": "image/png",
      };

      /**
       * Parse a Cloudflare Pages `_headers` file into path -> header map.
       * @param {string} headersPath
       * @returns {Map<string, Record<string, string>>}
       */
      function parseHeadersFile(headersPath) {
        /** @type {Map<string, Record<string, string>>} */
        const map = new Map();
        if (!fs.existsSync(headersPath)) return map;
        let currentRoute = "";
        for (const rawLine of fs.readFileSync(headersPath, "utf8").split(/\r?\n/)) {
          const line = rawLine.trimEnd();
          if (!line.trim() || line.trim().startsWith("#")) continue;
          if (!line.startsWith(" ") && !line.startsWith("\t")) {
            currentRoute = line.trim();
            if (!map.has(currentRoute)) map.set(currentRoute, {});
          } else if (currentRoute) {
            const idx = line.indexOf(":");
            if (idx > 0) {
              const name = line.slice(0, idx).trim();
              const value = line.slice(idx + 1).trim();
              const bucket = map.get(currentRoute);
              if (bucket) bucket[name] = value;
            }
          }
        }
        return map;
      }

      /**
       * Create a static HTTP server for one assembled site directory honoring `_headers`.
       * @param {string} siteDir
       * @param {string} host
       * @param {number} port
       * @returns {Promise<{ server: http.Server, url: string }>}
       */
      function listenStaticSite(siteDir, host, port) {
        const headerRules = parseHeadersFile(path.join(siteDir, "_headers"));
        const server = http.createServer((req, res) => {
          const reqPath = new URL(req.url || "/", "http://127.0.0.1").pathname;
          const cleanPath = reqPath === "/" ? "/index.html" : reqPath;
          const absPath = path.resolve(siteDir, "." + cleanPath);
          if (!absPath.startsWith(path.resolve(siteDir)) || !fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
            res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("Not Found");
            return;
          }
          const ext = path.extname(absPath).toLowerCase();
          /** @type {Record<string, string>} */
          const headers = { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" };
          const routeHeaders = headerRules.get(reqPath) ?? headerRules.get(cleanPath);
          if (routeHeaders) Object.assign(headers, routeHeaders);
          res.writeHead(200, headers);
          fs.createReadStream(absPath).pipe(res);
        });

        return new Promise((resolve, reject) => {
          server.once("error", reject);
          server.listen(port, host, () => {
            const addr = server.address();
            const actualPort = typeof addr === "object" && addr ? addr.port : port;
            const formattedHost = host.includes(":") ? `[${host}]` : host;
            resolve({ server, url: `http://${formattedHost}:${actualPort}` });
          });
        });
      }

      /**
       * Create a local HTTP server wrapping workers/mcp/src/mcp-handler.js.
       * @param {string} host
       * @param {number} port
       * @returns {Promise<{ server: http.Server, url: string }>}
       */
      function listenMcpServer(host, port) {
        const server = http.createServer(async (req, res) => {
          const chunks = [];
          for await (const chunk of req) chunks.push(Buffer.from(chunk));
          const bodyBuf = Buffer.concat(chunks);
          const fullUrl = `http://${host}:${port}${req.url || "/"}`;
          const reqHeaders = new Headers();
          for (const [key, val] of Object.entries(req.headers)) {
            if (val === undefined) continue;
            if (Array.isArray(val)) {
              for (const item of val) reqHeaders.append(key, item);
            } else {
              reqHeaders.set(key, val);
            }
          }
          const webReq = new Request(fullUrl, {
            method: req.method || "GET",
            headers: reqHeaders,
            body: req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS" ? undefined : new Uint8Array(bodyBuf),
          });
          const webRes = await handleMcpRequest(webReq);
          /** @type {Record<string, string>} */
          const outHeaders = {};
          webRes.headers.forEach((v, k) => { outHeaders[k] = v; });
          res.writeHead(webRes.status, outHeaders);
          const arr = new Uint8Array(await webRes.arrayBuffer());
          res.end(arr);
        });

        return new Promise((resolve, reject) => {
          server.once("error", reject);
          server.listen(port, host, () => {
            const addr = server.address();
            const actualPort = typeof addr === "object" && addr ? addr.port : port;
            resolve({ server, url: `http://${host}:${actualPort}/mcp` });
          });
        });
      }

      /**
       * @typedef {{
       *   origins: { dispatch: string, solarCoop: string, evFleet: string, arbiter: string, mcp: string },
       *   outDir: string,
       *   close: () => Promise<void>,
       * }} LocalMeshHandle
       */

      /**
       * Assemble and launch all 4 local WattMesh origins + local /mcp server.
       * @param {{ ephemeralPorts?: boolean, outDir?: string }} [options]
       * @returns {Promise<LocalMeshHandle>}
       */
      export async function startLocalMesh(options = {}) {
        const outDir = options.outDir ?? fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-mesh-"));
        const defaults = resolveOrigins("local");
        const mcpPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.mcp).port || 4105);
        const dispatchPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.dispatch).port || 4101);
        const solarPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.solarCoop).port || 4102);
        const evPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.evFleet).port || 4103);
        const arbiterPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.arbiter).port || 4104);

        const mcpSrv = await listenMcpServer("127.0.0.1", mcpPort);
        // Reserve site ports first via listeners pointed at assembled directories
        fs.mkdirSync(path.join(outDir, "dispatch"), { recursive: true });
        fs.mkdirSync(path.join(outDir, "solar-coop"), { recursive: true });
        fs.mkdirSync(path.join(outDir, "ev-fleet"), { recursive: true });
        fs.mkdirSync(path.join(outDir, "arbiter"), { recursive: true });

        // First assemble with local defaults so _headers exist before creating static servers
        await assembleSites({ mode: "local", outDir });

        const dispatchSrv = await listenStaticSite(path.join(outDir, "dispatch"), "127.0.0.1", dispatchPort);
        const solarSrv = await listenStaticSite(path.join(outDir, "solar-coop"), "localhost", solarPort);
        const evSrv = await listenStaticSite(path.join(outDir, "ev-fleet"), "::1", evPort);
        const arbiterSrv = await listenStaticSite(path.join(outDir, "arbiter"), "127.0.0.1", arbiterPort);

        const origins = {
          dispatch: dispatchSrv.url,
          solarCoop: solarSrv.url,
          evFleet: evSrv.url,
          arbiter: arbiterSrv.url,
          mcp: mcpSrv.url,
        };

        // Re-assemble with the exact bound URLs (critical when ephemeralPorts is true)
        await assembleSites({
          mode: "local",
          outDir,
          env: {
            WATTMESH_DISPATCH_URL: origins.dispatch,
            WATTMESH_SOLAR_URL: origins.solarCoop,
            WATTMESH_EVFLEET_URL: origins.evFleet,
            WATTMESH_ARBITER_URL: origins.arbiter,
            WATTMESH_MCP_URL: origins.mcp,
          },
        });

        const servers = [dispatchSrv.server, solarSrv.server, evSrv.server, arbiterSrv.server, mcpSrv.server];
        return {
          origins,
          outDir,
          async close() {
            await Promise.all(servers.map((s) => new Promise((r) => s.close(() => r(undefined)))));
          },
        };
      }

      const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
      if (isCli) {
        startLocalMesh({ ephemeralPorts: false, outDir: "dist" })
          .then((m) => {
            console.log("WattMesh local 4-origin mesh running:");
            console.log(JSON.stringify(m.origins, null, 2));
          })
          .catch((err) => {
            console.error(err);
            process.exit(1);
          });
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/serve-mesh.test.mjs`
      Expected: # pass 4
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(conformance): add local 4-origin and MCP HTTP mesh server`

---

### Task 2: Build `scripts/run-conformance.mjs` (Cognizant `check_site.mjs` fetcher + Windows compatibility probe)

**Files:**
- Create: `scripts/run-conformance.mjs`
- Test: `tests/run-conformance.test.mjs`

**Depends on:** Task 1, agentic-sites:2, agentic-sites:7
**Effort:** high
**Provides:** `ensureConformanceSuite(cacheRoot) -> Promise<string>`, `runSiteConformance(options) -> Promise<ConformanceRunResult>`
**Requires:** `startLocalMesh(options) -> Promise<LocalMeshHandle>`, `vendor/wwaw-runtime (39 pinned files)`, `resolveOrigins(mode, env) -> ResolvedOrigins`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import path from "node:path";
      import {
        CONFORMANCE_FILES,
        ensureConformanceSuite,
        runSiteConformance,
      } from "../scripts/run-conformance.mjs";
      import { startLocalMesh } from "../scripts/serve-mesh.mjs";

      test("ensureConformanceSuite caches Cognizant check_site.mjs and links local vendored runtime", async () => {
        assert.equal(CONFORMANCE_FILES.length, 32);
        const checkPath = await ensureConformanceSuite(".cache/agentic-web");
        assert.ok(fs.existsSync(checkPath));
        assert.ok(fs.existsSync(path.join(".cache/agentic-web/skills/agentify-website/runtime/hocon.js")));
        assert.ok(fs.existsSync(path.join(".cache/agentic-web/skills/agentify-website/runtime/remote.js")));
      });

      test("runSiteConformance --files-only passes cleanly on local WattMesh Dispatch origin", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await runSiteConformance({
            url: `${mesh.origins.dispatch}/`,
            filesOnly: true,
          });
          assert.equal(res.exitCode, 0, `check_site --files-only failed:\n${res.stdout}\n${res.stderr}`);
          assert.equal(res.passed, true);
        } finally {
          await mesh.close();
        }
      });

      test("runSiteConformance probes local browser check on current OS and reports structured diagnostics", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await runSiteConformance({
            url: `${mesh.origins.dispatch}/`,
            localSite: true,
            filesOnly: false,
          });
          assert.equal(typeof res.platform, "string");
          assert.equal(typeof res.exitCode, "number");
          assert.equal(typeof res.windowsFallbackRecommended, "boolean");
          if (process.platform !== "win32") {
            assert.equal(res.passed, true, res.stdout + "\n" + res.stderr);
          } else {
            assert.ok(res.passed || res.windowsFallbackRecommended, `Unexpected failure:\n${res.stdout}\n${res.stderr}`);
          }
        } finally {
          await mesh.close();
        }
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/run-conformance.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `scripts/run-conformance.mjs`:
      ```js
      // @ts-check
      import fs from "node:fs";
      import path from "node:path";
      import { spawnSync } from "node:child_process";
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
       * @typedef {{
       *   url: string,
       *   platform: string,
       *   exitCode: number,
       *   passed: boolean,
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
        if (options.showBrowser) args.push("--show-browser");

        const child = spawnSync(process.execPath, args, {
          encoding: "utf8",
          timeout: 180000,
          env: { ...process.env, ...(options.env ?? {}) },
        });

        const stdout = child.stdout || "";
        const stderr = child.stderr || "";
        const exitCode = typeof child.status === "number" ? child.status : 1;

        let reportJson = null;
        try {
          reportJson = JSON.parse(stdout);
        } catch {
          reportJson = null;
        }

        const passed = exitCode === 0;
        const winPipeIssue =
          process.platform === "win32" &&
          !passed &&
          /chrome|chromium|pipe|EBUSY|EPERM|ENOENT|spawn/i.test(`${stdout}\n${stderr}`);

        return {
          url: options.url,
          platform: process.platform,
          exitCode,
          passed,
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
        const explicitUrl = process.argv.find((a) => /^https?:\/\//.test(a));
        const urlArg = explicitUrl ?? (localSite ? `${resolveOrigins("local").dispatch}/` : undefined);
        if (!urlArg) {
          console.error("Usage: node scripts/run-conformance.mjs <URL> [--files-only] [--local-site]");
          process.exit(1);
        }
        runSiteConformance({ url: urlArg, filesOnly, localSite })
          .then((r) => {
            console.log(r.stdout || r.stderr);
            process.exit(r.exitCode);
          })
          .catch((err) => {
            console.error(err);
            process.exit(1);
          });
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/run-conformance.test.mjs`
      Expected: # pass 3
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(conformance): add pinned Cognizant check_site runner and Windows probe`

---

### Task 3: Add Ubuntu Node 22 + Chromium GitHub Actions Stage-1 conformance workflow fallback

**Files:**
- Create: `.github/workflows/conformance.yml`
- Test: `tests/conformance-workflow.test.mjs`

**Depends on:** Task 2
**Effort:** low
**Model tier:** fast
**Provides:** `.github/workflows/conformance.yml`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";

      test("conformance workflow targets ubuntu-latest with Node 22 and Chromium", () => {
        const yml = fs.readFileSync(".github/workflows/conformance.yml", "utf8");
        assert.match(yml, /runs-on:\s*ubuntu-latest/);
        assert.match(yml, /node-version:\s*["']?22["']?/);
        assert.match(yml, /chromium|google-chrome/i);
      });

      test("conformance workflow runs typecheck, unit tests, and 4-origin check_site suite", () => {
        const yml = fs.readFileSync(".github/workflows/conformance.yml", "utf8");
        assert.match(yml, /npm run typecheck/);
        assert.match(yml, /npm test/);
        assert.match(yml, /mesh-conformance-e2e\.test\.mjs/);
      });

      test("conformance workflow never embeds literal API keys", () => {
        const yml = fs.readFileSync(".github/workflows/conformance.yml", "utf8");
        assert.equal(/(otk_|sk-[A-Za-z0-9]|AIza)/.test(yml), false);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/conformance-workflow.test.mjs`
      Expected: # fail 3
- [ ] **Step 3: Minimal implementation**
      Create `.github/workflows/conformance.yml`:
      ```yaml
      name: Stage 1 WWAW Conformance (Linux Chromium)

      on:
        push:
          branches: [main]
        pull_request:
          branches: [main]
        workflow_dispatch:

      jobs:
        conformance:
          runs-on: ubuntu-latest
          steps:
            - name: Checkout repository
              uses: actions/checkout@v4

            - name: Setup Node.js 22
              uses: actions/setup-node@v4
              with:
                node-version: "22"
                cache: npm

            - name: Install devDependencies
              run: npm ci

            - name: Verify Chromium availability
              run: |
                if ! command -v google-chrome >/dev/null && ! command -v chromium-browser >/dev/null && ! command -v chromium >/dev/null; then
                  sudo apt-get update && sudo apt-get install -y chromium-browser
                fi

            - name: Type-check and run unit tests
              run: |
                npm run typecheck
                npm test

            - name: Run 4-origin local Stage 1 conformance E2E
              run: node --test --test-reporter=tap tests/mesh-conformance-e2e.test.mjs
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `node --test --test-reporter=tap tests/conformance-workflow.test.mjs`
      Expected: # pass 3
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `ci(conformance): add Ubuntu Node 22 Chromium Stage-1 conformance workflow`

---

### Task 4: Author root `README.md` (`R1-web-app v1` locked schema with `TBD-post-build:` markers)

**Files:**
- Modify: `README.md`

**Depends on:** oss-toolkit:5, mcp-worker:2, agentic-sites:7, frontend-data:3, Task 2
**Effort:** medium
**Provides:** `README.md (R1-web-app v1)`
**Requires:** `packages/wwaw-adaptive-arbiter/README.md`, `createWattMeshController(options) -> WattMeshController`, `PRIVACY_DISCLOSURE_TEXT`

Schema: **`R1-web-app v1`** (no event overlay required; optional `## Contract addresses` omitted since WattMesh is pure open-web with zero blockchain).
Concrete stamp on line 1: `<!-- readme-schema: R1-web-app v1 -->`
Resolved heading list (exact order, verbatim):
1. `# WattMesh`
2. `## Demo`
3. `## What it does`
4. `## Quickstart`
5. `## Built at Open Agentic Web Challenge`
6. `## How it works`
7. `## Tech stack`
8. `## Run locally`
9. `## Roadmap`
10. `## License`

- [ ] **Step 1: Confirm current bootstrap README fails the `R1-web-app v1` check**
      Run: `$want = @('# WattMesh','## Demo','## What it does','## Quickstart','## Built at Open Agentic Web Challenge','## How it works','## Tech stack','## Run locally','## Roadmap','## License'); $stamp = '<!-- readme-schema: R1-web-app v1 -->'; $lines = Get-Content README.md -Encoding UTF8; if ($lines[0] -ceq $stamp) { 'PASS' } else { 'FAIL' }`
      Expected: FAIL
- [ ] **Step 2: Write `README.md` conforming verbatim to `R1-web-app v1`**
      ````markdown
      <!-- readme-schema: R1-web-app v1 -->
      # WattMesh

      4-origin Open Agentic Web community microgrid and V2G peak-shaving sealed-bid Pareto clearinghouse with Spec §7 adaptive UI and `wwaw-adaptive-arbiter`.

      ## Demo

      - **Demo Video (< 2:00 browser footage):** `TBD-post-build:demo-video-youtube-url`
      - **Primary Open Agentic Website (`WattMesh Dispatch`):** `TBD-post-build:dispatch-pages-url`
      - **Companion Peer 1 (`Suncrest Solar Co-op`):** `TBD-post-build:solar-coop-pages-url`
      - **Companion Peer 2 (`Metro EV Fleet Depot`):** `TBD-post-build:ev-fleet-pages-url`
      - **Companion Peer 3 (`ClearGrid Trusted Arbiter`):** `TBD-post-build:arbiter-pages-url`
      - **Live CORS MCP Endpoint (`/mcp` Worker):** `TBD-post-build:mcp-worker-url`
      - **Public Repository & Reusable OSS Toolkit:** `TBD-post-build:public-repo-url` ([`packages/wwaw-adaptive-arbiter`](./packages/wwaw-adaptive-arbiter/README.md))

      ## What it does

      During heatwaves and evening demand peaks, municipal grids fire dirty diesel peaker generators because community rooftop solar-battery cooperatives and bidirectional V2G electric-vehicle fleets cannot negotiate peak-shaving dispatch across separate websites without exposing private cost ceilings, member reserve prices, and fleet route schedules. **WattMesh** solves this across four independent WWAW MVP Profile 0.3 origins. It opens keyless into a live Open-Meteo Austin microgrid monitor, physically morphs on peak-hour + `Zero Diesel` selection into a sealed-bid Pareto negotiation arena with visitor consent cards (`onConsent`), CRUSE SVG Pareto charts, a real-time `sly_data` non-leak audit drawer, and a browser-confirmed (`effect: "irreversible"`) ECDSA P-256 + SHA-256 settlement receipt.

      ## Quickstart

      ```powershell
      npm install
      npm run typecheck
      npm test
      npm run assemble:local
      npm run serve:mesh
      ```

      Open the printed `dispatch` URL (`http://127.0.0.1:4101/`), click the **`17:00` peak hour**, toggle **`Zero Diesel`**, inspect the morphed Sealed-Bid Negotiation Arena and `sly_data` Audit Drawer, and confirm settlement to mint and verify a Web Crypto ECDSA P-256 receipt. Enter any BYOK key (`Connect with Otari` US/EU PKCE, OpenRouter, OpenAI, Anthropic, or Gemini) to run live 4-origin multi-agent browser orchestration.

      ## Built at Open Agentic Web Challenge

      - **Event:** Open Agentic Web Challenge (Cognizant AI Labs, November 2026 – January 2027)
      - **Competition Target:** Unified Main Competition — 1st Place Overall (Stage 1 `conformance/check_site.mjs` PASS + Stage 2 `Technological Implementation`, `Design`, `Potential Impact`, `Quality of the Idea`)
      - **Community OSS Deliverable:** [`packages/wwaw-adaptive-arbiter`](./packages/wwaw-adaptive-arbiter/README.md) — zero-dependency Apache-2.0 browser ES modules (`wwaw-morph.js` + `wwaw-sealed-arbiter.js`) built from scratch during the challenge for any Open Agentic Web site.
      - **Built during the event:** All four WWAW MVP 0.3 origins, multi-agent `.network.json` graphs, stateless CORS MCP Worker, live Open-Meteo integration, Spec §7 adaptive UI controller, deterministic Pareto clearing engine, Web Crypto receipts, and Stage-1 conformance harness were designed and built during the event.

      ## How it works

      ### 4-Origin Federated Topology
      1. **`WattMesh Dispatch` (Primary, 4 agents):** `grid_coordinator`, `forecast_analyst`, `mandate_negotiator`, `settlement_officer` orchestrating live Open-Meteo telemetry, CRUSE charts, cross-origin peer calls (`≤ 3` peers per turn), and browser-confirmed `commit_dispatch_settlement` (`effect: "irreversible"`). The UI binds to `createWattMeshController` (`sites/dispatch/data/index.js`) for keyless live previews and WWAW runtime hooks.
      2. **`Suncrest Solar Co-op` (Peer 1, 2 agents):** Computes available rooftop PV + stationary battery kW from live Open-Meteo `shortwave_radiation`, exposing read-only bridge action `get_solar_supply_offer` (`callerOrigins: ["*"]`).
      3. **`Metro EV Fleet Depot` (Peer 2, 2 agents):** Computes bidirectional V2G depot headroom via bridge action `get_v2g_discharge_offer`, keeping vehicle route IDs and minimum SoC floors inside protocol `sly_data` compartments.
      4. **`ClearGrid Trusted Arbiter` (Peer 3, 2 agents + Live CORS `/mcp` Worker):** Computes the deterministic multi-objective Pareto frontier (`¢/kWh`, `kg CO₂` avoided vs. `0.625 kg/kWh` diesel peaker, asset fairness) and cryptographically verifies ECDSA P-256 receipts via JSON-RPC 2.0 MCP (with transparent browser fallback).

      ### Honest `sly_data` Privacy Scope
      > Privacy scope: Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (`max_clearing_cents_kwh`, `critical_feeder_id`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`) are enforced as protocol-level `sly_data` compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or `to_upstream`/`from_downstream` allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools.

      ## Tech stack

      - **Protocol & Browser Runtime:** WWAW MVP Profile 0.3 (`cognizant-ai-labs/agentic-web` patched `skills/agentify-website/runtime/` pinned to commit `2775370b`), CRUSE v1 generative UI, A2A `/.well-known/agent-card.json` + NANDA `agentFacts`.
      - **Core Language & Tooling:** Pure browser ES modules (zero bundler), Node.js `v22.23.4` (`node:test`), local `typescript ^5.7.3` (`tsc --noEmit` with `strict` + `checkJs`), Web Crypto API (`SHA-256` + `ECDSA P-256`).
      - **Live Data & Hosting (\$0):** Open-Meteo Forecast API (`api.open-meteo.com`, zero key, `ACAO: *`) + verified offline fixtures; Cloudflare Pages (4 static origins with `_headers` CORS `*` & strict sandbox worker CSP) + Cloudflare Workers (`wrangler ^4.0.0`, stateless `/mcp` JSON-RPC 2.0 endpoint).
      - **BYOK Inference:** Mozilla Otari (`https://api.otari.ai/api/v1`, `Connect with Otari` US/EU PKCE, default `alibaba/qwen3.8-flash`), OpenRouter, OpenAI, Anthropic, and Google AI Studio Gemini.

      ## Run locally

      ### Commands
      ```powershell
      npm install
      npm run typecheck
      npm test
      npm run assemble:local
      npm run serve:mesh
      ```

      ### Configurable Origin & Conformance Environment Variables (Names Only — Never Commit Values)

      | Variable | Purpose |
      |---|---|
      | `WATTMESH_DISPATCH_URL` | Override primary `WattMesh Dispatch` origin URL at assembly time |
      | `WATTMESH_SOLAR_URL` | Override `Suncrest Solar Co-op` peer origin URL at assembly time |
      | `WATTMESH_EVFLEET_URL` | Override `Metro EV Fleet Depot` peer origin URL at assembly time |
      | `WATTMESH_ARBITER_URL` | Override `ClearGrid Trusted Arbiter` peer origin URL at assembly time |
      | `WATTMESH_MCP_URL` | Override ClearGrid stateless `/mcp` Worker endpoint URL at assembly time |
      | `CONFORMANCE_OTARI_API_KEY` | Optional BYOK key used ONLY when running Stage-1 `conformance/check_site.mjs` live model checks |

      ## Roadmap

      - **Known Limitations:** Live weather-derived feeder load is a transparent open-data model (not live utility SCADA/IEEE 2030.5 control), and browser-executed WWAW peer networks rely on protocol-level `sly_data` compartments rather than server-side TEE enclaves.
      - **Next Steps:** Add optional IEEE 2030.5 / OpenADR 3.0 read-only tariff adapters, publish `wwaw-adaptive-arbiter` to npm, and register all four origins with MIT Project NANDA's `NandaIndex`.

      ## License

      Apache License 2.0 — see [`packages/wwaw-adaptive-arbiter/LICENSE`](./packages/wwaw-adaptive-arbiter/LICENSE). Vendored Cognizant WWAW browser runtime files retain their upstream Apache-2.0 license (`vendor/wwaw-runtime/LICENSE.txt`).
      ````
- [ ] **Step 3: Run the locked `R1-web-app v1` schema conformance check**
      Run: `$want = @('# WattMesh','## Demo','## What it does','## Quickstart','## Built at Open Agentic Web Challenge','## How it works','## Tech stack','## Run locally','## Roadmap','## License'); $stamp = '<!-- readme-schema: R1-web-app v1 -->'; $lines = Get-Content README.md -Encoding UTF8; $fence = ([char]96).ToString() * 3; $inFence = $false; $got = foreach ($l in $lines) { if ($l.StartsWith($fence)) { $inFence = -not $inFence } elseif (-not $inFence -and $l -cmatch '^#{1,2} ') { $l } }; $ok = ($got.Count -eq $want.Count); if ($ok) { for ($i = 0; $i -lt $want.Count; $i++) { if ($got[$i] -cne $want[$i]) { $ok = $false } } }; if ($ok -and ($lines[0] -ceq $stamp)) { 'PASS' } else { 'FAIL' }`
      Expected: PASS
- [ ] **Step 4: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `docs: author schema-locked R1-web-app v1 root README`

---

### Task 5: Verify all 4 local origins against Cognizant `conformance/check_site.mjs`

**Files:**
- Test: `tests/mesh-conformance-e2e.test.mjs`

**Depends on:** Task 2, Task 3, Task 4, frontend-ui:6
**Effort:** high
**Provides:** `local 4-origin Stage-1 conformance verification`
**Requires:** `startLocalMesh(options) -> Promise<LocalMeshHandle>`, `runSiteConformance(options) -> Promise<ConformanceRunResult>`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import { startLocalMesh } from "../scripts/serve-mesh.mjs";
      import { runSiteConformance } from "../scripts/run-conformance.mjs";

      test("all 4 assembled local origins pass Cognizant check_site.mjs --files-only with 0 errors", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          for (const key of ["dispatch", "solarCoop", "evFleet", "arbiter"]) {
            const res = await runSiteConformance({ url: `${mesh.origins[key]}/`, filesOnly: true });
            assert.equal(res.passed, true, `${key} failed --files-only:\n${res.stdout}\n${res.stderr}`);
          }
        } finally {
          await mesh.close();
        }
      });

      test("primary dispatch origin passes local browser page check (or flags Windows CI fallback cleanly)", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await runSiteConformance({ url: `${mesh.origins.dispatch}/`, localSite: true });
          if (process.platform === "win32" && res.windowsFallbackRecommended) {
            assert.equal(res.windowsFallbackRecommended, true);
          } else {
            assert.equal(res.passed, true, `dispatch page check failed:\n${res.stdout}\n${res.stderr}`);
          }
        } finally {
          await mesh.close();
        }
      });

      test("solar-coop and ev-fleet peer origins pass local browser check (or flag Windows CI fallback)", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          for (const key of ["solarCoop", "evFleet"]) {
            const res = await runSiteConformance({ url: `${mesh.origins[key]}/`, localSite: true });
            if (process.platform === "win32" && res.windowsFallbackRecommended) {
              assert.equal(res.windowsFallbackRecommended, true);
            } else {
              assert.equal(res.passed, true, `${key} page check failed:\n${res.stdout}\n${res.stderr}`);
            }
          }
        } finally {
          await mesh.close();
        }
      });

      test("arbiter origin passes local browser check with live local MCP server bound", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await runSiteConformance({ url: `${mesh.origins.arbiter}/`, localSite: true });
          if (process.platform === "win32" && res.windowsFallbackRecommended) {
            assert.equal(res.windowsFallbackRecommended, true);
          } else {
            assert.equal(res.passed, true, `arbiter page check failed:\n${res.stdout}\n${res.stderr}`);
          }
        } finally {
          await mesh.close();
        }
      });
      ```
- [ ] **Step 2: Verify all 4 local origins pass conformance**
      Run: `node --test --test-reporter=tap tests/mesh-conformance-e2e.test.mjs`
      Expected: # pass 4
- [ ] **Step 3: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `test(conformance): verify 4-origin local mesh against Cognizant check_site suite`

---

### Task 6: Deploy stateless `/mcp` Cloudflare Worker (`human_gate: true`)

**Files:**
- Modify: `config/origins.json`

**Depends on:** Task 5
**Effort:** high
**Model tier:** top
**Provides:** `live WATTMESH_MCP_URL (/mcp Worker deployed)`
**Requires:** `workers/mcp/wrangler.toml`, `local 4-origin Stage-1 conformance verification`

> **HUMAN GATE (`gate_profile: "deploy"`):** Never auto-dispatched to an executor subagent. Run by the user or Step 3 `/gate-concierge` with explicit per-gate consent.

- [ ] **Step 1: Authenticate Wrangler and deploy `workers/mcp` (human / consented gate-concierge)**
      Run: `npx wrangler login; npx wrangler deploy --config workers/mcp/wrangler.toml`
      Expected: Deployed `https://wattmesh-mcp.<account-subdomain>.workers.dev` URL printed by Wrangler.
- [ ] **Step 2: Record the live `/mcp` URL in `config/origins.json` (`production.mcp`)**
      Update `config/origins.json` so `production.mcp` equals the exact deployed `https://<worker-host>/mcp` URL.
- [ ] **Step 3: Verify live `/health` endpoint returns `ok: true` with CORS `*`**
      Run: `node -e "const fs=require('node:fs'); const o=JSON.parse(fs.readFileSync('config/origins.json','utf8')).production; fetch(o.mcp.replace(/\/mcp$/,'/health')).then(async r=>{const j=await r.json(); if(!r.ok||r.headers.get('access-control-allow-origin')!=='*'||!j.ok)process.exit(1); console.log('MCP_LIVE_OK');})"`
      Expected: MCP_LIVE_OK
- [ ] **Step 4: Commit (orchestrator-performed — executor skips this)**
      Message: `chore(deploy): record live ClearGrid MCP Worker URL in config/origins.json`

---

### Task 7: Deploy 4 Cloudflare Pages origins and reconcile `config/origins.json` (`human_gate: true`)

**Files:**
- Modify: `config/origins.json`

**Depends on:** Task 6
**Effort:** high
**Model tier:** top
**Provides:** `live 4-origin Cloudflare Pages URLs`
**Requires:** `live WATTMESH_MCP_URL (/mcp Worker deployed)`, `assembleSites(options) -> Promise<AssemblySummary>`

> **HUMAN GATE (`gate_profile: "deploy"`):** Never auto-dispatched to an executor subagent. Run by the user or Step 3 `/gate-concierge` with explicit per-gate consent. If any `wattmesh*.pages.dev` project slug is already taken on Cloudflare Pages, pick an available slug, update `config/origins.json`, re-run `npm run assemble:prod`, and re-deploy so every `allowed_peers`, `links.json`, and `agent-card.json` references the exact live HTTPS origins.

- [ ] **Step 1: Assemble production bundles and create/deploy 4 Cloudflare Pages projects (human / consented gate-concierge)**
      Run: `npm run assemble:prod; npx wrangler pages deploy dist/dispatch --project-name wattmesh; npx wrangler pages deploy dist/solar-coop --project-name wattmesh-solar; npx wrangler pages deploy dist/ev-fleet --project-name wattmesh-evfleet; npx wrangler pages deploy dist/arbiter --project-name wattmesh-arbiter`
      Expected: Four live `https://*.pages.dev` URLs printed; if any slug changed, update `config/origins.json`, re-run `npm run assemble:prod`, and re-deploy affected origins.
- [ ] **Step 2: Verify all 4 live HTTPS origins serve `/agent-manifest.json` with `Access-Control-Allow-Origin: *`**
      Run: `node -e "const fs=require('node:fs'); const o=JSON.parse(fs.readFileSync('config/origins.json','utf8')).production; Promise.all(['dispatch','solarCoop','evFleet','arbiter'].map(k=>fetch(o[k]+'/agent-manifest.json').then(r=>{if(!r.ok||r.headers.get('access-control-allow-origin')!=='*')throw new Error(k);}))).then(()=>console.log('PAGES_4_ORIGINS_OK'))"`
      Expected: PAGES_4_ORIGINS_OK
- [ ] **Step 3: Commit (orchestrator-performed — executor skips this)**
      Message: `chore(deploy): record live 4-origin Cloudflare Pages URLs in config/origins.json`

---

### Task 8: Run live Stage-1 `conformance/check_site.mjs` with real BYOK/Otari key across all 4 HTTPS origins (`human_gate: true`)

**Files:**
- Create: `docs/gates/stage1-conformance-report.json`

**Depends on:** Task 7
**Effort:** high
**Model tier:** top
**Provides:** `docs/gates/stage1-conformance-report.json (28/28 PASS)`
**Requires:** `live 4-origin Cloudflare Pages URLs`, `runSiteConformance(options) -> Promise<ConformanceRunResult>`

> **HUMAN GATE (`gate_profile: "secret"`):** Uses the user's real BYOK key via environment variable (`CONFORMANCE_OTARI_API_KEY`, `CONFORMANCE_OPENROUTER_API_KEY`, or `CONFORMANCE_OPENAI_API_KEY` — NEVER printed or committed). On Windows, if Chrome CDP pipe cleanup misbehaves, run the identical command in WSL or GitHub Actions Ubuntu CI and save the sanitized JSON verdict summary (zero API keys) into `docs/gates/stage1-conformance-report.json`.

- [ ] **Step 1: Execute live `check_site.mjs` against all 4 deployed HTTPS origins with real BYOK env var (`CONFORMANCE_OTARI_API_KEY`, `CONFORMANCE_OPENROUTER_API_KEY`, or `CONFORMANCE_OPENAI_API_KEY` set in shell)**
      Run: `node -e "(async()=>{const fs=require('node:fs'); const {runSiteConformance}=await import('./scripts/run-conformance.mjs'); const o=JSON.parse(fs.readFileSync('config/origins.json','utf8')).production; const results={}; for (const k of ['dispatch','solarCoop','evFleet','arbiter']) { const r=await runSiteConformance({url:o[k]+'/'}); results[k]={url:o[k]+'/',passed:r.passed,exitCode:r.exitCode}; } const allPassed=Object.values(results).every(v=>v.passed); fs.mkdirSync('docs/gates',{recursive:true}); fs.writeFileSync('docs/gates/stage1-conformance-report.json', JSON.stringify({checkedAt:new Date().toISOString(),allPassed,results},null,2)+'\n');})().catch(e=>{console.error(e);process.exit(1);})"`
      Expected: `docs/gates/stage1-conformance-report.json` written with `allPassed: true`.
- [ ] **Step 2: Verify the saved Stage-1 conformance report records all 4 origins PASS**
      Run: `node -e "const fs=require('node:fs'); const r=JSON.parse(fs.readFileSync('docs/gates/stage1-conformance-report.json','utf8')); if(!r.allPassed)process.exit(1); console.log('STAGE1_28_PASS')"`
      Expected: STAGE1_28_PASS
- [ ] **Step 3: Commit (orchestrator-performed — executor skips this)**
      Message: `docs(gates): record verified Stage-1 live conformance report`

---

### Task 9: Flip `Dotman-Bei/wattmesh` repository visibility to public (`human_gate: true`)

**Files:**
- None (verification-only task)

**Depends on:** Task 8
**Effort:** medium
**Model tier:** top
**Provides:** `public Dotman-Bei/wattmesh repository`
**Requires:** `docs/gates/stage1-conformance-report.json (28/28 PASS)`

> **HUMAN GATE (`gate_profile: "account"`, `allow_empty: true`):** Confirm zero secrets exist in git history, then flip `Dotman-Bei/wattmesh` to public via `gh repo edit Dotman-Bei/wattmesh --visibility public --accept-visibility-change-consequences` so judges can inspect `packages/wwaw-adaptive-arbiter` (Apache-2.0) directly.

- [ ] **Step 1: Verify zero `.env` or secret files are tracked, then flip visibility to public (human / consented gate-concierge)**
      Run: `gh repo edit Dotman-Bei/wattmesh --visibility public --accept-visibility-change-consequences`
      Expected: Repository visibility changed to `PUBLIC`.
- [ ] **Step 2: Confirm `Dotman-Bei/wattmesh` is public**
      Run: `gh repo view Dotman-Bei/wattmesh --json visibility --jq .visibility`
      Expected: PUBLIC
- [ ] **Step 3: Commit (orchestrator-performed — executor skips this)**
      Message: `chore(gates): verify Dotman-Bei/wattmesh public visibility`

---

### Task 10: Finalize `docs/gates/submission-draft.md`, resolve README `TBD-post-build:` markers, and submit Devpost entry (`human_gate: true`)

**Files:**
- Modify: `docs/gates/submission-draft.md`
- Modify: `README.md`

**Depends on:** Task 9
**Effort:** high
**Model tier:** top
**Provides:** `submitted Devpost entry and finalized README`
**Requires:** `public Dotman-Bei/wattmesh repository`, `README.md (R1-web-app v1)`

> **HUMAN GATE (`gate_profile: "submission"`):** Replace every `TBD-post-build:` marker in `README.md` and `docs/gates/submission-draft.md` with the verified live 4-origin URLs, live `/mcp` Worker URL, `< 2:00` YouTube demo video URL (from Step 2.5 `/demo-studio`), public GitHub URL, and (if Otari was used) user's Otari email + 1–2 sentence constructive feedback. Submit via Devpost (`https://cognizant-agenticweb.devpost.com/`) before Monday, January 11, 2027 @ `8:00 am PT`, and optionally open a PR adding WattMesh to `cognizant-ai-labs/agentic-web` `docs/agentic_websites.md`.

- [ ] **Step 1: Resolve all `TBD-post-build:` markers in `README.md` and `docs/gates/submission-draft.md` and submit on Devpost**
      Populate every live URL, demo video URL, and Otari feedback field, verify all 4 origins stay live through Jan 18, 2027 (`5:00 pm PT`), and submit on Devpost.
- [ ] **Step 2: Confirm zero unresolved `TBD-post-build:` markers remain**
      Run: `node -e "const fs=require('node:fs'); const d=fs.readFileSync('docs/gates/submission-draft.md','utf8'); const r=fs.readFileSync('README.md','utf8'); if(/TBD-post-build:/i.test(d)||/TBD-post-build:/i.test(r))process.exit(1); console.log('SUBMISSION_READY')"`
      Expected: SUBMISSION_READY
- [ ] **Step 3: Commit (orchestrator-performed — executor skips this)**
      Message: `docs(gates): finalize Devpost submission draft and post-build README links`
