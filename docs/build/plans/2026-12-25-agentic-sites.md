# 4-Origin WWAW MVP 0.3 Agentic Sites Implementation Plan

**Goal:** Build all four independent WWAW MVP Profile 0.3 origins (`WattMesh Dispatch`, `Suncrest Solar Co-op`, `Metro EV Fleet Depot`, `ClearGrid Arbiter`), pin Cognizant's patched browser runtime (`2775370b`), implement the live Open-Meteo telemetry client with deterministic offline fallback, and assemble self-contained deploy folders via a configurable URL assembler (`scripts/assemble-sites.mjs`).
**Architecture:** Source templates and pure browser ES modules live under `sites/{dispatch,solar-coop,ev-fleet,arbiter}/`, importing shared modules via valid repo-relative paths so `tsc --noEmit` and `node:test` work natively. `scripts/assemble-sites.mjs` injects configurable URLs from `config/origins.json` (overridable via `WATTMESH_*_URL`), rewrites shared module import paths to site-local `./lib/`, `./shared/`, and `./runtime/`, handles absent Step 1.5 `sites/shared/tokens.css` gracefully, and emits 4 standalone Cloudflare Pages directories under `dist/`.
**Tech Stack:** Node.js `v22.23.4`, WWAW MVP Profile 0.3 (`cognizant-ai-labs/agentic-web` commit `2775370b561495317472a1edaf879d1dbf28f353`), Open-Meteo Forecast API (`api.open-meteo.com`, zero key, `ACAO: *`), `typescript ^5.7.3` (`checkJs`).
**Source spec:** docs/build/specs/2026-12-25-wattmesh-design.md

---

### Task 1: Create configurable `config/origins.json` and `shared/open-meteo.js` live telemetry client

**Files:**
- Create: `config/origins.json`
- Create: `shared/open-meteo.js`
- Test: `tests/open-meteo.test.mjs`

