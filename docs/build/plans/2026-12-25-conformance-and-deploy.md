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

### Task 1.5: Switch dispatch to Cognizant reference driver mode and fix negotiate-mode contrast

**Files:**
- Modify: `sites/dispatch/index.html`
- Modify: `sites/dispatch/console.html`
- Modify: `sites/dispatch/ui/workbench.js`
- Modify: `sites/shared/tokens.css`
- Modify: `sites/dispatch/styles.css`
- Modify: `docs/design/build/dispatch-landing-desktop.png`
- Modify: `docs/design/build/dispatch-landing-mobile.png`
- Modify: `docs/design/build/dispatch-negotiate-desktop.png`
- Modify: `docs/design/build/dispatch-console-desktop.png`
- Modify: `docs/design/build/dispatch-console-mobile.png`
- Modify: `docs/design/build/solar-coop-desktop.png`
- Modify: `docs/design/build/ev-fleet-desktop.png`
- Modify: `docs/design/build/arbiter-desktop.png`
- Test: `tests/dispatch-site.test.mjs`
- Test: `tests/frontend-workbench.test.mjs`
- Test: `tests/frontend-dispatch-pages.test.mjs`

**Depends on:** frontend-ui:6, Task 1
**Effort:** medium
**Provides:** `dispatch reference-mode driver readiness and negotiate-mode contrast fix`
**Requires:** `sites/dispatch/index.html (Spade landing + embedded arena)`, `sites/dispatch/console.html (Spade full workbench)`, `mountWattMeshWorkbench(options) -> Promise<MountedWorkbench>`, `sites/dispatch/styles.css`, `sites/shared/tokens.css`, `scripts/verify-ui-visuals.mjs`