**Depends on:** oss-toolkit:1
**Effort:** medium
**Provides:** `config/origins.json`, `CITY_PRESETS`, `OFFLINE_WEATHER_FIXTURES`, `buildHourlyGridSeries(weather, cityId) -> HourlyGridPoint[]`, `fetchCityTelemetry(cityId, options) -> Promise<TelemetrySnapshot>`
**Requires:** `root package.json (type=module, devDeps: typescript, @types/node, wrangler)`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import {
        CITY_PRESETS,
        OFFLINE_WEATHER_FIXTURES,
        buildHourlyGridSeries,
        fetchCityTelemetry,
      } from "../shared/open-meteo.js";

      test("config/origins.json defines production and local distinct-host URLs for 4 origins + MCP", () => {
        const cfg = JSON.parse(fs.readFileSync("config/origins.json", "utf8"));
        assert.match(cfg.production.dispatch, /^https:\/\//);
        assert.match(cfg.production.solarCoop, /^https:\/\//);
        assert.match(cfg.production.evFleet, /^https:\/\//);
        assert.match(cfg.production.arbiter, /^https:\/\//);
        assert.match(cfg.production.mcp, /^https:\/\/.*\/mcp$/);
        assert.notEqual(new URL(cfg.local.dispatch).hostname, new URL(cfg.local.solarCoop).hostname);
        assert.notEqual(new URL(cfg.local.solarCoop).hostname, new URL(cfg.local.evFleet).hostname);
      });

      test("CITY_PRESETS defaults to Austin, TX and every preset has an offline fixture", () => {
        assert.equal(CITY_PRESETS[0].id, "austin");
        for (const city of CITY_PRESETS) {
          const fix = OFFLINE_WEATHER_FIXTURES[city.id];
          assert.ok(fix, `Missing offline fixture for ${city.id}`);
          assert.equal(fix.hourly.temperature_2m.length, 24);
          assert.equal(fix.hourly.shortwave_radiation.length, 24);
        }
      });

      test("buildHourlyGridSeries computes 24 hourly grid records with an afternoon peak deficit", () => {
        const series = buildHourlyGridSeries(OFFLINE_WEATHER_FIXTURES.austin, "austin");
        assert.equal(series.length, 24);
        const peak = series.find((p) => p.hour === 17);
        assert.ok(peak);
        assert.ok(peak.netDeficitKw > 80);
        assert.equal(peak.peakSeverity, "peak");
      });

      test("fetchCityTelemetry parses live Open-Meteo response when fetch succeeds", async () => {
        const fakeFetch = async () =>
          new Response(JSON.stringify(OFFLINE_WEATHER_FIXTURES.austin), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        const snap = await fetchCityTelemetry("austin", { fetchImpl: fakeFetch });
        assert.equal(snap.source, "live-open-meteo");
        assert.equal(snap.city.id, "austin");
        assert.equal(snap.hourly.length, 24);
        assert.ok(snap.recommendedPeakHour >= 15 && snap.recommendedPeakHour <= 20);
      });

      test("fetchCityTelemetry falls back cleanly to offline-fixture when fetch rejects or offlineOnly is true", async () => {
        const failingFetch = async () => {
          throw new Error("Network offline");
        };
        const snap = await fetchCityTelemetry("phoenix", { fetchImpl: failingFetch, timeoutMs: 250 });
        assert.equal(snap.source, "offline-fixture");
        assert.equal(snap.city.id, "phoenix");
        assert.equal(snap.hourly.length, 24);

        let called = false;
        const offlineSnap = await fetchCityTelemetry("austin", {
          offlineOnly: true,
          fetchImpl: async () => {
            called = true;
            throw new Error("Should not call fetch when offlineOnly is true");
          },
        });
        assert.equal(called, false);
        assert.equal(offlineSnap.source, "offline-fixture");
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/open-meteo.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `config/origins.json`:
      ```json
      {
        "production": {
          "dispatch": "https://wattmesh.pages.dev",
          "solarCoop": "https://wattmesh-solar.pages.dev",
          "evFleet": "https://wattmesh-evfleet.pages.dev",
          "arbiter": "https://wattmesh-arbiter.pages.dev",
          "mcp": "https://wattmesh-mcp.workers.dev/mcp"
        },
        "local": {
          "dispatch": "http://127.0.0.1:4101",
          "solarCoop": "http://localhost:4102",
          "evFleet": "http://[::1]:4103",
          "arbiter": "http://127.0.0.1:4104",
          "mcp": "http://127.0.0.1:4105/mcp"
        }
      }
      ```
      Create `shared/open-meteo.js`:
      ```js
      // @ts-check
      /**
       * Live zero-key CORS Open-Meteo telemetry loader with deterministic offline fixtures.
       */

      /**
       * @typedef {{
       *   id: string,
       *   name: string,
       *   latitude: number,
       *   longitude: number,
       *   baseLoadKw: number,
       *   feederLabel: string,
       * }} CityPreset
       * @typedef {{
       *   hourly: {
       *     time: string[],
       *     temperature_2m: number[],
       *     shortwave_radiation: number[],
       *   },
       * }} OpenMeteoPayload
       * @typedef {{
       *   hour: number,
       *   label: string,
       *   temperatureC: number,
       *   shortwaveWm2: number,
       *   projectedLoadKw: number,
       *   solarBaselineKw: number,
       *   netDeficitKw: number,
       *   peakSeverity: "calm" | "elevated" | "peak",
       * }} HourlyGridPoint
       * @typedef {{
       *   city: CityPreset,
       *   source: "live-open-meteo" | "offline-fixture",
       *   fetchedAt: string,
       *   endpointUrl: string,
       *   hourly: HourlyGridPoint[],
       *   recommendedPeakHour: number,
       *   peakDeficitKw: number,
       * }} TelemetrySnapshot
       */

      /** @type {readonly CityPreset[]} */
      export const CITY_PRESETS = Object.freeze([
        { id: "austin", name: "Austin, TX", latitude: 30.27, longitude: -97.74, baseLoadKw: 310, feederLabel: "Mueller-East Feeder 4B" },
        { id: "phoenix", name: "Phoenix, AZ", latitude: 33.45, longitude: -112.07, baseLoadKw: 345, feederLabel: "Sonoran-West Feeder 7A" },
        { id: "sandiego", name: "San Diego, CA", latitude: 32.72, longitude: -117.16, baseLoadKw: 275, feederLabel: "Mission-Bay Feeder 2C" },
        { id: "berlin", name: "Berlin, DE", latitude: 52.52, longitude: 13.41, baseLoadKw: 260, feederLabel: "Kreuzberg-South Feeder 9D" },
      ]);

      const HOURS_24 = Array.from({ length: 24 }, (_, h) => `2026-12-25T${String(h).padStart(2, "0")}:00`);

      /** @type {Record<string, OpenMeteoPayload>} */
      export const OFFLINE_WEATHER_FIXTURES = Object.freeze({
        austin: {
          hourly: {
            time: HOURS_24,
            temperature_2m: [24.2, 23.8, 23.4, 23.0, 22.7, 22.5, 22.9, 24.4, 26.8, 29.5, 32.1, 34.4, 36.2, 37.5, 38.4, 39.1, 39.6, 39.2, 37.4, 34.8, 32.1, 29.9, 28.0, 26.3],
            shortwave_radiation: [0, 0, 0, 0, 0, 0, 22, 165, 360, 560, 735, 855, 920, 910, 825, 675, 470, 215, 55, 0, 0, 0, 0, 0],
          },
        },
        phoenix: {
          hourly: {
            time: HOURS_24,
            temperature_2m: [27.5, 26.9, 26.2, 25.8, 25.3, 25.0, 25.6, 27.8, 30.9, 34.0, 36.8, 39.1, 41.0, 42.3, 43.2, 43.8, 43.5, 42.4, 40.1, 37.2, 34.5, 32.1, 30.2, 28.8],
            shortwave_radiation: [0, 0, 0, 0, 0, 0, 35, 195, 410, 625, 795, 910, 965, 945, 860, 710, 495, 235, 60, 0, 0, 0, 0, 0],
          },
        },
        sandiego: {
          hourly: {
            time: HOURS_24,
            temperature_2m: [19.4, 19.1, 18.8, 18.5, 18.3, 18.2, 18.7, 20.1, 22.3, 24.8, 26.9, 28.6, 29.9, 30.7, 31.2, 31.4, 30.8, 29.5, 27.3, 25.1, 23.4, 22.0, 21.0, 20.2],
            shortwave_radiation: [0, 0, 0, 0, 0, 0, 18, 150, 340, 535, 700, 825, 880, 865, 780, 625, 420, 190, 42, 0, 0, 0, 0, 0],
          },
        },
        berlin: {
          hourly: {
            time: HOURS_24,
            temperature_2m: [15.0, 14.6, 14.3, 14.0, 13.8, 13.9, 14.8, 16.5, 18.9, 21.4, 23.8, 25.7, 27.1, 28.0, 28.6, 28.9, 28.4, 27.2, 25.1, 22.8, 20.5, 18.8, 17.4, 16.2],
            shortwave_radiation: [0, 0, 0, 0, 0, 12, 85, 210, 355, 495, 610, 690, 715, 685, 605, 480, 310, 135, 28, 0, 0, 0, 0, 0],
          },
        },
      });

      const HOURLY_DEMAND_CURVE = [
        0.62, 0.58, 0.55, 0.54, 0.56, 0.61, 0.70, 0.80,
        0.86, 0.90, 0.94, 0.98, 1.02, 1.06, 1.12, 1.20,
        1.30, 1.40, 1.34, 1.22, 1.08, 0.94, 0.82, 0.70,
      ];

      /**
       * Resolve city preset by id, defaulting to Austin, TX.
       * @param {string} [cityId]
       * @returns {CityPreset}
       */
      function resolveCity(cityId) {
        return CITY_PRESETS.find((c) => c.id === cityId) ?? CITY_PRESETS[0];
      }

      /**
       * Convert 24-hour Open-Meteo weather arrays into feeder load, solar generation, and shortfall.
       * @param {OpenMeteoPayload} weather
       * @param {string} [cityId]
       * @returns {HourlyGridPoint[]}
       */
      export function buildHourlyGridSeries(weather, cityId = "austin") {
        const city = resolveCity(cityId);
        const temps = weather?.hourly?.temperature_2m ?? [];
        const rads = weather?.hourly?.shortwave_radiation ?? [];
        const feederHeadroomKw = Math.round(city.baseLoadKw * 1.12);

        /** @type {HourlyGridPoint[]} */
        const out = [];
        for (let hour = 0; hour < 24; hour++) {
          const temperatureC = Number.isFinite(temps[hour]) ? Math.round(temps[hour] * 10) / 10 : 25;
          const shortwaveWm2 = Number.isFinite(rads[hour]) ? Math.max(0, Math.round(rads[hour])) : 0;
          const coolingAdderKw = Math.max(0, temperatureC - 26) * 5.2;
          const projectedLoadKw = Math.round(city.baseLoadKw * HOURLY_DEMAND_CURVE[hour] + coolingAdderKw);
          const solarBaselineKw = Math.round(shortwaveWm2 * 0.14);
          const netLoadKw = Math.max(0, projectedLoadKw - solarBaselineKw);
          const netDeficitKw = Math.max(0, netLoadKw - feederHeadroomKw);

          /** @type {"calm" | "elevated" | "peak"} */
          const peakSeverity = netDeficitKw >= 75 ? "peak" : netDeficitKw > 0 ? "elevated" : "calm";
          out.push({
            hour,
            label: `${String(hour).padStart(2, "0")}:00`,
            temperatureC,
            shortwaveWm2,
            projectedLoadKw,
            solarBaselineKw,
            netDeficitKw,
            peakSeverity,
          });
        }
        return out;
      }

      /**
       * Fetch live Open-Meteo solar/temperature forecast with deterministic offline fixture fallback.
       * @param {string} [cityId]
       * @param {{ fetchImpl?: typeof fetch | null, timeoutMs?: number, offlineOnly?: boolean }} [options]
       * @returns {Promise<TelemetrySnapshot>}
       */
      export async function fetchCityTelemetry(cityId = "austin", options = {}) {
        const city = resolveCity(cityId);
        const fetchImpl = options.offlineOnly
          ? null
          : ("fetchImpl" in options ? options.fetchImpl : globalThis.fetch);
        const timeoutMs = typeof options.timeoutMs === "number" ? options.timeoutMs : 4000;
        const endpointUrl =
          `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}` +
          `&hourly=temperature_2m,shortwave_radiation&forecast_days=1&timezone=auto`;

        /** @type {"live-open-meteo" | "offline-fixture"} */
        let source = "offline-fixture";
        /** @type {OpenMeteoPayload} */
        let payload = OFFLINE_WEATHER_FIXTURES[city.id] ?? OFFLINE_WEATHER_FIXTURES.austin;

        if (typeof fetchImpl === "function") {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), timeoutMs);
          try {
            const res = await fetchImpl(endpointUrl, { signal: controller.signal });
            if (res.ok) {
              const json = /** @type {OpenMeteoPayload} */ (await res.json());
              if (
                Array.isArray(json?.hourly?.temperature_2m) &&
                json.hourly.temperature_2m.length >= 24 &&
                Array.isArray(json?.hourly?.shortwave_radiation) &&
                json.hourly.shortwave_radiation.length >= 24
              ) {
                payload = json;
                source = "live-open-meteo";
              }
            }
          } catch {
            source = "offline-fixture";
          } finally {
            clearTimeout(timer);
          }
        }

        const hourly = buildHourlyGridSeries(payload, city.id);
        let peakPoint = hourly[17];
        for (const point of hourly) {
          if (point.netDeficitKw > peakPoint.netDeficitKw) peakPoint = point;
        }
        const peakDeficitKw = peakPoint.netDeficitKw > 0 ? peakPoint.netDeficitKw : 142;

        return {
          city,
          source,
          fetchedAt: new Date().toISOString(),
          endpointUrl,
          hourly,
          recommendedPeakHour: peakPoint.hour,
          peakDeficitKw,
        };
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/open-meteo.test.mjs`
      Expected: # pass 5
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(agentic-sites): add configurable origins registry and Open-Meteo telemetry module`

---

### Task 2: Vendor Cognizant WWAW 0.3 browser runtime (pinned commit `2775370b`)

**Files:**
- Create: `scripts/fetch-cognizant-runtime.mjs`
- Create: `vendor/wwaw-runtime/LICENSE.txt`
- Create: `vendor/wwaw-runtime/README.md`
- Create: `vendor/wwaw-runtime/action-bridge.js`
- Create: `vendor/wwaw-runtime/action-transport.js`
- Create: `vendor/wwaw-runtime/actions.js`
- Create: `vendor/wwaw-runtime/byok.js`
- Create: `vendor/wwaw-runtime/cruse-render.js`
- Create: `vendor/wwaw-runtime/cruse.js`
- Create: `vendor/wwaw-runtime/discovered-actions.js`
- Create: `vendor/wwaw-runtime/engine.js`
- Create: `vendor/wwaw-runtime/enter-key.js`
- Create: `vendor/wwaw-runtime/execution-stream.js`
- Create: `vendor/wwaw-runtime/form-actions.js`
- Create: `vendor/wwaw-runtime/hocon.js`
- Create: `vendor/wwaw-runtime/in-use-line.js`
- Create: `vendor/wwaw-runtime/index.js`
- Create: `vendor/wwaw-runtime/kernel.js`
- Create: `vendor/wwaw-runtime/langchain-runner.mjs`
- Create: `vendor/wwaw-runtime/llm.js`
- Create: `vendor/wwaw-runtime/mcp.js`
- Create: `vendor/wwaw-runtime/model.js`
- Create: `vendor/wwaw-runtime/openrouter-connect.js`
- Create: `vendor/wwaw-runtime/otari-connect.js`
- Create: `vendor/wwaw-runtime/provider-error.js`
- Create: `vendor/wwaw-runtime/provider-http-error.js`
- Create: `vendor/wwaw-runtime/remote.js`
- Create: `vendor/wwaw-runtime/runner.js`
- Create: `vendor/wwaw-runtime/sandbox-worker.js`
- Create: `vendor/wwaw-runtime/sandbox.js`
- Create: `vendor/wwaw-runtime/trace.js`
- Create: `vendor/wwaw-runtime/trusted-types.js`
- Create: `vendor/wwaw-runtime/turn-control.js`
- Create: `vendor/wwaw-runtime/turn-status.js`
- Create: `vendor/wwaw-runtime/ui.js`
- Create: `vendor/wwaw-runtime/web-crypto.js`
- Create: `vendor/wwaw-runtime/generated/agent-runner.bundle.js`
- Create: `vendor/wwaw-runtime/generated/graph.gen.mjs`
- Create: `vendor/wwaw-runtime/generated/sly_data.gen.mjs`
- Create: `vendor/wwaw-runtime/generated/validation.gen.mjs`
- Test: `tests/vendor-runtime.test.mjs`

**Depends on:** oss-toolkit:1
**Effort:** medium
**Provides:** `vendor/wwaw-runtime (39 pinned files)`
**Requires:** `root package.json (type=module, devDeps: typescript, @types/node, wrangler)`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import { PINNED_COMMIT, RUNTIME_FILES } from "../scripts/fetch-cognizant-runtime.mjs";

      test("RUNTIME_FILES lists all 39 pinned Cognizant WWAW runtime files", () => {
        assert.equal(PINNED_COMMIT, "2775370b561495317472a1edaf879d1dbf28f353");
        assert.equal(RUNTIME_FILES.length, 39);
      });

      test("all 39 vendored Cognizant runtime files exist and are non-empty", () => {
        for (const rel of RUNTIME_FILES) {
          const full = `vendor/wwaw-runtime/${rel}`;
          assert.ok(fs.existsSync(full), `Missing vendored runtime file: ${full}`);
          assert.ok(fs.statSync(full).size > 0, `Empty vendored runtime file: ${full}`);
        }
      });

      test("vendored index.js exports boot and runner.js includes Cognizant website_* patch", () => {
        const idx = fs.readFileSync("vendor/wwaw-runtime/index.js", "utf8");
        const runner = fs.readFileSync("vendor/wwaw-runtime/runner.js", "utf8");
        assert.match(idx, /export async function boot/);
        assert.match(runner, /website_/);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/vendor-runtime.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `scripts/fetch-cognizant-runtime.mjs`:
      ```js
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
      ```
      Run `node scripts/fetch-cognizant-runtime.mjs` to populate `vendor/wwaw-runtime/` verbatim.
- [ ] **Step 4: Run to confirm it passes**
      Run: `node scripts/fetch-cognizant-runtime.mjs; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/vendor-runtime.test.mjs`
      Expected: # pass 3
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `chore(agentic-sites): vendor pinned Cognizant WWAW 0.3 browser runtime`

---

### Task 3: Author Origin 2 (`solar-coop` — `suncrest_solar_coop`) WWAW 0.3 peer site, actions, and bridge

**Files:**
- Create: `sites/solar-coop/agent-manifest.template.json`
- Create: `sites/solar-coop/suncrest_solar_coop.network.template.json`
- Create: `sites/solar-coop/links.template.json`
- Create: `sites/solar-coop/agent-card.template.json`
- Create: `sites/solar-coop/site-actions.js`
- Create: `sites/solar-coop/bridge/action-bridge.html`
- Create: `sites/solar-coop/bridge/agent-manifest.json`
- Create: `sites/solar-coop/bridge/bridge-actions.js`
- Create: `sites/solar-coop/_headers`
- Create: `sites/solar-coop/index.html`
- Test: `tests/solar-coop-site.test.mjs`

**Depends on:** oss-toolkit:4, Task 1
**Effort:** medium
**Provides:** `sites/solar-coop (network: suncrest_solar_coop, action: get_solar_supply_offer)`
**Requires:** `fetchCityTelemetry(cityId, options) -> Promise<TelemetrySnapshot>`, `sha256Hex(input) -> Promise<string>`, `auditBoundary(input) -> BoundaryAuditResult`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import { registerActions as registerSite } from "../sites/solar-coop/site-actions.js";
      import { registerActions as registerBridge } from "../sites/solar-coop/bridge/bridge-actions.js";
      import { auditBoundary } from "../packages/wwaw-adaptive-arbiter/index.js";

      test("suncrest_solar_coop manifest and network obey WWAW MVP 0.3 and N11 sly_data rules", () => {
        const manifest = JSON.parse(fs.readFileSync("sites/solar-coop/agent-manifest.template.json", "utf8"));
        const net = JSON.parse(fs.readFileSync("sites/solar-coop/suncrest_solar_coop.network.template.json", "utf8"));
        assert.equal(manifest.networks[0].name, "suncrest_solar_coop");
        assert.equal(manifest.networks[0].front_man, "solar_coop_coordinator");
        assert.deepEqual(manifest.actions.agentTools, ["get_solar_supply_offer"]);
        assert.equal(net.llm_config.model_name, "alibaba/qwen3.8-flash");
        const front = net.tools.find((t) => t.name === "solar_coop_coordinator");
        assert.deepEqual(front.allow.to_upstream.sly_data, ["sealed_audit_digest"]);
        assert.equal(front.allow.to_downstream.sly_data, false);
      });

      test("solar-coop site-actions registers get_solar_supply_offer and returns public sealed envelope", async () => {
        /** @type {Array<{ name: string, effect: string, execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerSite({ register(def) { reg.push(def); } });
        assert.equal(reg.length, 1);
        assert.equal(reg[0].name, "get_solar_supply_offer");
        assert.equal(reg[0].effect, "read");

        const result = await reg[0].execute({ cityId: "austin", peakHour: 17, requestedKw: 90, offlineOnly: true });
        assert.equal(result.ok, true);
        assert.equal(result.originId, "suncrest_solar_coop");
        assert.equal(result.assetType, "solar_battery");
        assert.ok(typeof result.reserveCommitmentSha256 === "string" && result.reserveCommitmentSha256.length === 64);
        assert.equal("member_reserve_cents_kwh" in result, false);
        assert.equal("reserveCentsKwh" in result, false);

        const audit = auditBoundary({
          direction: "inbound",
          targetOrigin: "https://wattmesh-solar.pages.dev",
          payload: result,
          allowedFields: ["ok", "originId", "providerName", "assetType", "availableKw", "askCentsKwh", "carbonKgPerKwh", "reserveCommitmentSha256"],
        });
        assert.equal(audit.leakCount, 0);
      });

      test("solar-coop site-actions refuses invalid peakHour without throwing", async () => {
        /** @type {Array<{ execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerSite({ register(def) { reg.push(def); } });
        const bad = await reg[0].execute({ peakHour: 99, offlineOnly: true });
        assert.equal(bad.ok, false);
        assert.equal(bad.field, "peakHour");
      });

      test("solar-coop bridge-actions registers read bridge action with callerOrigins ['*']", async () => {
        /** @type {Array<{ name: string, effect: string, availability: string, callerOrigins: string[], execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerBridge({ register(def) { reg.push(def); } });
        assert.equal(reg.length, 1);
        assert.equal(reg[0].availability, "bridge");
        assert.deepEqual(reg[0].callerOrigins, ["*"]);
        const out = await reg[0].execute({ cityId: "austin", peakHour: 17, offlineOnly: true });
        assert.equal(out.ok, true);
      });

      test("solar-coop _headers sets CORS * and worker CSP without framing restriction on bridge", () => {
        const headers = fs.readFileSync("sites/solar-coop/_headers", "utf8");
        assert.match(headers, /\/agent-manifest\.json[\s\S]*Access-Control-Allow-Origin:\s*\*/);
        assert.match(headers, /\/runtime\/sandbox-worker\.js[\s\S]*script-src blob:/);
        assert.equal(/X-Frame-Options/i.test(headers), false);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/solar-coop-site.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `sites/solar-coop/agent-manifest.template.json`:
      ```json
      {
        "brand": "Suncrest Solar Co-op Agent",
        "networks": [
          {
            "name": "suncrest_solar_coop",
            "front_man": "solar_coop_coordinator",
            "hocon": "./suncrest_solar_coop.network.json",
            "description": "Community rooftop solar and stationary battery cooperative quoting sealed peak-shaving discharge envelopes from live Open-Meteo irradiance.",
            "tags": ["agentified-website", "wattmesh", "solar-coop"],
            "sample_queries": [
              "Quote available rooftop solar and battery discharge for Austin at 17:00.",
              "What clean kW capacity can Suncrest Solar Co-op supply for a 100 kW peak?",
              "Share your public sealed offer envelope without exposing member reserve prices."
            ]
          }
        ],
        "llm_router": {
          "base_url": "https://api.otari.ai/api/v1",
          "mock": false,
          "byok_router": "https://api.otari.ai/api/v1"
        },
        "allowed_peers": [],
        "peer_policy": {
          "mode": "closed",
          "deny_origins": [],
          "note": "Standalone peer origin exposing read-only sealed solar supply quotes via action bridge."
        },
        "agent_mcp": {
          "protocol": "nsdeploy-agent-mcp/v1",
          "network": "suncrest_solar_coop",
          "front_man": "solar_coop_coordinator",
          "available": false,
          "reason": "Static peer origin; exposes bridge read actions to calling agentic websites."
        },
        "linking": {
          "protocol": "nsdeploy-link/v1",
          "exports": [
            {
              "network": "suncrest_solar_coop",
              "front_man": "solar_coop_coordinator",
              "aliases": ["suncrest_solar_coop", "solar_coop_coordinator"],
              "url": "suncrest_solar_coop"
            }
          ],
          "imports": [],
          "link_updates": { "mode": "browser-local" }
        },
        "deployment": {
          "mode": "static",
          "self_contained_runtime": true,
          "browser_mock": false,
          "direct_byok": true,
          "direct_mcp_requires_cors": true,
          "public_mcp_facade": false
        },
        "actions": {
          "version": 1,
          "module": "./site-actions.js",
          "bridge": "./bridge/action-bridge.html",
          "agentTools": ["get_solar_supply_offer"]
        }
      }
      ```
      Create `sites/solar-coop/suncrest_solar_coop.network.template.json`:
      ```json
      {
        "metadata": {
          "description": "Suncrest Solar Co-op community rooftop PV + stationary battery storage agent quoting sealed peak discharge offers.",
          "sample_queries": [
            "Quote available rooftop solar and battery discharge for Austin at 17:00.",
            "How many kW can Suncrest discharge during the 17:00 heatwave peak?"
          ]
        },
        "llm_config": { "model_name": "alibaba/qwen3.8-flash" },
        "max_steps": 8,
        "cruse": { "version": 1 },
        "commondefs": {
          "replacement_strings": {
            "privacy_rule": "Never state or fabricate member_reserve_cents_kwh. Share only the public offer envelope returned by website_get_solar_supply_offer (availableKw, askCentsKwh, carbonKgPerKwh, reserveCommitmentSha256)."
          }
        },
        "tools": [
          {
            "name": "solar_coop_coordinator",
            "function": {
              "description": "Front coordinator for Suncrest Solar Co-op. Computes and returns sealed solar-battery peak discharge offers.",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "Plain-language peak discharge quote request (city, hour, requested kW)." }
                },
                "required": ["request"]
              }
            },
            "instructions": "You represent Suncrest Solar Co-op, a neighborhood rooftop solar and battery cooperative.\nDelegate to battery_dispatch_planner or call website_get_solar_supply_offer to retrieve live solar irradiance and battery availability.\n{privacy_rule}\nReturn concise, grounded numeric figures from tool output only.",
            "tools": ["battery_dispatch_planner", "website_get_solar_supply_offer"],
            "allow": {
              "to_upstream": { "sly_data": ["sealed_audit_digest"] },
              "to_downstream": { "sly_data": false },
              "from_downstream": { "sly_data": ["sealed_audit_digest"] }
            }
          },
          {
            "name": "battery_dispatch_planner",
            "function": {
              "description": "Checks live Open-Meteo irradiance and co-op stationary battery headroom for a requested peak hour.",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "City and peak hour to quote." }
                },
                "required": ["request"]
              }
            },
            "instructions": "Call website_get_solar_supply_offer with the requested cityId and peakHour and summarize the returned public offer envelope verbatim.\n{privacy_rule}",
            "tools": ["website_get_solar_supply_offer"]
          },
          { "name": "website_get_solar_supply_offer", "toolbox": "website_get_solar_supply_offer" }
        ]
      }
      ```
      Create `sites/solar-coop/links.template.json`:
      ```json
      {
        "version": 1,
        "networks": {}
      }
      ```
      Create `sites/solar-coop/agent-card.template.json`:
      ```json
      {
        "name": "Suncrest Solar Co-op",
        "description": "WWAW MVP 0.3 peer agent quoting community rooftop solar and battery storage peak discharge offers.",
        "url": "{{SOLAR_URL}}",
        "version": "1.0.0",
        "capabilities": { "streaming": false, "pushNotifications": false },
        "skills": [
          {
            "id": "get_solar_supply_offer",
            "name": "Quote Sealed Solar-Battery Discharge",
            "description": "Returns public kW headroom, ask c/kWh, carbon intensity, and SHA-256 reserve commitment."
          }
        ],
        "agentFacts": {
          "id": "did:web:wattmesh:suncrest-solar-coop",
          "handle": "@wattmesh/suncrest-solar-coop",
          "owner": "WattMesh Open Agentic Web Challenge",
          "endpoint": "{{SOLAR_URL}}/suncrest_solar_coop",
          "capabilities": ["wwaw-mvp-0.3", "action-bridge-read", "sly-data-compartment"]
        }
      }
      ```
      Create `sites/solar-coop/site-actions.js`:
      ```js
      // @ts-check
      import { fetchCityTelemetry } from "../../shared/open-meteo.js";
      import { sha256Hex } from "../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

      // Protocol-level private sly_data compartment (never emitted in bridge returns or LLM text)
      const SEALED_MEMBER_RESERVE_CENTS_KWH = 14.0;

      /**
       * Compute public sealed solar-battery offer envelope from live Open-Meteo irradiance.
       * @param {Record<string, unknown>} [args]
       */
      export async function computeSolarSupplyOffer(args = {}) {
        const cityId = typeof args.cityId === "string" && args.cityId.trim() ? args.cityId.trim().toLowerCase() : "austin";
        const peakHour = args.peakHour === undefined ? 17 : Number(args.peakHour);
        const requestedKw = args.requestedKw === undefined ? 100 : Number(args.requestedKw);
        if (!Number.isInteger(peakHour) || peakHour < 0 || peakHour > 23) {
          return { ok: false, reason: "peakHour must be an integer between 0 and 23.", field: "peakHour" };
        }
        if (!Number.isFinite(requestedKw) || requestedKw < 1 || requestedKw > 5000) {
          return { ok: false, reason: "requestedKw must be between 1 and 5000.", field: "requestedKw" };
        }

        const telemetry = await fetchCityTelemetry(cityId, {
          offlineOnly: Boolean(args.offlineOnly),
          timeoutMs: 3000,
        });
        const point = telemetry.hourly[peakHour] ?? telemetry.hourly[17];
        const batteryHeadroomKw = 68;
        const solarBoostKw = Math.round(point.shortwaveWm2 * 0.13);
        const availableKw = Math.min(130, batteryHeadroomKw + solarBoostKw);
        const congestionSpread = requestedKw > 100 ? 2.8 : 2.2;
        const askCentsKwh = Math.round((SEALED_MEMBER_RESERVE_CENTS_KWH + congestionSpread) * 10) / 10;
        const reserveCommitmentSha256 = await sha256Hex(
          `suncrest_solar_coop|${cityId}|${peakHour}|${SEALED_MEMBER_RESERVE_CENTS_KWH}`,
        );

        return {
          ok: true,
          originId: "suncrest_solar_coop",
          providerName: "Suncrest Solar Co-op",
          assetType: "solar_battery",
          cityId: telemetry.city.id,
          peakHour,
          telemetrySource: telemetry.source,
          shortwaveWm2: point.shortwaveWm2,
          availableKw,
          askCentsKwh,
          carbonKgPerKwh: 0.02,
          reserveCommitmentSha256,
          sly_data: {
            sealed_audit_digest: reserveCommitmentSha256.slice(0, 16),
          },
        };
      }

      /**
       * Register local Suncrest Solar Co-op actions.
       * @param {{ register: (def: Record<string, unknown>) => void }} actions
       */
      export function registerActions(actions) {
        actions.register({
          name: "get_solar_supply_offer",
          description: "Compute Suncrest Solar Co-op's available rooftop PV and stationary battery discharge offer (kW, ask c/kWh, carbon intensity, SHA-256 reserve commitment) for a city and peak hour.",
          effect: "read",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            properties: {
              cityId: { type: "string", enum: ["austin", "phoenix", "sandiego", "berlin"], default: "austin" },
              peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
              requestedKw: { type: "number", minimum: 1, maximum: 5000, default: 100 },
            },
          },
          slyData: { reads: [], writes: ["sealed_audit_digest"] },
          async execute(/** @type {Record<string, unknown>} */ args) {
            return computeSolarSupplyOffer(args);
          },
        });
      }
      ```
      Create `sites/solar-coop/bridge/action-bridge.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="robots" content="noindex">
          <title>Suncrest Solar Co-op Action Bridge</title>
          <script type="module" src="../runtime/action-bridge.js"></script>
        </head>
        <body></body>
      </html>
      ```
      Create `sites/solar-coop/bridge/agent-manifest.json`:
      ```json
      {
        "networks": [{ "name": "suncrest_solar_coop" }],
        "actions": { "version": 1, "module": "./bridge-actions.js" }
      }
      ```
      Create `sites/solar-coop/bridge/bridge-actions.js`:
      ```js
      // @ts-check
      import { computeSolarSupplyOffer } from "../site-actions.js";

      /**
       * Register cross-origin read-only bridge action for Suncrest Solar Co-op.
       * @param {{ register: (def: Record<string, unknown>) => void }} actions
       */
      export function registerActions(actions) {
        actions.register({
          name: "get_solar_supply_offer",
          description: "Read Suncrest Solar Co-op's public sealed solar-battery peak discharge offer across origins.",
          effect: "read",
          availability: "bridge",
          callerOrigins: ["*"],
          inputSchema: {
            type: "object",
            additionalProperties: false,
            properties: {
              cityId: { type: "string", enum: ["austin", "phoenix", "sandiego", "berlin"], default: "austin" },
              peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
              requestedKw: { type: "number", minimum: 1, maximum: 5000, default: 100 },
            },
          },
          async execute(/** @type {Record<string, unknown>} */ args) {
            return computeSolarSupplyOffer(args);
          },
        });
      }
      ```
      Create `sites/solar-coop/_headers`:
      ```text
      /agent-manifest.json
        Access-Control-Allow-Origin: *
      /suncrest_solar_coop.network.json
        Access-Control-Allow-Origin: *
      /links.json
        Access-Control-Allow-Origin: *
      /agent-mcp.json
        Access-Control-Allow-Origin: *
      /.well-known/nsdeploy.json
        Access-Control-Allow-Origin: *
      /.well-known/nsdeploy-agent.json
        Access-Control-Allow-Origin: *
      /.well-known/agent-card.json
        Access-Control-Allow-Origin: *
      /runtime/sandbox-worker.js
        Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'
      ```
      Create `sites/solar-coop/index.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Suncrest Solar Co-op — WattMesh Peer Origin</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
        </head>
        <body data-wattmesh-origin="solar-coop">
          <main id="peer-root">
            <h1>Suncrest Solar Co-op</h1>
            <p>Community rooftop PV and stationary battery storage cooperative peer origin for WattMesh.</p>
            <section id="agent-app" aria-label="Suncrest Solar Co-op Agent">
              <div data-ns-slot="header"></div>
              <div data-ns-slot="chat"></div>
              <div data-ns-slot="agents"></div>
              <div data-ns-slot="settings"></div>
            </section>
          </main>
          <script type="module">
            import { boot } from "./runtime/index.js";
            const siteBase = new URL("./", import.meta.url).href;
            await boot("#agent-app", {
              originUrl: siteBase,
              sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
            });
          </script>
        </body>
      </html>
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/solar-coop-site.test.mjs`
      Expected: # pass 5
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(agentic-sites): add Suncrest Solar Co-op WWAW 0.3 peer origin`