- [ ] **Step 1: Update unit tests to assert reference driver mode (no `data-agent-check="start"`) and negotiate-mode daylight contrast**
      1. In `tests/dispatch-site.test.mjs`, replace the final test block (`test("dispatch index.html and console.html include agent-manifest link, light-DOM #agent-app, and safe data-agent-check start label", ...)`) with:
      ```js
      test("dispatch index.html and console.html include agent-manifest link, light-DOM #agent-app, reference driver mode, and safe #btn-analyze-peak label", () => {
        const idx = fs.readFileSync("sites/dispatch/index.html", "utf8");
        const con = fs.readFileSync("sites/dispatch/console.html", "utf8");
        for (const html of [idx, con]) {
          assert.match(html, /<link rel="agent-manifest" href="\/agent-manifest\.json">/);
          assert.match(html, /id="agent-app"/);
          assert.match(html, /id="btn-analyze-peak"[^>]*>Analyze Peak Window<\/button>/);
          assert.equal(html.includes('data-agent-check="start"'), false);
          assert.equal(/id="btn-analyze-peak"[^>]*>(?:[^<]*)(sign in|log in|connect with|pay|buy|checkout|delete|remove)/i.test(html), false);
        }
      });
      ```
      2. In `tests/frontend-workbench.test.mjs`, update the first three tests so `#btn-analyze-peak` is queried by `id` (without `data-agent-check="start"`), and append a 6th test asserting negotiate-mode CSS contrast rules:
      ```js
      test("workbench.js never uses innerHTML or data-agent-check=start and styles.css implements Spade landing + arena layout rules", () => {
        const js = fs.readFileSync("sites/dispatch/ui/workbench.js", "utf8");
        const css = fs.readFileSync("sites/dispatch/styles.css", "utf8");
        assert.equal(/innerHTML/.test(js), false);
        assert.equal(/data-agent-check/.test(js), false);
        assert.match(css, /\.wm-nav/);
        assert.match(css, /\.wm-hero/);
        assert.match(css, /\.wm-arena-frame/);
        assert.match(css, /\.wm-audit-console/);
        assert.match(css, /\.wm-receipt-card/);
      });

      test("mountWattMeshWorkbench loads Austin telemetry in calm monitor mode with #btn-analyze-peak trigger", async () => {
        const doc = createStubDocument();
        const mounted = await mountWattMeshWorkbench({
          doc: /** @type {unknown} */ (doc),
          mountEl: /** @type {unknown} */ (doc.mount),
          rootEl: /** @type {unknown} */ (doc.body),
          fetchImpl: mockFetch,
          bootRuntime: false,
        });
        assert.equal(mounted.controller.getState().mode, "monitor");
        assert.equal(doc.body.getAttribute("data-wwaw-mode"), "monitor");
        const startBtn = doc.mount.queryAll((n) => n.id === "btn-analyze-peak")[0];
        assert.ok(startBtn);
        assert.equal(startBtn.getAttribute("data-agent-check"), null);
        assert.equal(startBtn.textContent, "Analyze Peak Window");
      });

      test("clicking Analyze Peak Window morphs monitor -> negotiate and renders 0-leak sly_data disclosure", async () => {
        const doc = createStubDocument();
        const mounted = await mountWattMeshWorkbench({
          doc: /** @type {unknown} */ (doc),
          mountEl: /** @type {unknown} */ (doc.mount),
          rootEl: /** @type {unknown} */ (doc.body),
          fetchImpl: mockFetch,
          bootRuntime: false,
        });
        const startBtn = doc.mount.queryAll((n) => n.id === "btn-analyze-peak")[0];
        startBtn.dispatchEvent({ type: "click" });
        assert.equal(mounted.controller.getState().mode, "negotiate");
        assert.equal(doc.body.getAttribute("data-wwaw-mode"), "negotiate");
        const fullText = doc.mount.allText();
        assert.ok(fullText.includes("0 PRIVATE FIELDS LEAKED"));
        assert.ok(fullText.includes(PRIVACY_DISCLOSURE_TEXT));
      });
      ```
      Append after the 5th test in `tests/frontend-workbench.test.mjs`:
      ```js
      test("negotiate-mode CSS preserves dark #090F05 ink on .wm-nav .wm-btn-secondary and .wm-origin-card", () => {
        const tokens = fs.readFileSync("sites/shared/tokens.css", "utf8");
        const styles = fs.readFileSync("sites/dispatch/styles.css", "utf8");
        assert.equal(/\[data-wwaw-mode="negotiate"\]\s+\.wm-btn-secondary\b/.test(tokens), false);
        assert.match(tokens, /\[data-wwaw-mode="negotiate"\]\s+\.wm-arena-frame\s+\.wm-btn-secondary/);
        assert.match(styles, /\[data-wwaw-mode="negotiate"\]\s+\.wm-nav\s+\.wm-btn-secondary[\s\S]*?color:\s*(var\(--wm-text\)|#090F05)/i);
        assert.match(styles, /\[data-wwaw-mode="negotiate"\]\s+\.wm-origin-card[\s\S]*?color:\s*(var\(--wm-text\)|#090F05)/i);
      });
      ```
      3. In `tests/frontend-dispatch-pages.test.mjs`, replace the 3rd test block with:
      ```js
      test("dispatch HTML pages use Cognizant reference driver mode, keep safe Analyze Peak Window button, and contain zero reference brand leakage", () => {
        for (const file of ["sites/dispatch/index.html", "sites/dispatch/console.html"]) {
          const html = fs.readFileSync(file, "utf8");
          assert.equal(html.includes('data-agent-check="start"'), false, `${file} must not emit data-agent-check="start"`);
          assert.match(html, /id="btn-analyze-peak"[^>]*>Analyze Peak Window<\/button>/);
          assert.equal(/id="btn-analyze-peak"[^>]*>(?:[^<]*)(sign in|log in|connect with|pay|buy|checkout|delete|remove)/i.test(html), false);
          assert.equal(/\bSpade\b/i.test(html), false, `Found reference brand name in ${file}`);
        }
      });
      ```
- [ ] **Step 2: Run to confirm the updated tests fail before implementation**
      Run: `node --test --test-reporter=tap tests/dispatch-site.test.mjs tests/frontend-workbench.test.mjs tests/frontend-dispatch-pages.test.mjs`
      Expected: # fail 5
- [ ] **Step 3: Remove `data-agent-check="start"` and fix negotiate-mode contrast**
      1. In `sites/dispatch/index.html`, change the `#btn-analyze-peak` button inside `#microgrid-workbench` from:
      ```html
              <button type="button" id="btn-analyze-peak" class="wm-btn wm-btn-primary" data-agent-check="start">Analyze Peak Window</button>
      ```
      to:
      ```html
              <button type="button" id="btn-analyze-peak" class="wm-btn wm-btn-primary">Analyze Peak Window</button>
      ```
      2. In `sites/dispatch/console.html`, change the `#btn-analyze-peak` button inside `#microgrid-workbench` from:
      ```html
            <button type="button" id="btn-analyze-peak" class="wm-btn wm-btn-primary" data-agent-check="start">Analyze Peak Window</button>
      ```
      to:
      ```html
            <button type="button" id="btn-analyze-peak" class="wm-btn wm-btn-primary">Analyze Peak Window</button>
      ```
      3. In `sites/dispatch/ui/workbench.js`, remove the line `startBtn.setAttribute("data-agent-check", "start");` inside `mountWattMeshWorkbench` (keeping `startBtn.id = "btn-analyze-peak";`, `startBtn.setAttribute("type", "button");`, and label `"Analyze Peak Window"`).
      4. In `sites/shared/tokens.css`, scope the negotiate/settled `.wm-btn-secondary` dark-surface rule to `.wm-arena-frame` so daylight controls outside the arena keep `#090F05` ink:
      ```css
      [data-wwaw-mode="negotiate"] .wm-arena-frame .wm-btn-secondary,
      [data-wwaw-mode="settled"] .wm-arena-frame .wm-btn-secondary {
        background: transparent;
        color: var(--wm-forest-text);
        border-color: var(--wm-forest-border);
      }
      ```
      5. In `sites/dispatch/styles.css`, add explicit daylight-surface contrast locks under `.wm-nav` and `.wm-origin-card` so `.wm-nav .wm-btn-secondary`, `.wm-origin-card`, and daylight `.wm-bracket` labels keep `#090F05` / `#4A5B38` ink on white/sage surfaces when `body[data-wwaw-mode="negotiate"]` or `settled` is active:
      ```css
      [data-wwaw-mode="negotiate"] .wm-nav .wm-btn-secondary,
      [data-wwaw-mode="settled"] .wm-nav .wm-btn-secondary {
        background: var(--wm-surface-subtle);
        color: #090F05;
        border-color: var(--wm-border);
      }
      ```
      and update `.wm-origin-card` + daylight negotiate overrides:
      ```css
      .wm-origin-card {
        padding: 18px;
        background: var(--wm-canvas);
        color: #090F05;
        border-color: var(--wm-border);
      }

      [data-wwaw-mode="negotiate"] .wm-origin-card,
      [data-wwaw-mode="settled"] .wm-origin-card {
        background: var(--wm-canvas);
        color: #090F05;
        border-color: var(--wm-border);
      }

      [data-wwaw-mode="negotiate"] .wm-origin-card::before,
      [data-wwaw-mode="negotiate"] .wm-origin-card::after,
      [data-wwaw-mode="settled"] .wm-origin-card::before,
      [data-wwaw-mode="settled"] .wm-origin-card::after {
        border-color: var(--wm-border-strong);
      }

      [data-wwaw-mode="negotiate"] .wm-origin-card .wm-bracket,
      [data-wwaw-mode="settled"] .wm-origin-card .wm-bracket,
      [data-wwaw-mode="negotiate"] .wm-arch-copy .wm-bracket,
      [data-wwaw-mode="settled"] .wm-arch-copy .wm-bracket,
      [data-wwaw-mode="negotiate"] .wm-runtime-dock .wm-bracket,
      [data-wwaw-mode="settled"] .wm-runtime-dock .wm-bracket,
      [data-wwaw-mode="negotiate"] .wm-nav .wm-bracket,
      [data-wwaw-mode="settled"] .wm-nav .wm-bracket {
        color: var(--wm-text-muted);
      }
      ```