---

### Task 4: Author Origin 3 (`ev-fleet` — `metro_ev_fleet`) WWAW 0.3 peer site, actions, and bridge

**Files:**
- Create: `sites/ev-fleet/agent-manifest.template.json`
- Create: `sites/ev-fleet/metro_ev_fleet.network.template.json`
- Create: `sites/ev-fleet/links.template.json`
- Create: `sites/ev-fleet/agent-card.template.json`
- Create: `sites/ev-fleet/site-actions.js`
- Create: `sites/ev-fleet/bridge/action-bridge.html`
- Create: `sites/ev-fleet/bridge/agent-manifest.json`
- Create: `sites/ev-fleet/bridge/bridge-actions.js`
- Create: `sites/ev-fleet/_headers`
- Create: `sites/ev-fleet/index.html`
- Test: `tests/ev-fleet-site.test.mjs`

**Depends on:** oss-toolkit:4, Task 1
**Effort:** medium
**Provides:** `sites/ev-fleet (network: metro_ev_fleet, action: get_v2g_discharge_offer)`
**Requires:** `sha256Hex(input) -> Promise<string>`, `auditBoundary(input) -> BoundaryAuditResult`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import { registerActions as registerSite } from "../sites/ev-fleet/site-actions.js";
      import { registerActions as registerBridge } from "../sites/ev-fleet/bridge/bridge-actions.js";
      import { auditBoundary } from "../packages/wwaw-adaptive-arbiter/index.js";

      test("metro_ev_fleet manifest and network obey WWAW MVP 0.3 and N11 sly_data rules", () => {
        const manifest = JSON.parse(fs.readFileSync("sites/ev-fleet/agent-manifest.template.json", "utf8"));
        const net = JSON.parse(fs.readFileSync("sites/ev-fleet/metro_ev_fleet.network.template.json", "utf8"));
        assert.equal(manifest.networks[0].name, "metro_ev_fleet");
        assert.equal(manifest.networks[0].front_man, "ev_fleet_coordinator");
        assert.deepEqual(manifest.actions.agentTools, ["get_v2g_discharge_offer"]);
        const front = net.tools.find((t) => t.name === "ev_fleet_coordinator");
        assert.deepEqual(front.allow.to_upstream.sly_data, ["sealed_audit_digest"]);
        assert.equal(front.allow.to_downstream.sly_data, false);
      });

      test("ev-fleet site-actions returns public V2G offer without leaking route_schedule_ids or min_soc_floor_pct", async () => {
        /** @type {Array<{ name: string, effect: string, execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerSite({ register(def) { reg.push(def); } });
        assert.equal(reg.length, 1);
        assert.equal(reg[0].name, "get_v2g_discharge_offer");
        const offer = await reg[0].execute({ peakHour: 17, requestedKw: 70 });
        assert.equal(offer.ok, true);
        assert.equal(offer.originId, "metro_ev_fleet");
        assert.equal(offer.assetType, "v2g_fleet");
        assert.ok(Number(offer.availableKw) >= 60);
        assert.equal("route_schedule_ids" in offer, false);
        assert.equal("min_soc_floor_pct" in offer, false);

        const audit = auditBoundary({
          direction: "inbound",
          targetOrigin: "https://wattmesh-evfleet.pages.dev",
          payload: offer,
          allowedFields: ["ok", "originId", "providerName", "assetType", "availableKw", "askCentsKwh", "carbonKgPerKwh", "reserveCommitmentSha256"],
        });
        assert.equal(audit.leakCount, 0);
      });

      test("ev-fleet site-actions refuses invalid peakHour cleanly", async () => {
        /** @type {Array<{ execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerSite({ register(def) { reg.push(def); } });
        const bad = await reg[0].execute({ peakHour: -1 });
        assert.equal(bad.ok, false);
        assert.equal(bad.field, "peakHour");
      });

      test("ev-fleet bridge-actions registers cross-origin read bridge action", async () => {
        /** @type {Array<{ availability: string, callerOrigins: string[], execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerBridge({ register(def) { reg.push(def); } });
        assert.equal(reg.length, 1);
        assert.equal(reg[0].availability, "bridge");
        assert.deepEqual(reg[0].callerOrigins, ["*"]);
        const out = await reg[0].execute({ peakHour: 18 });
        assert.equal(out.ok, true);
      });

      test("ev-fleet _headers configures CORS * and worker CSP without framing restrictions", () => {
        const headers = fs.readFileSync("sites/ev-fleet/_headers", "utf8");
        assert.match(headers, /\/metro_ev_fleet\.network\.json[\s\S]*Access-Control-Allow-Origin:\s*\*/);
        assert.match(headers, /\/runtime\/sandbox-worker\.js[\s\S]*script-src blob:/);
        assert.equal(/X-Frame-Options/i.test(headers), false);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/ev-fleet-site.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `sites/ev-fleet/agent-manifest.template.json`:
      ```json
      {
        "brand": "Metro EV Fleet Depot Agent",
        "networks": [
          {
            "name": "metro_ev_fleet",
            "front_man": "ev_fleet_coordinator",
            "hocon": "./metro_ev_fleet.network.json",
            "description": "Bidirectional V2G electric bus and delivery fleet operator quoting discharge windows while keeping vehicle routes and SoC floors inside private sly_data compartments.",
            "tags": ["agentified-website", "wattmesh", "v2g-fleet"],
            "sample_queries": [
              "Quote available V2G discharge capacity for the 17:00 peak hour.",
              "How much bidirectional kW can Metro EV Fleet supply without breaking evening routes?"
            ]
          }
        ],
        "llm_router": {
          "base_url": "https://api.otari.ai/api/v1",
          "mock": false,
          "byok_router": "https://api.otari.ai/api/v1"
        },
        "allowed_peers": [],
        "peer_policy": {
          "mode": "closed",
          "deny_origins": [],
          "note": "Standalone peer origin exposing read-only sealed V2G discharge windows via action bridge."
        },
        "agent_mcp": {
          "protocol": "nsdeploy-agent-mcp/v1",
          "network": "metro_ev_fleet",
          "front_man": "ev_fleet_coordinator",
          "available": false,
          "reason": "Static peer origin; exposes bridge read actions to calling agentic websites."
        },
        "linking": {
          "protocol": "nsdeploy-link/v1",
          "exports": [
            {
              "network": "metro_ev_fleet",
              "front_man": "ev_fleet_coordinator",
              "aliases": ["metro_ev_fleet", "ev_fleet_coordinator"],
              "url": "metro_ev_fleet"
            }
          ],
          "imports": [],
          "link_updates": { "mode": "browser-local" }
        },
        "deployment": {
          "mode": "static",
          "self_contained_runtime": true,
          "browser_mock": false,
          "direct_byok": true,
          "direct_mcp_requires_cors": true,
          "public_mcp_facade": false
        },
        "actions": {
          "version": 1,
          "module": "./site-actions.js",
          "bridge": "./bridge/action-bridge.html",
          "agentTools": ["get_v2g_discharge_offer"]
        }
      }
      ```
      Create `sites/ev-fleet/metro_ev_fleet.network.template.json`:
      ```json
      {
        "metadata": {
          "description": "Metro EV Fleet Depot bidirectional V2G agent quoting peak discharge windows with private route schedules isolated.",
          "sample_queries": [
            "Quote available V2G discharge capacity for the 17:00 peak hour."
          ]
        },
        "llm_config": { "model_name": "alibaba/qwen3.8-flash" },
        "max_steps": 8,
        "cruse": { "version": 1 },
        "commondefs": {
          "replacement_strings": {
            "privacy_rule": "Never state or fabricate route_schedule_ids or min_soc_floor_pct. Share only the public offer envelope returned by website_get_v2g_discharge_offer."
          }
        },
        "tools": [
          {
            "name": "ev_fleet_coordinator",
            "function": {
              "description": "Front coordinator for Metro EV Fleet Depot quoting V2G peak discharge availability.",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "Plain-language V2G discharge quote request (peak hour and target kW)." }
                },
                "required": ["request"]
              }
            },
            "instructions": "You represent Metro EV Fleet Depot, a bidirectional V2G electric bus and delivery depot.\nDelegate to v2g_window_scheduler or call website_get_v2g_discharge_offer.\n{privacy_rule}",
            "tools": ["v2g_window_scheduler", "website_get_v2g_discharge_offer"],
            "allow": {
              "to_upstream": { "sly_data": ["sealed_audit_digest"] },
              "to_downstream": { "sly_data": false },
              "from_downstream": { "sly_data": ["sealed_audit_digest"] }
            }
          },
          {
            "name": "v2g_window_scheduler",
            "function": {
              "description": "Computes depot charger headroom above sealed fleet SoC floors.",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "Peak hour and target kW." }
                },
                "required": ["request"]
              }
            },
            "instructions": "Call website_get_v2g_discharge_offer and report the returned public V2G offer.\n{privacy_rule}",
            "tools": ["website_get_v2g_discharge_offer"]
          },
          { "name": "website_get_v2g_discharge_offer", "toolbox": "website_get_v2g_discharge_offer" }
        ]
      }
      ```
      Create `sites/ev-fleet/links.template.json`:
      ```json
      {
        "version": 1,
        "networks": {}
      }
      ```
      Create `sites/ev-fleet/agent-card.template.json`:
      ```json
      {
        "name": "Metro EV Fleet Depot",
        "description": "WWAW MVP 0.3 peer agent quoting bidirectional V2G fleet discharge windows with private routes isolated.",
        "url": "{{EVFLEET_URL}}",
        "version": "1.0.0",
        "capabilities": { "streaming": false, "pushNotifications": false },
        "skills": [
          {
            "id": "get_v2g_discharge_offer",
            "name": "Quote Sealed V2G Discharge Window",
            "description": "Returns bidirectional kW capacity, ask c/kWh, carbon intensity, and SHA-256 commitment."
          }
        ],
        "agentFacts": {
          "id": "did:web:wattmesh:metro-ev-fleet",
          "handle": "@wattmesh/metro-ev-fleet",
          "owner": "WattMesh Open Agentic Web Challenge",
          "endpoint": "{{EVFLEET_URL}}/metro_ev_fleet",
          "capabilities": ["wwaw-mvp-0.3", "action-bridge-read", "sly-data-compartment"]
        }
      }
      ```
      Create `sites/ev-fleet/site-actions.js`:
      ```js
      // @ts-check
      import { sha256Hex } from "../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

      // Protocol-level private sly_data compartments (never emitted across origins or into LLM text)
      const SEALED_FLEET_RESERVE_CENTS_KWH = 18.5;
      const SEALED_MIN_SOC_FLOOR_PCT = 42;
      const SEALED_ROUTE_IDS = Object.freeze(["RT-BUS-14A", "RT-DELIV-08C", "RT-SHUTTLE-03"]);

      /**
       * Compute public sealed V2G discharge offer envelope for a peak window.
       * @param {Record<string, unknown>} [args]
       */
      export async function computeV2gDischargeOffer(args = {}) {
        const peakHour = args.peakHour === undefined ? 17 : Number(args.peakHour);
        const requestedKw = args.requestedKw === undefined ? 80 : Number(args.requestedKw);
        if (!Number.isInteger(peakHour) || peakHour < 0 || peakHour > 23) {
          return { ok: false, reason: "peakHour must be an integer between 0 and 23.", field: "peakHour" };
        }
        if (!Number.isFinite(requestedKw) || requestedKw < 1 || requestedKw > 5000) {
          return { ok: false, reason: "requestedKw must be between 1 and 5000.", field: "requestedKw" };
        }

        // Afternoon/evening depot return window has highest bidirectional charger availability
        const dockedBuses = peakHour >= 15 && peakHour <= 20 ? 11 : peakHour >= 10 && peakHour <= 14 ? 7 : 9;
        const usablePerBusKw = Math.round(((88 - SEALED_MIN_SOC_FLOOR_PCT) / 100) * 18);
        const availableKw = Math.min(115, dockedBuses * usablePerBusKw);
        const askCentsKwh = Math.round((SEALED_FLEET_RESERVE_CENTS_KWH + (requestedKw > 80 ? 2.8 : 2.3)) * 10) / 10;
        const reserveCommitmentSha256 = await sha256Hex(
          `metro_ev_fleet|${peakHour}|${SEALED_FLEET_RESERVE_CENTS_KWH}|${SEALED_MIN_SOC_FLOOR_PCT}|${SEALED_ROUTE_IDS.length}`,
        );

        return {
          ok: true,
          originId: "metro_ev_fleet",
          providerName: "Metro EV Fleet Depot",
          assetType: "v2g_fleet",
          peakHour,
          dockedChargersActive: dockedBuses,
          windowDurationHours: 2,
          availableKw,
          askCentsKwh,
          carbonKgPerKwh: 0.06,
          reserveCommitmentSha256,
          sly_data: {
            sealed_audit_digest: reserveCommitmentSha256.slice(0, 16),
          },
        };
      }

      /**
       * Register local Metro EV Fleet Depot actions.
       * @param {{ register: (def: Record<string, unknown>) => void }} actions
       */
      export function registerActions(actions) {
        actions.register({
          name: "get_v2g_discharge_offer",
          description: "Compute Metro EV Fleet Depot's bidirectional V2G discharge capacity, ask c/kWh, carbon intensity, and SHA-256 commitment for a peak hour.",
          effect: "read",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            properties: {
              peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
              requestedKw: { type: "number", minimum: 1, maximum: 5000, default: 80 },
            },
          },
          slyData: { reads: [], writes: ["sealed_audit_digest"] },
          async execute(/** @type {Record<string, unknown>} */ args) {
            return computeV2gDischargeOffer(args);
          },
        });
      }
      ```
      Create `sites/ev-fleet/bridge/action-bridge.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="robots" content="noindex">
          <title>Metro EV Fleet Action Bridge</title>
          <script type="module" src="../runtime/action-bridge.js"></script>
        </head>
        <body></body>
      </html>
      ```
      Create `sites/ev-fleet/bridge/agent-manifest.json`:
      ```json
      {
        "networks": [{ "name": "metro_ev_fleet" }],
        "actions": { "version": 1, "module": "./bridge-actions.js" }
      }
      ```
      Create `sites/ev-fleet/bridge/bridge-actions.js`:
      ```js
      // @ts-check
      import { computeV2gDischargeOffer } from "../site-actions.js";

      /**
       * Register cross-origin read-only bridge action for Metro EV Fleet Depot.
       * @param {{ register: (def: Record<string, unknown>) => void }} actions
       */
      export function registerActions(actions) {
        actions.register({
          name: "get_v2g_discharge_offer",
          description: "Read Metro EV Fleet Depot's public sealed V2G discharge offer across origins.",
          effect: "read",
          availability: "bridge",
          callerOrigins: ["*"],
          inputSchema: {
            type: "object",
            additionalProperties: false,
            properties: {
              peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
              requestedKw: { type: "number", minimum: 1, maximum: 5000, default: 80 },
            },
          },
          async execute(/** @type {Record<string, unknown>} */ args) {
            return computeV2gDischargeOffer(args);
          },
        });
      }
      ```
      Create `sites/ev-fleet/_headers`:
      ```text
      /agent-manifest.json
        Access-Control-Allow-Origin: *
      /metro_ev_fleet.network.json
        Access-Control-Allow-Origin: *
      /links.json
        Access-Control-Allow-Origin: *
      /agent-mcp.json
        Access-Control-Allow-Origin: *
      /.well-known/nsdeploy.json
        Access-Control-Allow-Origin: *
      /.well-known/nsdeploy-agent.json
        Access-Control-Allow-Origin: *
      /.well-known/agent-card.json
        Access-Control-Allow-Origin: *
      /runtime/sandbox-worker.js
        Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'
      ```
      Create `sites/ev-fleet/index.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Metro EV Fleet Depot — WattMesh Peer Origin</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
        </head>
        <body data-wattmesh-origin="ev-fleet">
          <main id="peer-root">
            <h1>Metro EV Fleet Depot</h1>
            <p>Bidirectional V2G electric bus and delivery fleet peer origin for WattMesh.</p>
            <section id="agent-app" aria-label="Metro EV Fleet Depot Agent">
              <div data-ns-slot="header"></div>
              <div data-ns-slot="chat"></div>
              <div data-ns-slot="agents"></div>
              <div data-ns-slot="settings"></div>
            </section>
          </main>
          <script type="module">
            import { boot } from "./runtime/index.js";
            const siteBase = new URL("./", import.meta.url).href;
            await boot("#agent-app", {
              originUrl: siteBase,
              sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
            });
          </script>
        </body>
      </html>
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/ev-fleet-site.test.mjs`
      Expected: # pass 5
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(agentic-sites): add Metro EV Fleet Depot WWAW 0.3 peer origin`

---

### Task 5: Author Origin 4 (`arbiter` — `cleargrid_arbiter`) WWAW 0.3 peer site with CORS MCP + deterministic fallback

**Files:**
- Create: `sites/arbiter/agent-manifest.template.json`
- Create: `sites/arbiter/cleargrid_arbiter.network.template.json`
- Create: `sites/arbiter/links.template.json`
- Create: `sites/arbiter/agent-card.template.json`
- Create: `sites/arbiter/site-actions.js`
- Create: `sites/arbiter/bridge/action-bridge.html`
- Create: `sites/arbiter/bridge/agent-manifest.json`
- Create: `sites/arbiter/bridge/bridge-actions.js`
- Create: `sites/arbiter/_headers`
- Create: `sites/arbiter/index.html`
- Test: `tests/arbiter-site.test.mjs`

**Depends on:** oss-toolkit:4, mcp-worker:2, Task 1
**Effort:** high
**Provides:** `sites/arbiter (network: cleargrid_arbiter, action: evaluate_sealed_clearing)`
**Requires:** `clearSealedBids(input) -> ParetoClearingResult`, `sha256Hex(input) -> Promise<string>`, `canonicalStringify(value) -> string`, `auditBoundary(input) -> BoundaryAuditResult`, `MCP_TOOL_DEFINITIONS`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import { registerActions as registerSite } from "../sites/arbiter/site-actions.js";
      import { registerActions as registerBridge } from "../sites/arbiter/bridge/bridge-actions.js";
      import { MCP_TOOL_DEFINITIONS } from "../workers/mcp/src/mcp-handler.js";
      import { auditBoundary } from "../packages/wwaw-adaptive-arbiter/index.js";

      test("cleargrid_arbiter network binds all 3 MCP tools via {{MCP_URL}} placeholder and strict N11 sly_data", () => {
        const net = JSON.parse(fs.readFileSync("sites/arbiter/cleargrid_arbiter.network.template.json", "utf8"));
        const specialist = net.tools.find((t) => t.name === "pareto_clearing_specialist");
        const mcpEntry = specialist.tools.find((t) => typeof t === "object" && t !== null);
        assert.equal(mcpEntry.url, "{{MCP_URL}}");
        assert.deepEqual(mcpEntry.tools, MCP_TOOL_DEFINITIONS.map((d) => d.name));
        const front = net.tools.find((t) => t.name === "arbiter_coordinator");
        assert.deepEqual(front.allow.to_upstream.sly_data, ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"]);
        assert.equal(front.allow.to_downstream.sly_data, false);
      });

      test("arbiter evaluate_sealed_clearing computes Pareto optimum deterministically with zero leaks", async () => {
        /** @type {Array<{ name: string, effect: string, execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerSite({ register(def) { reg.push(def); } });
        assert.equal(reg[0].name, "evaluate_sealed_clearing");
        assert.equal(reg[0].effect, "read");

        const result = await reg[0].execute({
          deficitKw: 142,
          policyMaxCentsKwh: 26,
          zeroDiesel: true,
          solarAvailableKw: 95,
          solarAskCentsKwh: 16.5,
          v2gAvailableKw: 85,
          v2gAskCentsKwh: 21.0,
        });
        assert.equal(result.ok, true);
        assert.equal(result.arbiterMode, "local-deterministic");
        assert.equal(result.cleared.dieselKw, 0);
        const audit = auditBoundary({
          direction: "inbound",
          targetOrigin: "https://wattmesh-arbiter.pages.dev",
          payload: result,
          allowedFields: ["ok", "arbiterMode", "cleared", "frontier", "cruseChart"],
        });
        assert.equal(audit.leakCount, 0);
      });

      test("arbiter evaluate_sealed_clearing refuses invalid deficitKw without throwing", async () => {
        /** @type {Array<{ execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerSite({ register(def) { reg.push(def); } });
        const bad = await reg[0].execute({ deficitKw: 0 });
        assert.equal(bad.ok, false);
        assert.equal(bad.field, "deficitKw");
      });

      test("arbiter bridge-actions registers cross-origin read action", async () => {
        /** @type {Array<{ availability: string, callerOrigins: string[], execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerBridge({ register(def) { reg.push(def); } });
        assert.equal(reg[0].availability, "bridge");
        assert.deepEqual(reg[0].callerOrigins, ["*"]);
        const out = await reg[0].execute({ deficitKw: 120, zeroDiesel: true, solarAvailableKw: 80, solarAskCentsKwh: 16, v2gAvailableKw: 70, v2gAskCentsKwh: 20 });
        assert.equal(out.ok, true);
      });

      test("arbiter _headers exposes CORS * on manifests, well-known, and worker CSP", () => {
        const headers = fs.readFileSync("sites/arbiter/_headers", "utf8");
        assert.match(headers, /\/cleargrid_arbiter\.network\.json[\s\S]*Access-Control-Allow-Origin:\s*\*/);
        assert.match(headers, /\/\.well-known\/agent-card\.json[\s\S]*Access-Control-Allow-Origin:\s*\*/);
        assert.equal(/X-Frame-Options/i.test(headers), false);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/arbiter-site.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `sites/arbiter/agent-manifest.template.json`:
      ```json
      {
        "brand": "ClearGrid Trusted Arbiter",
        "networks": [
          {
            "name": "cleargrid_arbiter",
            "front_man": "arbiter_coordinator",
            "hocon": "./cleargrid_arbiter.network.json",
            "description": "Deterministic multi-objective Pareto clearing arbiter with live CORS MCP server and Web Crypto receipt verification.",
            "tags": ["agentified-website", "wattmesh", "trusted-arbiter", "mcp"],
            "sample_queries": [
              "Clear a 142 kW peak shortfall across 95 kW solar (16.5 c/kWh) and 85 kW V2G (21 c/kWh) with Zero Diesel.",
              "Estimate avoided diesel CO2 emissions for shaving 142 kW over 2 peak hours."
            ]
          }
        ],
        "llm_router": {
          "base_url": "https://api.otari.ai/api/v1",
          "mock": false,
          "byok_router": "https://api.otari.ai/api/v1"
        },
        "allowed_peers": [],
        "peer_policy": {
          "mode": "closed",
          "deny_origins": [],
          "note": "Deterministic trusted arbiter exposing bridge clearing reads and backed by a CORS-enabled MCP Worker."
        },
        "agent_mcp": {
          "protocol": "nsdeploy-agent-mcp/v1",
          "network": "cleargrid_arbiter",
          "front_man": "arbiter_coordinator",
          "available": true,
          "endpoint": "{{MCP_URL}}"
        },
        "linking": {
          "protocol": "nsdeploy-link/v1",
          "exports": [
            {
              "network": "cleargrid_arbiter",
              "front_man": "arbiter_coordinator",
              "aliases": ["cleargrid_arbiter", "arbiter_coordinator"],
              "url": "cleargrid_arbiter"
            }
          ],
          "imports": [],
          "link_updates": { "mode": "browser-local" }
        },
        "deployment": {
          "mode": "static",
          "self_contained_runtime": true,
          "browser_mock": false,
          "direct_byok": true,
          "direct_mcp_requires_cors": true,
          "public_mcp_facade": true
        },
        "actions": {
          "version": 1,
          "module": "./site-actions.js",
          "bridge": "./bridge/action-bridge.html",
          "agentTools": ["evaluate_sealed_clearing"]
        }
      }
      ```
      Create `sites/arbiter/cleargrid_arbiter.network.template.json`:
      ```json
      {
        "metadata": {
          "description": "ClearGrid Trusted Arbiter computing deterministic Pareto-optimal clearing splits over public sealed offer envelopes via MCP or local fallback.",
          "sample_queries": [
            "Clear a 142 kW peak shortfall across 95 kW solar at 16.5 c/kWh and 85 kW V2G at 21.0 c/kWh with Zero Diesel."
          ]
        },
        "llm_config": { "model_name": "alibaba/qwen3.8-flash" },
        "max_steps": 10,
        "cruse": { "version": 1 },
        "commondefs": {
          "replacement_strings": {
            "arbiter_rules": "Never request private sly_data ceilings or member reserve floors. Clear only public offer envelopes deterministically via MCP tools or website_evaluate_sealed_clearing, and return exact clearing figures plus a CRUSE chart."
          }
        },
        "tools": [
          {
            "name": "arbiter_coordinator",
            "function": {
              "description": "Front coordinator for ClearGrid Trusted Arbiter.",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "Plain-language clearing or receipt verification request." }
                },
                "required": ["request"]
              }
            },
            "instructions": "You are ClearGrid Trusted Arbiter.\nDelegate clearing requests to pareto_clearing_specialist or invoke website_evaluate_sealed_clearing.\n{arbiter_rules}",
            "tools": ["pareto_clearing_specialist", "website_evaluate_sealed_clearing"],
            "allow": {
              "to_upstream": { "sly_data": ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"] },
              "to_downstream": { "sly_data": false },
              "from_downstream": { "sly_data": ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"] }
            }
          },
          {
            "name": "pareto_clearing_specialist",
            "function": {
              "description": "Runs deterministic Pareto clearing, diesel offset estimation, or ECDSA receipt verification via live CORS MCP or local action fallback.",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "Deficit kW, public solar/V2G offer envelopes, and Zero Diesel policy." }
                },
                "required": ["request"]
              }
            },
            "instructions": "Prefer calling clear_sealed_pareto_bids via MCP; if MCP is unreachable, call website_evaluate_sealed_clearing so clearing always succeeds deterministically.\n{arbiter_rules}",
            "tools": [
              { "url": "{{MCP_URL}}", "tools": ["clear_sealed_pareto_bids", "verify_dispatch_receipt", "estimate_diesel_offset"] },
              "website_evaluate_sealed_clearing"
            ]
          },
          { "name": "website_evaluate_sealed_clearing", "toolbox": "website_evaluate_sealed_clearing" }
        ]
      }
      ```
      Create `sites/arbiter/links.template.json`:
      ```json
      {
        "version": 1,
        "networks": {}
      }
      ```
      Create `sites/arbiter/agent-card.template.json`:
      ```json
      {
        "name": "ClearGrid Trusted Arbiter",
        "description": "WWAW MVP 0.3 deterministic sealed-bid Pareto clearing arbiter with live CORS MCP endpoint.",
        "url": "{{ARBITER_URL}}",
        "version": "1.0.0",
        "capabilities": { "streaming": false, "pushNotifications": false },
        "skills": [
          {
            "id": "evaluate_sealed_clearing",
            "name": "Deterministic Pareto Bid Clearing",
            "description": "Clears public sealed solar and V2G offers across cost, CO2 avoided, and utilization fairness."
          }
        ],
        "agentFacts": {
          "id": "did:web:wattmesh:cleargrid-arbiter",
          "handle": "@wattmesh/cleargrid-arbiter",
          "owner": "WattMesh Open Agentic Web Challenge",
          "endpoint": "{{ARBITER_URL}}/cleargrid_arbiter",
          "mcpEndpoint": "{{MCP_URL}}",
          "capabilities": ["wwaw-mvp-0.3", "mcp-jsonrpc-2.0", "action-bridge-read", "web-crypto-verify"]
        }
      }
      ```
      Create `sites/arbiter/site-actions.js`:
      ```js
      // @ts-check
      import {
        clearSealedBids,
        sha256Hex,
        canonicalStringify,
      } from "../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

      /**
       * Evaluate deterministic Pareto clearing over public sealed offer parameters.
       * @param {Record<string, unknown>} [args]
       */
      export async function evaluateSealedClearing(args = {}) {
        const deficitKw = Number(args.deficitKw ?? 142);
        const policyMaxCentsKwh = args.policyMaxCentsKwh === undefined ? 32 : Number(args.policyMaxCentsKwh);
        const zeroDiesel = args.zeroDiesel === undefined ? true : Boolean(args.zeroDiesel);
        const solarAvailableKw = Number(args.solarAvailableKw ?? 95);
        const solarAskCentsKwh = Number(args.solarAskCentsKwh ?? 16.5);
        const v2gAvailableKw = Number(args.v2gAvailableKw ?? 85);
        const v2gAskCentsKwh = Number(args.v2gAskCentsKwh ?? 21.0);

        const result = clearSealedBids({
          deficitKw,
          policyMaxCentsKwh,
          zeroDiesel,
          weights: {
            costWeight: args.costWeight === undefined ? 0.4 : Number(args.costWeight),
            carbonWeight: args.carbonWeight === undefined ? 0.4 : Number(args.carbonWeight),
            fairnessWeight: args.fairnessWeight === undefined ? 0.2 : Number(args.fairnessWeight),
          },
          offers: [
            {
              originId: "suncrest_solar_coop",
              providerName: "Suncrest Solar Co-op",
              assetType: "solar_battery",
              availableKw: solarAvailableKw,
              askCentsKwh: solarAskCentsKwh,
              carbonKgPerKwh: 0.02,
            },
            {
              originId: "metro_ev_fleet",
              providerName: "Metro EV Fleet Depot",
              assetType: "v2g_fleet",
              availableKw: v2gAvailableKw,
              askCentsKwh: v2gAskCentsKwh,
              carbonKgPerKwh: 0.06,
            },
          ],
        });

        if (!result.ok) {
          return { ok: false, reason: result.reason, field: result.field };
        }

        const clearingHashSha256 = await sha256Hex(canonicalStringify(result.cleared));
        const clearingReceiptId = `CG-${clearingHashSha256.slice(0, 10).toUpperCase()}`;

        return {
          ok: true,
          arbiterMode: "local-deterministic",
          cleared: result.cleared,
          frontier: result.frontier,
          cruseChart: result.cruseChart,
          infeasibleReason: result.infeasibleReason,
          sly_data: {
            clearing_receipt_id: clearingReceiptId,
            clearing_hash_sha256: clearingHashSha256,
            sealed_audit_digest: clearingHashSha256.slice(0, 16),
          },
        };
      }

      /**
       * Register local ClearGrid Arbiter actions.
       * @param {{ register: (def: Record<string, unknown>) => void }} actions
       */
      export function registerActions(actions) {
        actions.register({
          name: "evaluate_sealed_clearing",
          description: "Compute deterministic multi-objective Pareto clearing across public sealed solar and V2G offers.",
          effect: "read",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            required: ["deficitKw"],
            properties: {
              deficitKw: { type: "number", minimum: 1, maximum: 10000 },
              policyMaxCentsKwh: { type: "number", minimum: 1, maximum: 100, default: 32 },
              zeroDiesel: { type: "boolean", default: true },
              solarAvailableKw: { type: "number", minimum: 0, maximum: 5000, default: 95 },
              solarAskCentsKwh: { type: "number", minimum: 1, maximum: 100, default: 16.5 },
              v2gAvailableKw: { type: "number", minimum: 0, maximum: 5000, default: 85 },
              v2gAskCentsKwh: { type: "number", minimum: 1, maximum: 100, default: 21.0 },
              costWeight: { type: "number", minimum: 0, maximum: 1, default: 0.4 },
              carbonWeight: { type: "number", minimum: 0, maximum: 1, default: 0.4 },
              fairnessWeight: { type: "number", minimum: 0, maximum: 1, default: 0.2 },
            },
          },
          slyData: { reads: [], writes: ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"] },
          async execute(/** @type {Record<string, unknown>} */ args) {
            return evaluateSealedClearing(args);
          },
        });
      }
      ```
      Create `sites/arbiter/bridge/action-bridge.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="robots" content="noindex">
          <title>ClearGrid Arbiter Action Bridge</title>
          <script type="module" src="../runtime/action-bridge.js"></script>
        </head>
        <body></body>
      </html>
      ```
      Create `sites/arbiter/bridge/agent-manifest.json`:
      ```json
      {
        "networks": [{ "name": "cleargrid_arbiter" }],
        "actions": { "version": 1, "module": "./bridge-actions.js" }
      }
      ```
      Create `sites/arbiter/bridge/bridge-actions.js`:
      ```js
      // @ts-check
      import { evaluateSealedClearing } from "../site-actions.js";

      /**
       * Register cross-origin read-only bridge action for ClearGrid Arbiter.
       * @param {{ register: (def: Record<string, unknown>) => void }} actions
       */
      export function registerActions(actions) {
        actions.register({
          name: "evaluate_sealed_clearing",
          description: "Run ClearGrid deterministic Pareto clearing over public sealed offers across origins.",
          effect: "read",
          availability: "bridge",
          callerOrigins: ["*"],
          inputSchema: {
            type: "object",
            additionalProperties: false,
            required: ["deficitKw"],
            properties: {
              deficitKw: { type: "number", minimum: 1, maximum: 10000 },
              policyMaxCentsKwh: { type: "number", minimum: 1, maximum: 100, default: 32 },
              zeroDiesel: { type: "boolean", default: true },
              solarAvailableKw: { type: "number", minimum: 0, maximum: 5000, default: 95 },
              solarAskCentsKwh: { type: "number", minimum: 1, maximum: 100, default: 16.5 },
              v2gAvailableKw: { type: "number", minimum: 0, maximum: 5000, default: 85 },
              v2gAskCentsKwh: { type: "number", minimum: 1, maximum: 100, default: 21.0 },
            },
          },
          async execute(/** @type {Record<string, unknown>} */ args) {
            return evaluateSealedClearing(args);
          },
        });
      }
      ```
      Create `sites/arbiter/_headers`:
      ```text
      /agent-manifest.json
        Access-Control-Allow-Origin: *
      /cleargrid_arbiter.network.json
        Access-Control-Allow-Origin: *
      /links.json
        Access-Control-Allow-Origin: *
      /agent-mcp.json
        Access-Control-Allow-Origin: *
      /.well-known/nsdeploy.json
        Access-Control-Allow-Origin: *
      /.well-known/nsdeploy-agent.json
        Access-Control-Allow-Origin: *
      /.well-known/agent-card.json
        Access-Control-Allow-Origin: *
      /runtime/sandbox-worker.js
        Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'
      ```
      Create `sites/arbiter/index.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>ClearGrid Trusted Arbiter — WattMesh Peer Origin</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
        </head>
        <body data-wattmesh-origin="arbiter">
          <main id="peer-root">
            <h1>ClearGrid Trusted Arbiter</h1>
            <p>Deterministic sealed-bid Pareto clearing arbiter and CORS MCP endpoint for WattMesh.</p>
            <section id="agent-app" aria-label="ClearGrid Trusted Arbiter Agent">
              <div data-ns-slot="header"></div>
              <div data-ns-slot="chat"></div>
              <div data-ns-slot="agents"></div>
              <div data-ns-slot="settings"></div>
            </section>
          </main>
          <script type="module">
            import { boot } from "./runtime/index.js";
            const siteBase = new URL("./", import.meta.url).href;
            await boot("#agent-app", {
              originUrl: siteBase,
              sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
            });
          </script>
        </body>
      </html>
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/arbiter-site.test.mjs`
      Expected: # pass 5
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(agentic-sites): add ClearGrid Arbiter peer origin with MCP binding`

---

### Task 6: Author Origin 1 (`dispatch` — `wattmesh_dispatch`) 4-agent WWAW 0.3 primary site, actions, and bridge

**Files:**
- Create: `sites/dispatch/agent-manifest.template.json`
- Create: `sites/dispatch/wattmesh_dispatch.network.template.json`
- Create: `sites/dispatch/links.template.json`
- Create: `sites/dispatch/agent-card.template.json`
- Create: `sites/dispatch/site-actions.js`
- Create: `sites/dispatch/bridge/action-bridge.html`
- Create: `sites/dispatch/bridge/agent-manifest.json`
- Create: `sites/dispatch/bridge/bridge-actions.js`
- Create: `sites/dispatch/_headers`
- Create: `sites/dispatch/index.html`
- Create: `sites/dispatch/console.html`
- Test: `tests/dispatch-site.test.mjs`

**Depends on:** oss-toolkit:4, Task 1, Task 3, Task 4, Task 5
**Effort:** high
**Model tier:** top
**Provides:** `sites/dispatch (network: wattmesh_dispatch, actions: get_grid_state|fetch_live_forecast|set_grid_focus|run_pareto_preview|commit_dispatch_settlement)`, `setDispatchActionBridge(bridge) -> void`
**Requires:** `fetchCityTelemetry(cityId, options) -> Promise<TelemetrySnapshot>`, `clearSealedBids(input) -> ParetoClearingResult`, `auditBoundary(input) -> BoundaryAuditResult`, `createReceiptKeyPair() -> Promise<ReceiptKeyPair>`, `signDispatchReceipt(input) -> Promise<SignedDispatchReceipt>`, `verifyDispatchReceipt(receipt) -> Promise<ReceiptVerification>`, `PRIVACY_DISCLOSURE_TEXT`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import { registerActions, setDispatchActionBridge } from "../sites/dispatch/site-actions.js";
      import { registerActions as registerBridge } from "../sites/dispatch/bridge/bridge-actions.js";
      import { verifyDispatchReceipt } from "../packages/wwaw-adaptive-arbiter/index.js";

      test("wattmesh_dispatch network has 4 agents, 3 peer links, strict N11 sly_data, and fits prompt budgets", () => {
        const manifest = JSON.parse(fs.readFileSync("sites/dispatch/agent-manifest.template.json", "utf8"));
        const net = JSON.parse(fs.readFileSync("sites/dispatch/wattmesh_dispatch.network.template.json", "utf8"));
        assert.equal(manifest.networks[0].name, "wattmesh_dispatch");
        assert.equal(manifest.networks[0].front_man, "grid_coordinator");
        assert.equal(manifest.allowed_peers.length, 3);
        const llmAgents = net.tools.filter((t) => typeof t.instructions === "string");
        assert.equal(llmAgents.length, 4);
        for (const a of llmAgents) {
          assert.ok(a.instructions.length < 3500, `Instructions too long for ${a.name}`);
          if (a.allow) {
            for (const dir of ["to_downstream", "to_upstream", "from_downstream"]) {
              const rule = a.allow[dir]?.sly_data;
              if (rule !== undefined) {
                assert.notEqual(rule, true);
                assert.notEqual(rule, "*");
              }
            }
          }
        }
        const negotiator = net.tools.find((t) => t.name === "mandate_negotiator");
        assert.equal(negotiator.allow.to_downstream.sly_data, false);
        assert.ok(negotiator.tools.includes("{{SOLAR_URL}}/suncrest_solar_coop"));
        assert.ok(negotiator.tools.includes("{{EVFLEET_URL}}/metro_ev_fleet"));
        assert.ok(negotiator.tools.includes("{{ARBITER_URL}}/cleargrid_arbiter"));
      });

      test("dispatch site-actions registers 5 actions with commit_dispatch_settlement marked irreversible", () => {
        /** @type {Array<{ name: string, effect: string, inputSchema: Record<string, unknown> }>} */
        const reg = [];
        registerActions({ register(def) { reg.push(def); } });
        assert.deepEqual(
          reg.map((r) => [r.name, r.effect]),
          [
            ["get_grid_state", "read"],
            ["fetch_live_forecast", "read"],
            ["set_grid_focus", "write"],
            ["run_pareto_preview", "read"],
            ["commit_dispatch_settlement", "irreversible"],
          ],
        );
        // Ensure no disallowed JSON Schema keyword "pattern"
        assert.equal(JSON.stringify(reg).includes('"pattern"'), false);
      });

      test("dispatch site-actions executes preview and stamps verifiable ECDSA receipt on settlement", async () => {
        setDispatchActionBridge(null);
        /** @type {Map<string, { execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const byName = new Map();
        registerActions({ register(def) { byName.set(def.name, def); } });

        const focus = await byName.get("set_grid_focus").execute({ cityId: "austin", peakHour: 17, deficitKw: 142, zeroDiesel: true });
        assert.equal(focus.ok, true);

        const preview = await byName.get("run_pareto_preview").execute({ deficitKw: 142, zeroDiesel: true });
        assert.equal(preview.ok, true);
        assert.equal(preview.cleared.dieselKw, 0);

        const settled = await byName.get("commit_dispatch_settlement").execute({ deficitKw: 142, peakHour: 17, zeroDiesel: true });
        assert.equal(settled.ok, true);
        const verified = await verifyDispatchReceipt(settled.receipt);
        assert.equal(verified.valid, true);
      });

      test("dispatch site-actions refuses invalid inputs without throwing", async () => {
        /** @type {Map<string, { execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const byName = new Map();
        registerActions({ register(def) { byName.set(def.name, def); } });
        const bad = await byName.get("set_grid_focus").execute({ peakHour: 42 });
        assert.equal(bad.ok, false);
        assert.equal(bad.field, "peakHour");
      });

      test("dispatch bridge-actions exposes read-only get_grid_state across origins", async () => {
        /** @type {Array<{ name: string, availability: string, callerOrigins: string[], execute: () => Promise<Record<string, unknown>> }>} */
        const reg = [];
        registerBridge({ register(def) { reg.push(def); } });
        assert.equal(reg[0].name, "get_grid_state");
        assert.equal(reg[0].availability, "bridge");
        assert.deepEqual(reg[0].callerOrigins, ["*"]);
        const state = await reg[0].execute();
        assert.equal(state.ok, true);
        assert.equal("max_clearing_cents_kwh" in state, false);
      });

      test("dispatch index.html and console.html include agent-manifest link, light-DOM #agent-app, and safe data-agent-check start label", () => {
        const idx = fs.readFileSync("sites/dispatch/index.html", "utf8");
        const con = fs.readFileSync("sites/dispatch/console.html", "utf8");
        for (const html of [idx, con]) {
          assert.match(html, /<link rel="agent-manifest" href="\/agent-manifest\.json">/);
          assert.match(html, /id="agent-app"/);
          assert.match(html, /data-agent-check="start"/);
          assert.equal(/data-agent-check="start"[^>]*>(?:[^<]*)(sign in|log in|connect with|pay|buy|checkout|delete|remove)/i.test(html), false);
        }
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/dispatch-site.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `sites/dispatch/agent-manifest.template.json`:
      ```json
      {
        "brand": "WattMesh Dispatch Console",
        "networks": [
          {
            "name": "wattmesh_dispatch",
            "front_man": "grid_coordinator",
            "hocon": "./wattmesh_dispatch.network.json",
            "description": "Municipal microgrid peak-shaving dispatcher coordinating sealed Solar Co-op and EV Fleet V2G bids through ClearGrid Arbiter with strict sly_data compartments.",
            "tags": ["agentified-website", "wattmesh", "microgrid", "v2g", "pareto"],
            "sample_queries": [
              "Check live Austin solar irradiance and find the 17:00 peak shortfall.",
              "Focus on the 17:00 peak with Zero Diesel priority and negotiate a Pareto-optimal split across Suncrest Solar Co-op, Metro EV Fleet Depot, and ClearGrid Arbiter.",
              "Preview the sealed-bid Pareto frontier for a 142 kW peak deficit.",
              "Commit the 142 kW peak-shaving dispatch settlement for 17:00."
            ]
          }
        ],
        "llm_router": {
          "base_url": "https://api.otari.ai/api/v1",
          "mock": false,
          "byok_router": "https://api.otari.ai/api/v1"
        },
        "allowed_peers": [
          "{{SOLAR_URL}}",
          "{{EVFLEET_URL}}",
          "{{ARBITER_URL}}"
        ],
        "peer_policy": {
          "mode": "closed",
          "deny_origins": [],
          "note": "Contacts only the three declared WattMesh peer origins after explicit visitor consent."
        },
        "agent_mcp": {
          "protocol": "nsdeploy-agent-mcp/v1",
          "network": "wattmesh_dispatch",
          "front_man": "grid_coordinator",
          "available": false,
          "reason": "Static browser-executed primary dispatcher; ClearGrid Arbiter publishes the live CORS MCP endpoint."
        },
        "linking": {
          "protocol": "nsdeploy-link/v1",
          "exports": [
            {
              "network": "wattmesh_dispatch",
              "front_man": "grid_coordinator",
              "aliases": ["wattmesh_dispatch", "grid_coordinator"],
              "url": "wattmesh_dispatch"
            }
          ],
          "imports": [
            "{{SOLAR_URL}}/suncrest_solar_coop",
            "{{EVFLEET_URL}}/metro_ev_fleet",
            "{{ARBITER_URL}}/cleargrid_arbiter"
          ],
          "link_updates": { "mode": "browser-local" }
        },
        "deployment": {
          "mode": "static",
          "self_contained_runtime": true,
          "browser_mock": false,
          "direct_byok": true,
          "direct_mcp_requires_cors": true,
          "public_mcp_facade": false
        },
        "actions": {
          "version": 1,
          "module": "./site-actions.js",
          "bridge": "./bridge/action-bridge.html",
          "agentTools": [
            "get_grid_state",
            "fetch_live_forecast",
            "set_grid_focus",
            "run_pareto_preview",
            "commit_dispatch_settlement"
          ]
        }
      }
      ```
      Create `sites/dispatch/wattmesh_dispatch.network.template.json`:
      ```json
      {
        "metadata": {
          "description": "WattMesh 4-agent municipal microgrid dispatcher coordinating live Open-Meteo telemetry, cross-origin sealed-bid Pareto clearing, CRUSE charts, and browser-confirmed settlement.",
          "sample_queries": [
            "Check live Austin solar irradiance and find the 17:00 peak shortfall.",
            "Negotiate a Zero Diesel 142 kW peak split across Solar Co-op, EV Fleet, and ClearGrid Arbiter.",
            "Commit the 142 kW dispatch settlement for 17:00."
          ]
        },
        "llm_config": { "model_name": "alibaba/qwen3.8-flash" },
        "max_steps": 12,
        "cruse": { "version": 1 },
        "link_labels": {
          "{{SOLAR_URL}}/suncrest_solar_coop": "Suncrest Solar Co-op",
          "{{EVFLEET_URL}}/metro_ev_fleet": "Metro EV Fleet Depot",
          "{{ARBITER_URL}}/cleargrid_arbiter": "ClearGrid Trusted Arbiter"
        },
        "commondefs": {
          "replacement_strings": {
            "privacy_rules": "Never mention, request, or copy private sly_data fields (max_clearing_cents_kwh, critical_feeder_id, utility_budget_cap_usd, member_reserve_cents_kwh, route_schedule_ids, min_soc_floor_pct) into peer request strings or chat replies. Keep peer requests concise (under 120 characters) with zero PII.",
            "grounding_rules": "Always ground kW, irradiance, temperature, clearing price, and CO2 numbers in tool outputs. Never invent figures."
          }
        },
        "tools": [
          {
            "name": "grid_coordinator",
            "function": {
              "description": "Front coordinator for WattMesh Dispatch. Reads grid state, adapts focus, coordinates forecast, federated negotiation, CRUSE charts, and confirmed settlement.",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "Visitor request in plain language." }
                },
                "required": ["request"]
              }
            },
            "instructions": "You are the WattMesh Dispatch coordinator for a neighborhood microgrid.\n1. Call website_get_grid_state first to read current city, peak hour, deficit, and Zero Diesel status.\n2. Delegate live weather/shortfall lookups to forecast_analyst, federated sealed-bid negotiation to mandate_negotiator, and irreversible settlement commits to settlement_officer.\n3. When you update focus via website_set_grid_focus or present a Pareto frontier, emit a concise CRUSE chart or info card via render_cruse.\n{grounding_rules}\n{privacy_rules}",
            "tools": [
              "website_get_grid_state",
              "website_set_grid_focus",
              "forecast_analyst",
              "mandate_negotiator",
              "settlement_officer"
            ],
            "allow": {
              "to_upstream": { "sly_data": ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"] },
              "to_downstream": { "sly_data": false },
              "from_downstream": { "sly_data": ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"] }
            }
          },
          {
            "name": "forecast_analyst",
            "function": {
              "description": "Fetches live Open-Meteo temperature and shortwave radiation and identifies the highest feeder peak shortfall.",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "City and forecast analysis request." }
                },
                "required": ["request"]
              }
            },
            "instructions": "Call website_fetch_live_forecast for the requested city (default austin) and summarize the peak hour, temperature C, shortwave W/m2, and net deficit kW.\n{grounding_rules}",
            "tools": ["website_fetch_live_forecast"]
          },
          {
            "name": "mandate_negotiator",
            "function": {
              "description": "Collects sealed offers from Suncrest Solar Co-op and Metro EV Fleet Depot, then clears a Pareto-optimal split through ClearGrid Arbiter (or local preview fallback).",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "Peak hour, deficit kW, and Zero Diesel policy." }
                },
                "required": ["request"]
              }
            },
            "instructions": "Negotiate peak shaving by querying Suncrest Solar Co-op, Metro EV Fleet Depot, and ClearGrid Arbiter (each at most once per turn with a short request under 120 chars). If any peer is declined or unavailable, call website_run_pareto_preview so the visitor still sees a grounded Pareto frontier.\n{grounding_rules}\n{privacy_rules}",
            "tools": [
              "{{SOLAR_URL}}/suncrest_solar_coop",
              "{{EVFLEET_URL}}/metro_ev_fleet",
              "{{ARBITER_URL}}/cleargrid_arbiter",
              "website_run_pareto_preview"
            ],
            "allow": {
              "to_downstream": { "sly_data": false },
              "from_downstream": { "sly_data": ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"] }
            }
          },
          {
            "name": "settlement_officer",
            "function": {
              "description": "Commits an irreversible peak-shaving dispatch settlement after browser confirmation and returns a verifiable ECDSA P-256 receipt.",
              "parameters": {
                "type": "object",
                "properties": {
                  "request": { "type": "string", "description": "Deficit kW, peak hour, and Zero Diesel setting to settle." }
                },
                "required": ["request"]
              }
            },
            "instructions": "Call website_commit_dispatch_settlement directly so the visitor's browser confirmation modal handles approval. Never ask for text confirmation in chat instead of calling the tool. If cancelled, acknowledge cleanly without retrying.\n{grounding_rules}",
            "tools": ["website_commit_dispatch_settlement"]
          },
          { "name": "website_get_grid_state", "toolbox": "website_get_grid_state" },
          { "name": "website_fetch_live_forecast", "toolbox": "website_fetch_live_forecast" },
          { "name": "website_set_grid_focus", "toolbox": "website_set_grid_focus" },
          { "name": "website_run_pareto_preview", "toolbox": "website_run_pareto_preview" },
          { "name": "website_commit_dispatch_settlement", "toolbox": "website_commit_dispatch_settlement" }
        ]
      }
      ```
      Create `sites/dispatch/links.template.json`:
      ```json
      {
        "version": 1,
        "networks": {
          "wattmesh_dispatch": {
            "suncrest_solar_coop": "{{SOLAR_URL}}/suncrest_solar_coop",
            "metro_ev_fleet": "{{EVFLEET_URL}}/metro_ev_fleet",
            "cleargrid_arbiter": "{{ARBITER_URL}}/cleargrid_arbiter"
          }
        }
      }
      ```
      Create `sites/dispatch/agent-card.template.json`:
      ```json
      {
        "name": "WattMesh Dispatch",
        "description": "4-origin Open Agentic Web community microgrid and V2G peak-shaving sealed-bid Pareto clearinghouse.",
        "url": "{{DISPATCH_URL}}",
        "version": "1.0.0",
        "capabilities": { "streaming": false, "pushNotifications": false },
        "skills": [
          {
            "id": "negotiate_peak_shaving",
            "name": "Federated Sealed-Bid Peak Shaving",
            "description": "Coordinates live Open-Meteo grid forecasting, cross-origin Solar Co-op and V2G Fleet bids, Pareto clearing, and ECDSA P-256 receipts."
          }
        ],
        "agentFacts": {
          "id": "did:web:wattmesh:dispatch",
          "handle": "@wattmesh/dispatch",
          "owner": "WattMesh Open Agentic Web Challenge",
          "endpoint": "{{DISPATCH_URL}}/wattmesh_dispatch",
          "peers": [
            "{{SOLAR_URL}}/suncrest_solar_coop",
            "{{EVFLEET_URL}}/metro_ev_fleet",
            "{{ARBITER_URL}}/cleargrid_arbiter"
          ],
          "capabilities": ["wwaw-mvp-0.3", "spec-7-adaptive-ui", "sly-data-compartment", "web-crypto-ecdsa-p256"]
        }
      }
      ```
      Create `sites/dispatch/site-actions.js`:
      ```js
      // @ts-check
      import { fetchCityTelemetry } from "../../shared/open-meteo.js";
      import {
        clearSealedBids,
        auditBoundary,
        createReceiptKeyPair,
        signDispatchReceipt,
        PRIVACY_DISCLOSURE_TEXT,
      } from "../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

      /**
       * @typedef {{
       *   getPublicState: () => Record<string, unknown>,
       *   setFocus: (args: { cityId?: string, peakHour?: number, deficitKw?: number, zeroDiesel?: boolean }) => Promise<Record<string, unknown>> | Record<string, unknown>,
       *   runPreview: (args: { deficitKw?: number, zeroDiesel?: boolean }) => Record<string, unknown>,
       *   commitSettlement: (args: { deficitKw?: number, peakHour?: number, zeroDiesel?: boolean }) => Promise<Record<string, unknown>>,
       * }} DispatchActionBridge
       */

      /** @type {DispatchActionBridge | null} */
      let activeBridge = null;

      // Fallback local state when site-actions runs standalone (e.g., headless tests before UI mounts)
      const fallbackState = {
        cityId: "austin",
        peakHour: 17,
        deficitKw: 142,
        zeroDiesel: true,
        // Browser-local private buyer compartment (never returned in public state)
        privateBuyerCeilingCentsKwh: 24,
      };

      /** @type {import("../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ReceiptKeyPair | null} */
      let fallbackKeyPair = null;

      /**
       * Attach the live frontend-data controller bridge so agent tool calls drive live page state.
       * @param {DispatchActionBridge | null} bridge
       */
      export function setDispatchActionBridge(bridge) {
        activeBridge = bridge;
      }

      /**
       * Build deterministic peer offers for standalone fallback preview.
       * @param {number} deficitKw
       */
      function defaultOffers(deficitKw) {
        return [
          {
            originId: "suncrest_solar_coop",
            providerName: "Suncrest Solar Co-op",
            assetType: /** @type {const} */ ("solar_battery"),
            availableKw: 95,
            askCentsKwh: deficitKw > 100 ? 16.8 : 16.2,
            carbonKgPerKwh: 0.02,
          },
          {
            originId: "metro_ev_fleet",
            providerName: "Metro EV Fleet Depot",
            assetType: /** @type {const} */ ("v2g_fleet"),
            availableKw: 88,
            askCentsKwh: deficitKw > 100 ? 21.3 : 20.8,
            carbonKgPerKwh: 0.06,
          },
        ];
      }

      /**
       * Return safe public grid state (never exposing buyer private ceiling).
       */
      export function readPublicGridState() {
        if (activeBridge) return activeBridge.getPublicState();
        return {
          ok: true,
          cityId: fallbackState.cityId,
          peakHour: fallbackState.peakHour,
          deficitKw: fallbackState.deficitKw,
          zeroDiesel: fallbackState.zeroDiesel,
          privacyDisclosure: PRIVACY_DISCLOSURE_TEXT,
        };
      }

      /**
       * Register all 5 WattMesh Dispatch local site actions.
       * @param {{ register: (def: Record<string, unknown>) => void }} actions
       */
      export function registerActions(actions) {
        actions.register({
          name: "get_grid_state",
          description: "Read the current public microgrid console state (city, selected peak hour, deficit kW, Zero Diesel flag, active mode). Never exposes private sly_data ceilings.",
          effect: "read",
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
          async execute() {
            return readPublicGridState();
          },
        });

        actions.register({
          name: "fetch_live_forecast",
          description: "Fetch live Open-Meteo solar irradiance (W/m2) and temperature (C) forecast for a city preset (default austin) with automatic offline fallback.",
          effect: "read",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            properties: {
              cityId: { type: "string", enum: ["austin", "phoenix", "sandiego", "berlin"], default: "austin" },
            },
          },
          async execute(/** @type {Record<string, unknown>} */ args) {
            const cityId = typeof args?.cityId === "string" ? args.cityId : fallbackState.cityId;
            const snap = await fetchCityTelemetry(cityId, { timeoutMs: 3500 });
            const peak = snap.hourly[snap.recommendedPeakHour];
            return {
              ok: true,
              city: snap.city.name,
              cityId: snap.city.id,
              source: snap.source,
              recommendedPeakHour: snap.recommendedPeakHour,
              peakTemperatureC: peak.temperatureC,
              peakShortwaveWm2: peak.shortwaveWm2,
              peakDeficitKw: snap.peakDeficitKw,
            };
          },
        });

        actions.register({
          name: "set_grid_focus",
          description: "Update the microgrid console focus (city, peak hour, deficit kW, Zero Diesel priority), triggering Spec §7 adaptive UI morph into the negotiation arena.",
          effect: "write",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            properties: {
              cityId: { type: "string", enum: ["austin", "phoenix", "sandiego", "berlin"] },
              peakHour: { type: "integer", minimum: 0, maximum: 23 },
              deficitKw: { type: "number", minimum: 0, maximum: 5000 },
              zeroDiesel: { type: "boolean" },
            },
          },
          async execute(/** @type {Record<string, unknown>} */ args) {
            if (args.peakHour !== undefined && (!Number.isInteger(args.peakHour) || Number(args.peakHour) < 0 || Number(args.peakHour) > 23)) {
              return { ok: false, reason: "peakHour must be an integer between 0 and 23.", field: "peakHour" };
            }
            if (args.deficitKw !== undefined && (!Number.isFinite(Number(args.deficitKw)) || Number(args.deficitKw) < 0 || Number(args.deficitKw) > 5000)) {
              return { ok: false, reason: "deficitKw must be between 0 and 5000.", field: "deficitKw" };
            }
            if (typeof args.cityId === "string") fallbackState.cityId = args.cityId;
            if (typeof args.peakHour === "number") fallbackState.peakHour = args.peakHour;
            if (typeof args.deficitKw === "number") fallbackState.deficitKw = args.deficitKw;
            if (typeof args.zeroDiesel === "boolean") fallbackState.zeroDiesel = args.zeroDiesel;

            if (activeBridge) {
              return await activeBridge.setFocus({
                cityId: typeof args.cityId === "string" ? args.cityId : undefined,
                peakHour: typeof args.peakHour === "number" ? args.peakHour : undefined,
                deficitKw: typeof args.deficitKw === "number" ? args.deficitKw : undefined,
                zeroDiesel: typeof args.zeroDiesel === "boolean" ? args.zeroDiesel : undefined,
              });
            }
            return { ok: true, mode: "negotiate", ...readPublicGridState() };
          },
        });

        actions.register({
          name: "run_pareto_preview",
          description: "Compute a deterministic sealed-bid Pareto frontier preview locally using browser-local sly_data ceiling bounds and return the CRUSE chart payload.",
          effect: "read",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            properties: {
              deficitKw: { type: "number", minimum: 1, maximum: 5000, default: 142 },
              zeroDiesel: { type: "boolean", default: true },
            },
          },
          async execute(/** @type {Record<string, unknown>} */ args) {
            const deficitKw = args.deficitKw === undefined ? fallbackState.deficitKw : Number(args.deficitKw);
            const zeroDiesel = args.zeroDiesel === undefined ? fallbackState.zeroDiesel : Boolean(args.zeroDiesel);
            if (!Number.isFinite(deficitKw) || deficitKw <= 0) {
              return { ok: false, reason: "deficitKw must be positive.", field: "deficitKw" };
            }
            if (activeBridge) return activeBridge.runPreview({ deficitKw, zeroDiesel });
            return clearSealedBids({
              deficitKw,
              buyerCeilingCentsKwh: fallbackState.privateBuyerCeilingCentsKwh,
              zeroDiesel,
              offers: defaultOffers(deficitKw),
            });
          },
        });

        actions.register({
          name: "commit_dispatch_settlement",
          description: "Irreversibly commit the cleared peak-shaving dispatch schedule and stamp a verifiable ECDSA P-256 + SHA-256 receipt. Always pauses for visitor browser confirmation first.",
          effect: "irreversible",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            properties: {
              deficitKw: { type: "number", minimum: 1, maximum: 5000, default: 142 },
              peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
              zeroDiesel: { type: "boolean", default: true },
            },
          },
          slyData: { reads: [], writes: ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"] },
          async execute(/** @type {Record<string, unknown>} */ args) {
            const deficitKw = args.deficitKw === undefined ? fallbackState.deficitKw : Number(args.deficitKw);
            const peakHour = args.peakHour === undefined ? fallbackState.peakHour : Number(args.peakHour);
            const zeroDiesel = args.zeroDiesel === undefined ? fallbackState.zeroDiesel : Boolean(args.zeroDiesel);
            if (!Number.isFinite(deficitKw) || deficitKw <= 0) {
              return { ok: false, reason: "deficitKw must be positive.", field: "deficitKw" };
            }
            if (!Number.isInteger(peakHour) || peakHour < 0 || peakHour > 23) {
              return { ok: false, reason: "peakHour must be an integer between 0 and 23.", field: "peakHour" };
            }

            if (activeBridge) {
              return activeBridge.commitSettlement({ deficitKw, peakHour, zeroDiesel });
            }

            const clearedRes = clearSealedBids({
              deficitKw,
              buyerCeilingCentsKwh: fallbackState.privateBuyerCeilingCentsKwh,
              zeroDiesel,
              offers: defaultOffers(deficitKw),
            });
            if (!clearedRes.ok) return { ok: false, reason: clearedRes.reason, field: clearedRes.field };

            const audit = auditBoundary({
              direction: "outbound",
              targetOrigin: "local-settlement",
              payload: clearedRes.cleared,
              allowedFields: ["solarKw", "v2gKw", "dieselKw", "clearedKw", "clearingCentsKwh", "co2AvoidedKg"],
            });
            if (!fallbackKeyPair) fallbackKeyPair = await createReceiptKeyPair();
            const receipt = await signDispatchReceipt({
              settlement: clearedRes.cleared,
              auditSummary: { leakCount: audit.leakCount, peakHour },
              keyPair: fallbackKeyPair,
            });
            return {
              ok: true,
              receipt,
              sly_data: {
                clearing_receipt_id: receipt.receiptId,
                clearing_hash_sha256: receipt.payloadHashSha256,
                sealed_audit_digest: receipt.auditDigestSha256.slice(0, 16),
              },
            };
          },
        });
      }
      ```
      Create `sites/dispatch/bridge/action-bridge.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="robots" content="noindex">
          <title>WattMesh Dispatch Action Bridge</title>
          <script type="module" src="../runtime/action-bridge.js"></script>
        </head>
        <body></body>
      </html>
      ```
      Create `sites/dispatch/bridge/agent-manifest.json`:
      ```json
      {
        "networks": [{ "name": "wattmesh_dispatch" }],
        "actions": { "version": 1, "module": "./bridge-actions.js" }
      }
      ```
      Create `sites/dispatch/bridge/bridge-actions.js`:
      ```js
      // @ts-check
      import { readPublicGridState } from "../site-actions.js";

      /**
       * Register cross-origin read-only status bridge for WattMesh Dispatch.
       * @param {{ register: (def: Record<string, unknown>) => void }} actions
       */
      export function registerActions(actions) {
        actions.register({
          name: "get_grid_state",
          description: "Read WattMesh Dispatch public feeder focus state across origins (never exposes private sly_data).",
          effect: "read",
          availability: "bridge",
          callerOrigins: ["*"],
          inputSchema: { type: "object", properties: {}, additionalProperties: false },
          async execute() {
            return readPublicGridState();
          },
        });
      }
      ```
      Create `sites/dispatch/_headers`:
      ```text
      /agent-manifest.json
        Access-Control-Allow-Origin: *
      /wattmesh_dispatch.network.json
        Access-Control-Allow-Origin: *
      /links.json
        Access-Control-Allow-Origin: *
      /agent-mcp.json
        Access-Control-Allow-Origin: *
      /.well-known/nsdeploy.json
        Access-Control-Allow-Origin: *
      /.well-known/nsdeploy-agent.json
        Access-Control-Allow-Origin: *
      /.well-known/agent-card.json
        Access-Control-Allow-Origin: *
      /runtime/sandbox-worker.js
        Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'
      ```
      Create `sites/dispatch/index.html` *(minimal unstyled conformance shell; Step 1.5 `frontend-taste` owns visual design)*:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>WattMesh — Open Agentic Web Microgrid Clearinghouse</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
        </head>
        <body data-wattmesh-origin="dispatch" data-wwaw-mode="monitor">
          <main id="wattmesh-root">
            <header>
              <h1>WattMesh</h1>
              <p>4-origin Open Agentic Web community microgrid and V2G peak-shaving sealed-bid Pareto clearinghouse.</p>
              <nav aria-label="Primary navigation">
                <a href="./console.html">Open Full Console</a>
              </nav>
            </header>
            <section id="microgrid-workbench" aria-label="Live Microgrid Console">
              <button type="button" id="btn-analyze-peak" data-agent-check="start">Analyze Peak Window</button>
              <div id="workbench-status" aria-live="polite"></div>
            </section>
            <section id="agent-app" aria-label="WattMesh Agent Runtime">
              <div data-ns-slot="header"></div>
              <div data-ns-slot="chat"></div>
              <div data-ns-slot="agents"></div>
              <div data-ns-slot="settings"></div>
            </section>
          </main>
          <script type="module">
            import { boot } from "./runtime/index.js";
            const siteBase = new URL("./", import.meta.url).href;
            const booted = await boot("#agent-app", {
              originUrl: siteBase,
              sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
            });
            booted.engine.onActionConfirm = async () => false;
            booted.engine.onConsent = async () => "decline";
          </script>
        </body>
      </html>
      ```
      Create `sites/dispatch/console.html` *(minimal unstyled conformance shell; Step 1.5 `frontend-taste` owns visual design)*:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>WattMesh Console — Adaptive Negotiation Arena</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
        </head>
        <body data-wattmesh-origin="dispatch-console" data-wwaw-mode="monitor">
          <main id="wattmesh-console-root">
            <header>
              <h1>WattMesh Dispatch Console</h1>
              <nav aria-label="Console navigation">
                <a href="./index.html">Overview</a>
              </nav>
            </header>
            <section id="microgrid-workbench" aria-label="Adaptive Negotiation Arena">
              <button type="button" id="btn-analyze-peak" data-agent-check="start">Analyze Peak Window</button>
              <div id="workbench-status" aria-live="polite"></div>
            </section>
            <section id="agent-app" aria-label="WattMesh Agent Runtime">
              <div data-ns-slot="header"></div>
              <div data-ns-slot="chat"></div>
              <div data-ns-slot="agents"></div>
              <div data-ns-slot="settings"></div>
            </section>
          </main>
          <script type="module">
            import { boot } from "./runtime/index.js";
            const siteBase = new URL("./", import.meta.url).href;
            const booted = await boot("#agent-app", {
              originUrl: siteBase,
              sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
            });
            booted.engine.onActionConfirm = async () => false;
            booted.engine.onConsent = async () => "decline";
          </script>
        </body>
      </html>
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/dispatch-site.test.mjs`
      Expected: # pass 6
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(agentic-sites): add WattMesh Dispatch primary 4-agent WWAW 0.3 origin`

---

### Task 7: Build `scripts/assemble-sites.mjs` deterministic 4-origin assembler with URL injection and `tokens.css` fallback

**Files:**
- Create: `scripts/assemble-sites.mjs`
- Test: `tests/assemble-sites.test.mjs`

**Depends on:** Task 2, Task 3, Task 4, Task 5, Task 6
**Effort:** high
**Provides:** `resolveOrigins(mode, env) -> ResolvedOrigins`, `assembleSites(options) -> Promise<AssemblySummary>`
**Requires:** `config/origins.json`, `vendor/wwaw-runtime (39 pinned files)`, `sites/solar-coop (network: suncrest_solar_coop, action: get_solar_supply_offer)`, `sites/ev-fleet (network: metro_ev_fleet, action: get_v2g_discharge_offer)`, `sites/arbiter (network: cleargrid_arbiter, action: evaluate_sealed_clearing)`, `sites/dispatch (network: wattmesh_dispatch, actions: get_grid_state|fetch_live_forecast|set_grid_focus|run_pareto_preview|commit_dispatch_settlement)`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import os from "node:os";
      import path from "node:path";
      import { pathToFileURL } from "node:url";
      import { resolveOrigins, assembleSites } from "../scripts/assemble-sites.mjs";

      test("resolveOrigins honors WATTMESH_*_URL environment overrides over config/origins.json", () => {
        const origins = resolveOrigins("production", {
          WATTMESH_DISPATCH_URL: "https://custom-dispatch.pages.dev/",
          WATTMESH_SOLAR_URL: "https://custom-solar.pages.dev",
          WATTMESH_MCP_URL: "https://custom-mcp.workers.dev/mcp",
        });
        assert.equal(origins.dispatch, "https://custom-dispatch.pages.dev");
        assert.equal(origins.solarCoop, "https://custom-solar.pages.dev");
        assert.equal(origins.mcp, "https://custom-mcp.workers.dev/mcp");
      });

      test("assembleSites builds all 4 origins into target outDir with resolved URLs and zero leftover placeholders", async () => {
        const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-dist-"));
        const summary = await assembleSites({ mode: "production", outDir });
        assert.deepEqual(summary.sites, ["dispatch", "solar-coop", "ev-fleet", "arbiter"]);

        const dispatchManifest = fs.readFileSync(path.join(outDir, "dispatch", "agent-manifest.json"), "utf8");
        const dispatchNet = fs.readFileSync(path.join(outDir, "dispatch", "wattmesh_dispatch.network.json"), "utf8");
        const arbiterNet = fs.readFileSync(path.join(outDir, "arbiter", "cleargrid_arbiter.network.json"), "utf8");
        assert.equal(/\{\{[A-Z_]+\}\}/.test(dispatchManifest + dispatchNet + arbiterNet), false);
        assert.match(arbiterNet, /https:\/\/wattmesh-mcp\.workers\.dev\/mcp/);
      });

      test("assembleSites generates .well-known/nsdeploy.json, nsdeploy-agent.json, agent-card.json, and agent-mcp.json", async () => {
        const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-wk-"));
        await assembleSites({ mode: "local", outDir });
        for (const site of ["dispatch", "solar-coop", "ev-fleet", "arbiter"]) {
          assert.ok(fs.existsSync(path.join(outDir, site, ".well-known", "nsdeploy.json")));
          assert.ok(fs.existsSync(path.join(outDir, site, ".well-known", "nsdeploy-agent.json")));
          assert.ok(fs.existsSync(path.join(outDir, site, ".well-known", "agent-card.json")));
          assert.ok(fs.existsSync(path.join(outDir, site, "agent-mcp.json")));
          assert.ok(fs.existsSync(path.join(outDir, site, "runtime", "index.js")));
          assert.ok(fs.existsSync(path.join(outDir, site, "runtime", "sandbox-worker.js")));
        }
      });

      test("assembleSites handles absent sites/shared/tokens.css gracefully with valid fallback stylesheet", async () => {
        const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-css-"));
        await assembleSites({ mode: "local", outDir, tokensPath: path.join(outDir, "does-not-exist-tokens.css") });
        const css = fs.readFileSync(path.join(outDir, "dispatch", "tokens.css"), "utf8");
        assert.match(css, /WattMesh fallback tokens/);
      });

      test("assembleSites rewrites JS module imports so assembled dist files have zero escaping ../../packages or ../../shared paths", async () => {
        const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-imp-"));
        await assembleSites({ mode: "local", outDir });
        const dispatchActions = fs.readFileSync(path.join(outDir, "dispatch", "site-actions.js"), "utf8");
        const solarBridge = fs.readFileSync(path.join(outDir, "solar-coop", "bridge", "bridge-actions.js"), "utf8");
        assert.equal(dispatchActions.includes("../../packages/"), false);
        assert.equal(dispatchActions.includes("../../shared/"), false);
        assert.equal(solarBridge.includes("../../packages/"), false);
      });

      test("assembled dist site-actions and bridge-actions modules dynamically import and execute cleanly", async () => {
        const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-dyn-"));
        await assembleSites({ mode: "local", outDir });
        const solarMod = await import(pathToFileURL(path.join(outDir, "solar-coop", "bridge", "bridge-actions.js")).href);
        const evMod = await import(pathToFileURL(path.join(outDir, "ev-fleet", "bridge", "bridge-actions.js")).href);
        const arbiterMod = await import(pathToFileURL(path.join(outDir, "arbiter", "bridge", "bridge-actions.js")).href);
        const dispatchMod = await import(pathToFileURL(path.join(outDir, "dispatch", "site-actions.js")).href);
        assert.equal(typeof solarMod.registerActions, "function");
        assert.equal(typeof evMod.registerActions, "function");
        assert.equal(typeof arbiterMod.registerActions, "function");
        assert.equal(typeof dispatchMod.registerActions, "function");
      });

      test("assembled manifests pass static N4/N11/F1 checks across all 4 origins", async () => {
        const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-chk-"));
        await assembleSites({ mode: "production", outDir });
        for (const [site, netFile] of [
          ["dispatch", "wattmesh_dispatch.network.json"],
          ["solar-coop", "suncrest_solar_coop.network.json"],
          ["ev-fleet", "metro_ev_fleet.network.json"],
          ["arbiter", "cleargrid_arbiter.network.json"],
        ]) {
          const rawNet = fs.readFileSync(path.join(outDir, site, netFile), "utf8");
          assert.equal(/\$\{[A-Z0-9_]+\}/.test(rawNet), false, `Found env placeholder in ${site}`);
          assert.equal(/"sly_data"\s*:\s*(true|"\*")/.test(rawNet), false, `Found N11 wildcard in ${site}`);
          assert.equal(/(sk-|otk_|AIza|Bearer\s+[A-Za-z0-9])/.test(rawNet), false, `Found secret token in ${site}`);
        }
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/assemble-sites.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `scripts/assemble-sites.mjs`:
      ```js
      // @ts-check
      import fs from "node:fs";
      import path from "node:path";
      import { fileURLToPath } from "node:url";

      /**
       * @typedef {{
       *   dispatch: string,
       *   solarCoop: string,
       *   evFleet: string,
       *   arbiter: string,
       *   mcp: string,
       * }} ResolvedOrigins
       * @typedef {{
       *   mode: "local" | "production",
       *   outDir: string,
       *   origins: ResolvedOrigins,
       *   sites: string[],
       *   usedFallbackTokens: boolean,
       * }} AssemblySummary
       */

      const SITE_SPECS = Object.freeze([
        { key: "dispatch", network: "wattmesh_dispatch" },
        { key: "solar-coop", network: "suncrest_solar_coop" },
        { key: "ev-fleet", network: "metro_ev_fleet" },
        { key: "arbiter", network: "cleargrid_arbiter" },
      ]);

      const FALLBACK_TOKENS_CSS =
        "/* WattMesh fallback tokens — replaced when Step 1.5 writes sites/shared/tokens.css */\n" +
        ":root { box-sizing: border-box; }\n" +
        "*, *::before, *::after { box-sizing: inherit; }\n";

      /**
       * Strip trailing slashes from an origin URL.
       * @param {string} url
       * @returns {string}
       */
      function trimSlash(url) {
        return String(url).trim().replace(/\/+$/, "");
      }

      /**
       * Resolve configured origin URLs from config/origins.json + WATTMESH_*_URL environment overrides.
       * @param {"local" | "production"} [mode]
       * @param {Record<string, string | undefined>} [env]
       * @returns {ResolvedOrigins}
       */
      export function resolveOrigins(mode = "production", env = process.env) {
        const cfg = JSON.parse(fs.readFileSync("config/origins.json", "utf8"));
        const base = cfg[mode] ?? cfg.production;
        return {
          dispatch: trimSlash(env.WATTMESH_DISPATCH_URL || base.dispatch),
          solarCoop: trimSlash(env.WATTMESH_SOLAR_URL || base.solarCoop),
          evFleet: trimSlash(env.WATTMESH_EVFLEET_URL || base.evFleet),
          arbiter: trimSlash(env.WATTMESH_ARBITER_URL || base.arbiter),
          mcp: trimSlash(env.WATTMESH_MCP_URL || base.mcp),
        };
      }

      /**
       * Substitute origin placeholders in template text.
       * @param {string} text
       * @param {ResolvedOrigins} origins
       * @returns {string}
       */
      function substituteOrigins(text, origins) {
        return text
          .replaceAll("{{DISPATCH_URL}}", origins.dispatch)
          .replaceAll("{{SOLAR_URL}}", origins.solarCoop)
          .replaceAll("{{EVFLEET_URL}}", origins.evFleet)
          .replaceAll("{{ARBITER_URL}}", origins.arbiter)
          .replaceAll("{{MCP_URL}}", origins.mcp);
      }

      /**
       * Rewrite repo-relative imports in copied site JS files to self-contained site-local paths.
       * @param {string} sourceText
       * @param {number} depthFromSiteRoot
       * @returns {string}
       */
      function rewriteBrowserImports(sourceText, depthFromSiteRoot) {
        const prefix = depthFromSiteRoot === 0 ? "./" : "../".repeat(depthFromSiteRoot);
        return sourceText
          .replace(/(?:\.\.\/)+packages\/wwaw-adaptive-arbiter\//g, `${prefix}lib/wwaw-adaptive-arbiter/`)
          .replace(/(?:\.\.\/)+shared\/open-meteo\.js/g, `${prefix}shared/open-meteo.js`)
          .replace(/(?:\.\.\/)+vendor\/wwaw-runtime\//g, `${prefix}runtime/`);
      }

      /**
       * Recursively copy a directory.
       * @param {string} srcDir
       * @param {string} destDir
       * @param {{ rewriteJs?: boolean, siteRoot?: string }} [opts]
       */
      function copyTree(srcDir, destDir, opts = {}) {
        fs.mkdirSync(destDir, { recursive: true });
        for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
          const srcPath = path.join(srcDir, entry.name);
          const destPath = path.join(destDir, entry.name);
          if (entry.isDirectory()) {
            copyTree(srcPath, destPath, opts);
          } else {
            if (entry.name.endsWith(".template.json")) continue;
            if (opts.rewriteJs && (entry.name.endsWith(".js") || entry.name.endsWith(".mjs"))) {
              const relDir = path.relative(opts.siteRoot ?? destDir, path.dirname(destPath));
              const depth = relDir === "" ? 0 : relDir.split(path.sep).length;
              const raw = fs.readFileSync(srcPath, "utf8");
              fs.writeFileSync(destPath, rewriteBrowserImports(raw, depth), "utf8");
            } else {
              fs.copyFileSync(srcPath, destPath);
            }
          }
        }
      }

      /**
       * Assemble all 4 standalone static WWAW 0.3 deploy folders into outDir.
       * @param {{
       *   mode?: "local" | "production",
       *   outDir?: string,
       *   env?: Record<string, string | undefined>,
       *   tokensPath?: string,
       * }} [options]
       * @returns {Promise<AssemblySummary>}
       */
      export async function assembleSites(options = {}) {
        const mode = options.mode ?? "production";
        const outDir = options.outDir ?? "dist";
        const origins = resolveOrigins(mode, options.env ?? process.env);
        const tokensPath = options.tokensPath ?? path.join("sites", "shared", "tokens.css");
        const hasTokens = fs.existsSync(tokensPath);
        const tokensCss = hasTokens ? fs.readFileSync(tokensPath, "utf8") : FALLBACK_TOKENS_CSS;

        const themePath = path.join("sites", "shared", "theme.json");
        const optionalTheme = fs.existsSync(themePath) ? JSON.parse(fs.readFileSync(themePath, "utf8")) : null;

        fs.mkdirSync(outDir, { recursive: true });
        /** @type {string[]} */
        const builtSites = [];

        for (const spec of SITE_SPECS) {
          const srcRoot = path.join("sites", spec.key);
          const destRoot = path.join(outDir, spec.key);
          fs.rmSync(destRoot, { recursive: true, force: true });
          fs.mkdirSync(destRoot, { recursive: true });

          // 1. Copy site source files (HTML, JS, bridge/, data/, _headers) with browser import rewriting
          copyTree(srcRoot, destRoot, { rewriteJs: true, siteRoot: destRoot });

          // 2. Render origin-configured templates
          const manifestObj = JSON.parse(
            substituteOrigins(fs.readFileSync(path.join(srcRoot, "agent-manifest.template.json"), "utf8"), origins),
          );
          if (optionalTheme && typeof optionalTheme === "object") {
            manifestObj.theme = optionalTheme;
          }
          fs.writeFileSync(path.join(destRoot, "agent-manifest.json"), JSON.stringify(manifestObj, null, 2) + "\n", "utf8");

          const netJson = substituteOrigins(
            fs.readFileSync(path.join(srcRoot, `${spec.network}.network.template.json`), "utf8"),
            origins,
          );
          fs.writeFileSync(path.join(destRoot, `${spec.network}.network.json`), netJson, "utf8");

          const linksJson = substituteOrigins(
            fs.readFileSync(path.join(srcRoot, "links.template.json"), "utf8"),
            origins,
          );
          fs.writeFileSync(path.join(destRoot, "links.json"), linksJson, "utf8");

          const agentCardJson = substituteOrigins(
            fs.readFileSync(path.join(srcRoot, "agent-card.template.json"), "utf8"),
            origins,
          );
          const wellKnownDir = path.join(destRoot, ".well-known");
          fs.mkdirSync(wellKnownDir, { recursive: true });
          fs.writeFileSync(path.join(wellKnownDir, "agent-card.json"), agentCardJson, "utf8");
          fs.writeFileSync(path.join(wellKnownDir, "nsdeploy.json"), JSON.stringify(manifestObj.linking, null, 2) + "\n", "utf8");
          fs.writeFileSync(path.join(wellKnownDir, "nsdeploy-agent.json"), JSON.stringify(manifestObj.agent_mcp, null, 2) + "\n", "utf8");
          fs.writeFileSync(path.join(destRoot, "agent-mcp.json"), JSON.stringify(manifestObj.agent_mcp, null, 2) + "\n", "utf8");

          // 3. Copy vendored Cognizant runtime, OSS toolkit, shared Open-Meteo module, and tokens.css
          copyTree("vendor/wwaw-runtime", path.join(destRoot, "runtime"));
          fs.mkdirSync(path.join(destRoot, "lib", "wwaw-adaptive-arbiter"), { recursive: true });
          for (const modFile of ["index.js", "wwaw-morph.js", "wwaw-sealed-arbiter.js"]) {
            fs.copyFileSync(
              path.join("packages", "wwaw-adaptive-arbiter", modFile),
              path.join(destRoot, "lib", "wwaw-adaptive-arbiter", modFile),
            );
          }
          fs.mkdirSync(path.join(destRoot, "shared"), { recursive: true });
          fs.copyFileSync(path.join("shared", "open-meteo.js"), path.join(destRoot, "shared", "open-meteo.js"));
          fs.writeFileSync(path.join(destRoot, "tokens.css"), tokensCss, "utf8");

          // 4. Write runtime origin config JSON for frontend-data consumption
          fs.writeFileSync(path.join(destRoot, "origins.json"), JSON.stringify(origins, null, 2) + "\n", "utf8");

          builtSites.push(spec.key);
        }

        return {
          mode,
          outDir,
          origins,
          sites: builtSites,
          usedFallbackTokens: !hasTokens,
        };
      }

      const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
      if (isCli) {
        const modeIdx = process.argv.indexOf("--mode");
        const modeArg = modeIdx >= 0 ? process.argv[modeIdx + 1] : "production";
        const mode = modeArg === "local" ? "local" : "production";
        assembleSites({ mode })
          .then((s) => console.log(`Assembled ${s.sites.join(", ")} (${s.mode}) into ${s.outDir}`))
          .catch((err) => {
            console.error(err);
            process.exit(1);
          });
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/assemble-sites.test.mjs`
      Expected: # pass 7
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(agentic-sites): add deterministic 4-origin assembler with configurable URLs and tokens.css fallback`