- [ ] **Step 4: Re-assemble `dist/`, typecheck, run dispatch/workbench tests, and refresh visual screenshots**
      Run: `npm run assemble:local; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/dispatch-site.test.mjs tests/frontend-workbench.test.mjs tests/frontend-dispatch-pages.test.mjs tests/visual-verification.test.mjs`
      Expected: # pass 16
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `fix(dispatch): use Cognizant reference driver mode and fix negotiate-mode contrast`

---

### Task 2: Build `scripts/run-conformance.mjs` (Cognizant `check_site.mjs` fetcher + Windows compatibility probe)

**Files:**
- Create: `scripts/run-conformance.mjs`
- Test: `tests/run-conformance.test.mjs`

**Depends on:** Task 1.5, Task 1, agentic-sites:2, agentic-sites:7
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

      test("runSiteConformance --files-only reports filesPassed === true on local WattMesh Dispatch origin", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await runSiteConformance({
            url: `${mesh.origins.dispatch}/`,
            filesOnly: true,
          });
          assert.equal(res.filesPassed, true, `check_site --files-only failed:\n${res.stdout}\n${res.stderr}`);
          assert.equal(
            /** @type {{ page?: { not_run?: string } }} */ (res.reportJson)?.page?.not_run,
            "files-only",
          );
        } finally {
          await mesh.close();
        }
      });

      test("runSiteConformance passes local browser check with scriptedOnly: true on WattMesh Dispatch origin", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await runSiteConformance({
            url: `${mesh.origins.dispatch}/`,
            localSite: true,
            scriptedOnly: true,
          });
          assert.equal(typeof res.platform, "string");
          assert.equal(typeof res.exitCode, "number");
          assert.equal(typeof res.windowsFallbackRecommended, "boolean");
          assert.equal(res.exitCode, 0, `check_site --local-site --scripted-only failed:\n${res.stdout}\n${res.stderr}`);
          assert.equal(res.passed, true, `check_site --local-site --scripted-only failed:\n${res.stdout}\n${res.stderr}`);
          assert.equal(res.filesPassed, true);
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
            assert.equal(res.filesPassed, true, `${key} failed --files-only:\n${res.stdout}\n${res.stderr}`);
          }
        } finally {
          await mesh.close();
        }
      });

      test("primary dispatch origin passes local browser page check with scriptedOnly: true", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await runSiteConformance({
            url: `${mesh.origins.dispatch}/`,
            localSite: true,
            scriptedOnly: true,
          });
          assert.equal(res.exitCode, 0, `dispatch page check failed:\n${res.stdout}\n${res.stderr}`);
          assert.equal(res.passed, true, `dispatch page check failed:\n${res.stdout}\n${res.stderr}`);
        } finally {
          await mesh.close();
        }
      });

      test("solar-coop and ev-fleet peer origins pass local browser check with scriptedOnly: true", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          for (const key of ["solarCoop", "evFleet"]) {
            const res = await runSiteConformance({
              url: `${mesh.origins[key]}/`,
              localSite: true,
              scriptedOnly: true,
            });
            assert.equal(res.exitCode, 0, `${key} page check failed:\n${res.stdout}\n${res.stderr}`);
            assert.equal(res.passed, true, `${key} page check failed:\n${res.stdout}\n${res.stderr}`);
          }
        } finally {
          await mesh.close();
        }
      });

      test("arbiter origin passes local browser check with live local MCP server bound and scriptedOnly: true", async () => {
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        try {
          const res = await runSiteConformance({
            url: `${mesh.origins.arbiter}/`,
            localSite: true,
            scriptedOnly: true,
          });
          assert.equal(res.exitCode, 0, `arbiter page check failed:\n${res.stdout}\n${res.stderr}`);
          assert.equal(res.passed, true, `arbiter page check failed:\n${res.stdout}\n${res.stderr}`);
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
