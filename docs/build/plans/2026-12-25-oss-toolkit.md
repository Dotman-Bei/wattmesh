# OSS Toolkit (`wwaw-adaptive-arbiter`) Implementation Plan

**Goal:** Initialize the WattMesh Node v22 ESM workspace and build the reusable Apache-2.0 zero-dependency browser ES module library `packages/wwaw-adaptive-arbiter` (`wwaw-morph.js`, `wwaw-sealed-arbiter.js`, strict `.d.ts` declarations, and `R8-minimal v1` README).
**Architecture:** Pure standard ES modules with zero runtime dependencies, strictly type-checked via local `typescript` (`tsc --noEmit` with `checkJs: true`, `strict: true`) and tested via Node v22 `node:test`. `wwaw-morph.js` implements Spec §7 adaptive UI mode inference and Trusted-Types-safe CRUSE normalization; `wwaw-sealed-arbiter.js` implements deterministic multi-objective Pareto clearing, `sly_data` boundary leak auditing, and Web Crypto SHA-256 + ECDSA P-256 verifiable settlement receipts.
**Tech Stack:** Node.js `v22.23.4`, native browser ES Modules (zero runtime deps), `typescript ^5.7.3` (local devDependency), `wrangler ^4.0.0` (local devDependency), Web Crypto API (`crypto.subtle`).
**Source spec:** docs/build/specs/2026-12-25-wattmesh-design.md

---

### Task 1: Initialize root ESM workspace, TypeScript checkJs config, and package metadata

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `packages/wwaw-adaptive-arbiter/package.json`
- Create: `packages/wwaw-adaptive-arbiter/LICENSE`
- Test: `tests/workspace-config.test.mjs`

**Effort:** low
**Model tier:** fast
**Provides:** `root package.json (type=module, devDeps: typescript, @types/node, wrangler)`, `tsconfig.json (strict checkJs)`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";

      test("root package.json declares ESM, Node >=22, and local typescript + @types/node + wrangler devDependencies", () => {
        const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
        assert.equal(pkg.type, "module");
        assert.equal(pkg.engines?.node, ">=22.0.0");
        assert.ok(pkg.devDependencies?.typescript, "typescript must be a local devDependency");
        assert.ok(pkg.devDependencies?.["@types/node"], "@types/node must be a local devDependency for checkJs");
        assert.ok(pkg.devDependencies?.wrangler, "wrangler must be a local devDependency");
      });

      test("tsconfig.json enables strict mode, checkJs, allowJs, and excludes vendor/dist", () => {
        const cfg = JSON.parse(fs.readFileSync("tsconfig.json", "utf8"));
        assert.equal(cfg.compilerOptions?.strict, true);
        assert.equal(cfg.compilerOptions?.checkJs, true);
        assert.equal(cfg.compilerOptions?.allowJs, true);
        assert.equal(cfg.compilerOptions?.noEmit, true);
        assert.ok(Array.isArray(cfg.exclude) && cfg.exclude.includes("vendor"));
      });

      test("packages/wwaw-adaptive-arbiter declares zero runtime deps and Apache-2.0 LICENSE", () => {
        const pkg = JSON.parse(fs.readFileSync("packages/wwaw-adaptive-arbiter/package.json", "utf8"));
        assert.equal(pkg.name, "wwaw-adaptive-arbiter");
        assert.equal(pkg.license, "Apache-2.0");
        assert.equal(pkg.type, "module");
        assert.deepEqual(pkg.dependencies ?? {}, {});
        const lic = fs.readFileSync("packages/wwaw-adaptive-arbiter/LICENSE", "utf8");
        assert.match(lic, /Apache License/);
        assert.match(lic, /Version 2\.0/);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/workspace-config.test.mjs`
      Expected: # fail 3
- [ ] **Step 3: Minimal implementation**
      Create `package.json`:
      ```json
      {
        "name": "wattmesh",
        "version": "1.0.0",
        "private": true,
        "type": "module",
        "license": "Apache-2.0",
        "description": "4-origin Open Agentic Web community microgrid and V2G peak-shaving sealed-bid Pareto clearinghouse",
        "engines": {
          "node": ">=22.0.0"
        },
        "scripts": {
          "typecheck": "tsc --noEmit",
          "test": "node --test --test-reporter=tap tests/*.test.mjs",
          "fetch:runtime": "node scripts/fetch-cognizant-runtime.mjs",
          "assemble:local": "node scripts/assemble-sites.mjs --mode local",
          "assemble:prod": "node scripts/assemble-sites.mjs --mode production",
          "serve:mesh": "node scripts/serve-mesh.mjs",
          "conformance:local": "node --test --test-reporter=tap tests/mesh-conformance-e2e.test.mjs"
        },
        "devDependencies": {
          "@types/node": "^22.10.0",
          "typescript": "^5.7.3",
          "wrangler": "^4.0.0"
        }
      }
      ```
      Create `tsconfig.json`:
      ```json
      {
        "compilerOptions": {
          "target": "ES2023",
          "module": "NodeNext",
          "moduleResolution": "NodeNext",
          "lib": ["ES2023", "DOM", "DOM.Iterable"],
          "allowJs": true,
          "checkJs": true,
          "strict": true,
          "noEmit": true,
          "skipLibCheck": true,
          "resolveJsonModule": true
        },
        "include": [
          "packages/wwaw-adaptive-arbiter/**/*.js",
          "packages/wwaw-adaptive-arbiter/**/*.d.ts",
          "workers/mcp/src/**/*.js",
          "shared/**/*.js",
          "sites/**/*.js",
          "scripts/**/*.mjs"
        ],
        "exclude": [
          "node_modules",
          "dist",
          ".cache",
          "vendor"
        ]
      }
      ```
      Create `packages/wwaw-adaptive-arbiter/package.json`:
      ```json
      {
        "name": "wwaw-adaptive-arbiter",
        "version": "0.1.0",
        "type": "module",
        "license": "Apache-2.0",
        "description": "Zero-dependency browser ES modules for WWAW Spec §7 adaptive UI morphing, sealed-bid Pareto clearing, sly_data boundary auditing, and Web Crypto ECDSA P-256 receipts.",
        "main": "./index.js",
        "types": "./index.d.ts",
        "exports": {
          ".": {
            "types": "./index.d.ts",
            "import": "./index.js"
          },
          "./morph": "./wwaw-morph.js",
          "./arbiter": "./wwaw-sealed-arbiter.js"
        },
        "files": [
          "index.js",
          "index.d.ts",
          "wwaw-morph.js",
          "wwaw-sealed-arbiter.js",
          "LICENSE",
          "README.md"
        ],
        "keywords": [
          "wwaw",
          "open-agentic-web",
          "cruse",
          "pareto",
          "sly-data",
          "web-crypto"
        ],
        "dependencies": {}
      }
      ```
      Create `packages/wwaw-adaptive-arbiter/LICENSE`:
      ```text
                                       Apache License
                                 Version 2.0, January 2004
                              http://www.apache.org/licenses/

      TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

      Copyright 2026 WattMesh Contributors

      Licensed under the Apache License, Version 2.0 (the "License");
      you may not use this file except in compliance with the License.
      You may obtain a copy of the License at

          http://www.apache.org/licenses/LICENSE-2.0

      Unless required by applicable law or agreed to in writing, software
      distributed under the License is distributed on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
      See the License for the specific language governing permissions and
      limitations under the License.
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npm install; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/workspace-config.test.mjs`
      Expected: # pass 3
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `chore(oss-toolkit): initialize root ESM workspace and wwaw-adaptive-arbiter metadata`

---

### Task 2: Implement `wwaw-morph.js` Spec §7 adaptive UI mode and CRUSE controller

**Files:**
- Create: `packages/wwaw-adaptive-arbiter/wwaw-morph.js`
- Test: `tests/wwaw-morph.test.mjs`

**Depends on:** Task 1
**Effort:** medium
**Provides:** `MORPH_MODES`, `inferMorphMode(signals) -> MorphDecision`, `normalizeCrusePayload(payload) -> NormalizedCrusePayload`, `createMorphController(options) -> MorphController`
**Requires:** `root package.json (type=module, devDeps: typescript, @types/node, wrangler)`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import {
        MORPH_MODES,
        inferMorphMode,
        normalizeCrusePayload,
        createMorphController,
      } from "../packages/wwaw-adaptive-arbiter/wwaw-morph.js";

      test("inferMorphMode defaults to monitor when no implied negotiation signals exist", () => {
        const d = inferMorphMode({
          selectedPeakHour: null,
          deficitKw: 0,
          zeroDiesel: false,
          hasSettledReceipt: false,
          activeCruseCount: 0,
        });
        assert.equal(d.mode, MORPH_MODES.MONITOR);
        assert.deepEqual(d.suggestedPanels, ["telemetry"]);
      });

      test("inferMorphMode morphs to negotiate on peak hour, deficit, Zero Diesel, or CRUSE payload", () => {
        const byPeak = inferMorphMode({ selectedPeakHour: 17, deficitKw: 0, zeroDiesel: false, hasSettledReceipt: false, activeCruseCount: 0 });
        assert.equal(byPeak.mode, MORPH_MODES.NEGOTIATE);
        assert.ok(byPeak.suggestedPanels.includes("pareto"));

        const byZeroDiesel = inferMorphMode({ selectedPeakHour: null, deficitKw: 0, zeroDiesel: true, hasSettledReceipt: false, activeCruseCount: 0 });
        assert.equal(byZeroDiesel.mode, MORPH_MODES.NEGOTIATE);
      });

      test("inferMorphMode prioritizes settled mode once a verifiable receipt exists", () => {
        const d = inferMorphMode({ selectedPeakHour: 17, deficitKw: 140, zeroDiesel: true, hasSettledReceipt: true, activeCruseCount: 1 });
        assert.equal(d.mode, MORPH_MODES.SETTLED);
        assert.ok(d.suggestedPanels.includes("receipt"));
      });

      test("normalizeCrusePayload filters unsupported kinds and clamps charts to 8 series and 120 labels", () => {
        const manyLabels = Array.from({ length: 150 }, (_, i) => `H${i}`);
        const manySeries = Array.from({ length: 12 }, (_, i) => ({ name: `S${i}`, values: manyLabels.map((_, j) => j) }));
        const normalized = normalizeCrusePayload({
          version: 1,
          components: [
            { id: "c1", kind: "chart", title: "Pareto", chartType: "bar", labels: manyLabels, series: manySeries, summary: "Frontier" },
            { id: "bad", kind: "script_inject", title: "Ignore me" },
            { id: "h1", kind: "html", html: "<p>Safe</p><script>alert(1)</script><img src=x onerror=alert(1)>" },
          ],
        });
        assert.equal(normalized.version, 1);
        assert.equal(normalized.components.length, 2);
        const chart = normalized.components[0];
        assert.equal(chart.kind, "chart");
        assert.equal(chart.labels.length, 120);
        assert.equal(chart.series.length, 8);
        assert.equal(chart.series[0].values.length, 120);
        const htmlComp = normalized.components[1];
        assert.equal(htmlComp.kind, "html");
        assert.equal(htmlComp.html.includes("<script"), false);
        assert.equal(htmlComp.html.includes("onerror"), false);
      });

      test("createMorphController tracks transitions, notifies listeners, and supports reset", () => {
        /** @type {Array<{ prevMode: string, nextMode: string }>} */
        const transitions = [];
        const ctrl = createMorphController({
          onMorph(t) {
            transitions.push({ prevMode: t.prevMode, nextMode: t.nextMode });
          },
        });
        assert.equal(ctrl.getSnapshot().mode, MORPH_MODES.MONITOR);
        ctrl.recordSignal({ selectedPeakHour: 17, zeroDiesel: true, deficitKw: 142 });
        assert.equal(ctrl.getSnapshot().mode, MORPH_MODES.NEGOTIATE);
        ctrl.ingestCruse({ version: 1, components: [{ id: "info-1", kind: "info", title: "Split", fields: { Solar: "82 kW" } }] });
        assert.equal(ctrl.getSnapshot().cruseComponents.length, 1);
        ctrl.recordSignal({ hasSettledReceipt: true });
        assert.equal(ctrl.getSnapshot().mode, MORPH_MODES.SETTLED);
        ctrl.reset();
        assert.equal(ctrl.getSnapshot().mode, MORPH_MODES.MONITOR);
        assert.equal(ctrl.getSnapshot().cruseComponents.length, 0);
        assert.deepEqual(transitions, [
          { prevMode: "monitor", nextMode: "negotiate" },
          { prevMode: "negotiate", nextMode: "settled" },
          { prevMode: "settled", nextMode: "monitor" },
        ]);
      });

      test("bindRoot updates only data attributes (Trusted-Types safe, no innerHTML writes)", () => {
        /** @type {Record<string, string>} */
        const attrs = {};
        const fakeEl = {
          /** @param {string} k @param {string} v */
          setAttribute(k, v) {
            attrs[k] = v;
          },
        };
        const ctrl = createMorphController();
        const unbind = ctrl.bindRoot(/** @type {unknown} */ (fakeEl));
        assert.equal(attrs["data-wwaw-mode"], "monitor");
        assert.equal(attrs["aria-live"], "polite");
        ctrl.recordSignal({ zeroDiesel: true });
        assert.equal(attrs["data-wwaw-mode"], "negotiate");
        assert.ok(attrs["data-wwaw-panels"].includes("audit"));
        unbind();
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/wwaw-morph.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `packages/wwaw-adaptive-arbiter/wwaw-morph.js`:
      ```js
      // @ts-check
      /**
       * wwaw-morph.js — Zero-dependency WWAW Spec §7 adaptive UI mode & CRUSE controller.
       * Translates implied user context and render_cruse payloads into deterministic,
       * Trusted-Types-safe DOM attribute morphs without mutating innerHTML.
       */

      /** @readonly */
      export const MORPH_MODES = Object.freeze({
        MONITOR: /** @type {const} */ ("monitor"),
        NEGOTIATE: /** @type {const} */ ("negotiate"),
        SETTLED: /** @type {const} */ ("settled"),
      });

      const ALLOWED_CRUSE_KINDS = new Set([
        "form",
        "choice",
        "table",
        "chart",
        "info",
        "report",
        "html",
        "confirm",
        "action",
      ]);

      const MAX_CHART_SERIES = 8;
      const MAX_CHART_LABELS = 120;

      /**
       * @typedef {"monitor" | "negotiate" | "settled"} MorphMode
       * @typedef {{
       *   selectedPeakHour: number | null,
       *   deficitKw: number,
       *   zeroDiesel: boolean,
       *   hasSettledReceipt: boolean,
       *   activeCruseCount: number,
       * }} MorphSignals
       * @typedef {{
       *   mode: MorphMode,
       *   reason: string,
       *   suggestedPanels: string[],
       * }} MorphDecision
       * @typedef {{
       *   id: string,
       *   kind: string,
       *   [key: string]: unknown,
       * }} NormalizedCruseComponent
       * @typedef {{
       *   version: 1,
       *   components: NormalizedCruseComponent[],
       * }} NormalizedCrusePayload
       * @typedef {{
       *   prevMode: MorphMode,
       *   nextMode: MorphMode,
       *   reason: string,
       *   suggestedPanels: string[],
       *   timestamp: string,
       * }} MorphTransition
       * @typedef {{
       *   mode: MorphMode,
       *   reason: string,
       *   suggestedPanels: string[],
       *   signals: MorphSignals,
       *   cruseComponents: NormalizedCruseComponent[],
       *   transitionCount: number,
       *   lastTransition: MorphTransition | null,
       * }} MorphSnapshot
       */

      /**
       * Strip disallowed tags and inline event handlers from CRUSE html components.
       * @param {string} rawHtml
       * @returns {string}
       */
      function sanitizeCruseHtml(rawHtml) {
        return String(rawHtml)
          .replace(/<\s*(script|style|iframe|object|embed|svg|form|img)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
          .replace(/<\s*(script|style|iframe|object|embed|svg|form|img)\b[^>]*\/?>/gi, "")
          .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
          .replace(/javascript:/gi, "");
      }

      /**
       * Infer the target adaptive UI mode from implied user behavior and runtime state.
       * @param {Partial<MorphSignals>} [signals]
       * @returns {MorphDecision}
       */
      export function inferMorphMode(signals = {}) {
        const selectedPeakHour = typeof signals.selectedPeakHour === "number" ? signals.selectedPeakHour : null;
        const deficitKw = typeof signals.deficitKw === "number" && Number.isFinite(signals.deficitKw) ? Math.max(0, signals.deficitKw) : 0;
        const zeroDiesel = Boolean(signals.zeroDiesel);
        const hasSettledReceipt = Boolean(signals.hasSettledReceipt);
        const activeCruseCount = typeof signals.activeCruseCount === "number" && Number.isFinite(signals.activeCruseCount) ? Math.max(0, signals.activeCruseCount) : 0;

        if (hasSettledReceipt) {
          return {
            mode: MORPH_MODES.SETTLED,
            reason: "Verifiable dispatch settlement receipt confirmed.",
            suggestedPanels: ["telemetry", "pareto", "audit", "receipt"],
          };
        }

        const triggers = [];
        if (selectedPeakHour !== null) triggers.push(`peak hour ${String(selectedPeakHour).padStart(2, "0")}:00 selected`);
        if (deficitKw > 0) triggers.push(`${Math.round(deficitKw)} kW feeder deficit active`);
        if (zeroDiesel) triggers.push("Zero Diesel priority enabled");
        if (activeCruseCount > 0) triggers.push(`${activeCruseCount} CRUSE card(s) emitted`);

        if (triggers.length > 0) {
          return {
            mode: MORPH_MODES.NEGOTIATE,
            reason: `Morphed to negotiation arena: ${triggers.join("; ")}.`,
            suggestedPanels: ["telemetry", "peers", "pareto", "audit"],
          };
        }

        return {
          mode: MORPH_MODES.MONITOR,
          reason: "Monitoring live feeder irradiance and hourly load.",
          suggestedPanels: ["telemetry"],
        };
      }

      /**
       * Validate and clamp a WWAW CRUSE v1 payload for safe client rendering.
       * @param {unknown} payload
       * @returns {NormalizedCrusePayload}
       */
      export function normalizeCrusePayload(payload) {
        if (!payload || typeof payload !== "object") {
          return { version: 1, components: [] };
        }
        const raw = /** @type {{ components?: unknown }} */ (payload);
        const list = Array.isArray(raw.components) ? raw.components : [];
        /** @type {NormalizedCruseComponent[]} */
        const components = [];

        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (!item || typeof item !== "object") continue;
          const comp = /** @type {Record<string, unknown>} */ (item);
          const kind = typeof comp.kind === "string" ? comp.kind : "";
          if (!ALLOWED_CRUSE_KINDS.has(kind)) continue;

          const id = typeof comp.id === "string" && comp.id.trim() ? comp.id.trim() : `cruse-${i}`;
          if (kind === "chart") {
            const labels = Array.isArray(comp.labels)
              ? comp.labels.slice(0, MAX_CHART_LABELS).map((l) => String(l))
              : [];
            const rawSeries = Array.isArray(comp.series) ? comp.series.slice(0, MAX_CHART_SERIES) : [];
            const series = rawSeries
              .filter((s) => s && typeof s === "object")
              .map((s, sIdx) => {
                const entry = /** @type {Record<string, unknown>} */ (s);
                const vals = Array.isArray(entry.values)
                  ? entry.values.slice(0, MAX_CHART_LABELS).map((v) => (typeof v === "number" && Number.isFinite(v) ? v : 0))
                  : [];
                return {
                  name: typeof entry.name === "string" ? entry.name : `Series ${sIdx + 1}`,
                  values: vals,
                };
              });
            components.push({
              ...comp,
              id,
              kind: "chart",
              chartType: comp.chartType === "line" ? "line" : "bar",
              labels,
              series,
            });
            continue;
          }

          if (kind === "html") {
            components.push({
              ...comp,
              id,
              kind: "html",
              html: sanitizeCruseHtml(typeof comp.html === "string" ? comp.html : ""),
            });
            continue;
          }

          components.push({ ...comp, id, kind });
        }

        return { version: 1, components };
      }

      /**
       * Create a stateful Spec §7 adaptive UI morph controller.
       * @param {{
       *   initialSignals?: Partial<MorphSignals>,
       *   onMorph?: (transition: MorphTransition) => void,
       * }} [options]
       */
      export function createMorphController(options = {}) {
        /** @returns {MorphSignals} */
        const makeDefaultSignals = () => ({
          selectedPeakHour: typeof options.initialSignals?.selectedPeakHour === "number" ? options.initialSignals.selectedPeakHour : null,
          deficitKw: typeof options.initialSignals?.deficitKw === "number" ? Math.max(0, options.initialSignals.deficitKw) : 0,
          zeroDiesel: Boolean(options.initialSignals?.zeroDiesel),
          hasSettledReceipt: Boolean(options.initialSignals?.hasSettledReceipt),
          activeCruseCount: typeof options.initialSignals?.activeCruseCount === "number" ? Math.max(0, options.initialSignals.activeCruseCount) : 0,
        });

        let signals = makeDefaultSignals();
        let decision = inferMorphMode(signals);
        /** @type {NormalizedCruseComponent[]} */
        let cruseComponents = [];
        let transitionCount = 0;
        /** @type {MorphTransition | null} */
        let lastTransition = null;
        /** @type {Set<(snapshot: MorphSnapshot) => void>} */
        const listeners = new Set();

        /** @returns {MorphSnapshot} */
        const getSnapshot = () => ({
          mode: decision.mode,
          reason: decision.reason,
          suggestedPanels: [...decision.suggestedPanels],
          signals: { ...signals },
          cruseComponents: cruseComponents.map((c) => ({ ...c })),
          transitionCount,
          lastTransition: lastTransition ? { ...lastTransition, suggestedPanels: [...lastTransition.suggestedPanels] } : null,
        });

        const notify = () => {
          const snap = getSnapshot();
          for (const listener of listeners) {
            listener(snap);
          }
        };

        const recompute = () => {
          const prevMode = decision.mode;
          const nextDecision = inferMorphMode(signals);
          decision = nextDecision;
          if (prevMode !== nextDecision.mode) {
            transitionCount += 1;
            lastTransition = {
              prevMode,
              nextMode: nextDecision.mode,
              reason: nextDecision.reason,
              suggestedPanels: [...nextDecision.suggestedPanels],
              timestamp: new Date().toISOString(),
            };
            options.onMorph?.(lastTransition);
          }
          notify();
          return getSnapshot();
        };

        return {
          getSnapshot,
          /**
           * @param {Partial<MorphSignals>} partial
           * @returns {MorphSnapshot}
           */
          recordSignal(partial) {
            signals = { ...signals, ...partial };
            return recompute();
          },
          /**
           * @param {unknown} payload
           * @returns {MorphSnapshot}
           */
          ingestCruse(payload) {
            const normalized = normalizeCrusePayload(payload);
            cruseComponents = normalized.components;
            signals = { ...signals, activeCruseCount: cruseComponents.length };
            return recompute();
          },
          /**
           * @param {(snapshot: MorphSnapshot) => void} listener
           * @returns {() => void}
           */
          subscribe(listener) {
            listeners.add(listener);
            return () => {
              listeners.delete(listener);
            };
          },
          /**
           * Safely reflect morph mode and active panels onto a DOM element via data-* attributes.
           * @param {unknown} element
           * @returns {() => void}
           */
          bindRoot(element) {
            const target = /** @type {{ setAttribute?: (name: string, value: string) => void } | null} */ (element);
            const apply = (/** @type {MorphSnapshot} */ snap) => {
              if (!target || typeof target.setAttribute !== "function") return;
              target.setAttribute("data-wwaw-mode", snap.mode);
              target.setAttribute("data-wwaw-panels", snap.suggestedPanels.join(","));
              target.setAttribute("data-wwaw-reason", snap.reason);
              target.setAttribute("aria-live", "polite");
            };
            apply(getSnapshot());
            return this.subscribe(apply);
          },
          /** @returns {MorphSnapshot} */
          reset() {
            signals = {
              selectedPeakHour: null,
              deficitKw: 0,
              zeroDiesel: false,
              hasSettledReceipt: false,
              activeCruseCount: 0,
            };
            cruseComponents = [];
            return recompute();
          },
        };
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/wwaw-morph.test.mjs`
      Expected: # pass 6
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(oss-toolkit): add wwaw-morph adaptive UI mode and CRUSE controller`

---

### Task 3: Implement `wwaw-sealed-arbiter.js` Pareto clearing engine, `sly_data` auditor, and Web Crypto receipts

**Files:**
- Create: `packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js`
- Test: `tests/wwaw-sealed-arbiter.test.mjs`

**Depends on:** Task 1
**Effort:** high
**Model tier:** top
**Provides:** `DIESEL_KG_CO2_PER_KWH`, `PRIVATE_FIELD_REGISTRY`, `PRIVACY_DISCLOSURE_TEXT`, `clearSealedBids(input) -> ParetoClearingResult`, `auditBoundary(input) -> BoundaryAuditResult`, `canonicalStringify(value) -> string`, `sha256Hex(input) -> Promise<string>`, `createReceiptKeyPair() -> Promise<ReceiptKeyPair>`, `signDispatchReceipt(input) -> Promise<SignedDispatchReceipt>`, `verifyDispatchReceipt(receipt) -> Promise<ReceiptVerification>`
**Requires:** `root package.json (type=module, devDeps: typescript, @types/node, wrangler)`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import {
        DIESEL_KG_CO2_PER_KWH,
        PRIVATE_FIELD_REGISTRY,
        PRIVACY_DISCLOSURE_TEXT,
        clearSealedBids,
        auditBoundary,
        canonicalStringify,
        sha256Hex,
        createReceiptKeyPair,
        signDispatchReceipt,
        verifyDispatchReceipt,
      } from "../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

      const SAMPLE_OFFERS = [
        {
          originId: "suncrest_solar_coop",
          providerName: "Suncrest Solar Co-op",
          assetType: "solar_battery",
          availableKw: 95,
          askCentsKwh: 16.5,
          reserveCentsKwh: 14.0,
          carbonKgPerKwh: 0.02,
          reserveCommitmentSha256: "a".repeat(64),
        },
        {
          originId: "metro_ev_fleet",
          providerName: "Metro EV Fleet Depot",
          assetType: "v2g_fleet",
          availableKw: 85,
          askCentsKwh: 21.0,
          reserveCentsKwh: 18.5,
          carbonKgPerKwh: 0.06,
          reserveCommitmentSha256: "b".repeat(64),
        },
      ];

      test("clearSealedBids refuses invalid deficitKw without throwing", () => {
        const res = clearSealedBids({ deficitKw: -10, offers: SAMPLE_OFFERS });
        assert.equal(res.ok, false);
        assert.equal(res.field, "deficitKw");
      });

      test("clearSealedBids produces non-dominated Pareto frontier and bounded clearing price", () => {
        const res = clearSealedBids({
          deficitKw: 142,
          buyerCeilingCentsKwh: 24,
          zeroDiesel: true,
          weights: { costWeight: 0.4, carbonWeight: 0.4, fairnessWeight: 0.2 },
          offers: SAMPLE_OFFERS,
        });
        assert.equal(res.ok, true);
        assert.ok(res.cleared);
        assert.equal(res.cleared.dieselKw, 0);
        assert.equal(res.cleared.solarKw + res.cleared.v2gKw, 142);
        assert.ok(res.cleared.clearingCentsKwh >= 18.5 && res.cleared.clearingCentsKwh <= 24);
        assert.ok(res.cleared.co2AvoidedKg > 80);
        assert.ok(res.frontier.length >= 2);
        // Never leak raw reserveCentsKwh or buyerCeilingCentsKwh in cleared summary
        assert.equal("buyerCeilingCentsKwh" in res.cleared, false);
        assert.equal("reserveCentsKwh" in res.cleared, false);
        assert.equal(res.cruseChart.kind, "chart");
        assert.equal(res.cruseChart.series.length, 2);
      });

      test("clearSealedBids works on public sealed envelopes without optional reserveCentsKwh or buyerCeilingCentsKwh", () => {
        const publicOffers = SAMPLE_OFFERS.map(({ reserveCentsKwh: _r, ...pub }) => pub);
        const res = clearSealedBids({
          deficitKw: 120,
          policyMaxCentsKwh: 30,
          zeroDiesel: true,
          offers: publicOffers,
        });
        assert.equal(res.ok, true);
        assert.ok(res.cleared);
        assert.equal(res.cleared.dieselKw, 0);
        assert.ok(res.cleared.clearingCentsKwh <= 30);
      });

      test("clearSealedBids respects local buyer ceiling by rejecting offers above ceiling", () => {
        const res = clearSealedBids({
          deficitKw: 140,
          buyerCeilingCentsKwh: 17,
          zeroDiesel: false,
          offers: SAMPLE_OFFERS,
        });
        assert.equal(res.ok, true);
        assert.ok(res.cleared);
        assert.equal(res.cleared.v2gKw, 0);
        assert.equal(res.cleared.solarKw, 95);
        assert.equal(res.cleared.dieselKw, 45);
      });

      test("auditBoundary passes clean payloads and flags leaked private sly_data fields", () => {
        const clean = auditBoundary({
          direction: "outbound",
          targetOrigin: "https://wattmesh-solar.pages.dev",
          payload: { peakHour: 17, deficitKw: 142, request: "Quote solar battery discharge for 17:00 peak." },
          allowedFields: ["peakHour", "deficitKw", "request"],
          privateFields: PRIVATE_FIELD_REGISTRY,
        });
        assert.equal(clean.ok, true);
        assert.equal(clean.leakCount, 0);
        assert.equal(clean.disclosure, PRIVACY_DISCLOSURE_TEXT);

        const leaky = auditBoundary({
          direction: "outbound",
          targetOrigin: "https://wattmesh-solar.pages.dev",
          payload: { request: "Ceiling is max_clearing_cents_kwh=24", member_reserve_cents_kwh: 14 },
          allowedFields: ["request"],
          privateFields: PRIVATE_FIELD_REGISTRY,
        });
        assert.equal(leaky.ok, false);
        assert.equal(leaky.leakCount, 2);
        assert.ok(leaky.leakedFields.includes("max_clearing_cents_kwh"));
        assert.ok(leaky.leakedFields.includes("member_reserve_cents_kwh"));
      });

      test("canonicalStringify and sha256Hex produce order-independent deterministic digests", async () => {
        const a = canonicalStringify({ b: 2, a: { y: 1, x: 0 } });
        const b = canonicalStringify({ a: { x: 0, y: 1 }, b: 2 });
        assert.equal(a, b);
        const h1 = await sha256Hex(a);
        const h2 = await sha256Hex(b);
        assert.equal(h1, h2);
        assert.equal(h1.length, 64);
      });

      test("ECDSA P-256 dispatch receipt signs, verifies, and detects payload tampering", async () => {
        const keyPair = await createReceiptKeyPair();
        const cleared = clearSealedBids({ deficitKw: 142, buyerCeilingCentsKwh: 24, zeroDiesel: true, offers: SAMPLE_OFFERS }).cleared;
        assert.ok(cleared);
        const receipt = await signDispatchReceipt({
          settlement: cleared,
          auditSummary: { totalChecks: 3, leakCount: 0 },
          keyPair,
        });
        assert.equal(receipt.algorithm, "ECDSA-P256-SHA256");
        const verified = await verifyDispatchReceipt(receipt);
        assert.equal(verified.valid, true);
        assert.equal(verified.payloadHashMatches, true);
        assert.equal(verified.signatureValid, true);

        const tampered = {
          ...receipt,
          settlement: { ...receipt.settlement, clearedKw: 999 },
        };
        const badVerify = await verifyDispatchReceipt(tampered);
        assert.equal(badVerify.valid, false);
        assert.equal(badVerify.payloadHashMatches, false);
      });

      test("PRIVACY_DISCLOSURE_TEXT explicitly states protocol-enforced compartments rather than TEE/MPC secrecy", () => {
        assert.equal(DIESEL_KG_CO2_PER_KWH, 0.625);
        assert.match(PRIVACY_DISCLOSURE_TEXT, /protocol-level `sly_data` compartments/);
        assert.match(PRIVACY_DISCLOSURE_TEXT, /not server-side TEE\/MPC secrecy/);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/wwaw-sealed-arbiter.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js`:
      ```js
      // @ts-check
      /**
       * wwaw-sealed-arbiter.js — Deterministic sealed-bid Pareto clearing engine,
       * sly_data boundary leak auditor, and Web Crypto SHA-256 + ECDSA P-256 receipt verifier.
       */

      export const DIESEL_KG_CO2_PER_KWH = 0.625;

      export const PRIVATE_FIELD_REGISTRY = Object.freeze([
        "max_clearing_cents_kwh",
        "critical_feeder_id",
        "utility_budget_cap_usd",
        "member_reserve_cents_kwh",
        "route_schedule_ids",
        "min_soc_floor_pct",
      ]);

      export const PRIVACY_DISCLOSURE_TEXT =
        "Privacy scope: Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (`max_clearing_cents_kwh`, `critical_feeder_id`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`) are enforced as protocol-level `sly_data` compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or `to_upstream`/`from_downstream` allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools.";

      /**
       * @typedef {{
       *   originId: string,
       *   providerName: string,
       *   assetType: "solar_battery" | "v2g_fleet",
       *   availableKw: number,
       *   askCentsKwh: number,
       *   carbonKgPerKwh: number,
       *   reserveCentsKwh?: number,
       *   reserveCommitmentSha256?: string,
       *   maxRampPct?: number,
       * }} SealedOffer
       * @typedef {{
       *   costWeight?: number,
       *   carbonWeight?: number,
       *   fairnessWeight?: number,
       * }} ObjectiveWeights
       * @typedef {{
       *   id: string,
       *   label: string,
       *   solarKw: number,
       *   v2gKw: number,
       *   dieselKw: number,
       *   clearedKw: number,
       *   clearingCentsKwh: number,
       *   totalCostUsd: number,
       *   co2AvoidedKg: number,
       *   fairnessScore: number,
       *   withinBuyerCeiling: boolean,
       *   paretoOptimal: boolean,
       *   commitments: string[],
       * }} ClearingCandidate
       * @typedef {{
       *   ok: true,
       *   cleared: ClearingCandidate,
       *   frontier: ClearingCandidate[],
       *   cruseChart: {
       *     id: string,
       *     kind: "chart",
       *     title: string,
       *     chartType: "bar",
       *     labels: string[],
       *     series: Array<{ name: string, values: number[] }>,
       *     summary: string,
       *     unit: string,
       *   },
       *   infeasibleReason: string | null,
       * } | {
       *   ok: false,
       *   reason: string,
       *   field: string,
       *   cleared: null,
       *   frontier: [],
       *   cruseChart: null,
       *   infeasibleReason: string,
       * }} ParetoClearingResult
       * @typedef {{
       *   ok: boolean,
       *   timestamp: string,
       *   direction: "outbound" | "inbound",
       *   targetOrigin: string,
       *   allowedFields: string[],
       *   presentFields: string[],
       *   blockedPrivateFields: string[],
       *   leakedFields: string[],
       *   leakCount: number,
       *   disclosure: string,
       * }} BoundaryAuditResult
       * @typedef {{
       *   publicKeyJwk: JsonWebKey,
       *   keyFingerprint: string,
       *   privateKey: CryptoKey,
       *   publicKey: CryptoKey,
       * }} ReceiptKeyPair
       * @typedef {{
       *   version: 1,
       *   receiptId: string,
       *   issuedAt: string,
       *   algorithm: "ECDSA-P256-SHA256",
       *   settlement: ClearingCandidate,
       *   auditDigestSha256: string,
       *   payloadHashSha256: string,
       *   signatureBase64Url: string,
       *   publicKeyJwk: JsonWebKey,
       *   keyFingerprint: string,
       * }} SignedDispatchReceipt
       * @typedef {{
       *   valid: boolean,
       *   payloadHashMatches: boolean,
       *   signatureValid: boolean,
       *   keyFingerprint: string,
       *   reason: string,
       * }} ReceiptVerification
       */

      /**
       * Round to fixed decimal precision deterministically.
       * @param {number} value
       * @param {number} [decimals]
       * @returns {number}
       */
      function round(value, decimals = 2) {
        const factor = 10 ** decimals;
        return Math.round(value * factor) / factor;
      }

      /**
       * Normalize objective weights to sum to 1.0.
       * @param {ObjectiveWeights} [weights]
       * @returns {{ costWeight: number, carbonWeight: number, fairnessWeight: number }}
       */
      function normalizeWeights(weights = {}) {
        const c = typeof weights.costWeight === "number" && Number.isFinite(weights.costWeight) ? Math.max(0, weights.costWeight) : 0.4;
        const g = typeof weights.carbonWeight === "number" && Number.isFinite(weights.carbonWeight) ? Math.max(0, weights.carbonWeight) : 0.4;
        const f = typeof weights.fairnessWeight === "number" && Number.isFinite(weights.fairnessWeight) ? Math.max(0, weights.fairnessWeight) : 0.2;
        const total = c + g + f;
        if (total <= 0) return { costWeight: 0.4, carbonWeight: 0.4, fairnessWeight: 0.2 };
        return { costWeight: c / total, carbonWeight: g / total, fairnessWeight: f / total };
      }

      /**
       * Check if candidate `a` Pareto-dominates candidate `b`.
       * Better means: lower dieselKw, lower clearingCentsKwh, higher co2AvoidedKg, higher fairnessScore.
       * @param {ClearingCandidate} a
       * @param {ClearingCandidate} b
       * @returns {boolean}
       */
      function dominates(a, b) {
        const noWorse =
          a.dieselKw <= b.dieselKw &&
          a.clearingCentsKwh <= b.clearingCentsKwh &&
          a.co2AvoidedKg >= b.co2AvoidedKg &&
          a.fairnessScore >= b.fairnessScore;
        const strictlyBetter =
          a.dieselKw < b.dieselKw ||
          a.clearingCentsKwh < b.clearingCentsKwh ||
          a.co2AvoidedKg > b.co2AvoidedKg ||
          a.fairnessScore > b.fairnessScore;
        return noWorse && strictlyBetter;
      }

      /**
       * Deterministic multi-objective sealed-bid Pareto clearing engine.
       * Accepts either public sealed offer envelopes (optional reserveCentsKwh / buyerCeilingCentsKwh)
       * or browser-local sly_data ceiling bounds. Never returns raw reserves or buyer ceilings.
       * @param {{
       *   deficitKw: number,
       *   buyerCeilingCentsKwh?: number,
       *   policyMaxCentsKwh?: number,
       *   zeroDiesel?: boolean,
       *   weights?: ObjectiveWeights,
       *   offers: SealedOffer[],
       * }} input
       * @returns {ParetoClearingResult}
       */
      export function clearSealedBids(input) {
        if (!input || typeof input !== "object") {
          return { ok: false, reason: "Input object is required.", field: "input", cleared: null, frontier: [], cruseChart: null, infeasibleReason: "Invalid input." };
        }
        const deficitKw = Number(input.deficitKw);
        if (!Number.isFinite(deficitKw) || deficitKw <= 0 || deficitKw > 10000) {
          return { ok: false, reason: "deficitKw must be a positive number between 1 and 10000.", field: "deficitKw", cleared: null, frontier: [], cruseChart: null, infeasibleReason: "Invalid deficitKw." };
        }
        if (!Array.isArray(input.offers) || input.offers.length === 0) {
          return { ok: false, reason: "At least one peer offer is required.", field: "offers", cleared: null, frontier: [], cruseChart: null, infeasibleReason: "No offers provided." };
        }

        const hasLocalCeiling = typeof input.buyerCeilingCentsKwh === "number" && Number.isFinite(input.buyerCeilingCentsKwh);
        const policyMax = typeof input.policyMaxCentsKwh === "number" && Number.isFinite(input.policyMaxCentsKwh) ? input.policyMaxCentsKwh : 45;
        const effectiveCeiling = hasLocalCeiling ? /** @type {number} */ (input.buyerCeilingCentsKwh) : policyMax;
        if (effectiveCeiling <= 0) {
          return { ok: false, reason: "Clearing ceiling must be positive.", field: "buyerCeilingCentsKwh", cleared: null, frontier: [], cruseChart: null, infeasibleReason: "Invalid ceiling." };
        }

        const zeroDiesel = Boolean(input.zeroDiesel);
        const normWeights = normalizeWeights(input.weights);
        const dieselCentsKwh = 34.0;

        const feasibleOffers = input.offers
          .filter((o) => o && typeof o === "object" && Number.isFinite(o.availableKw) && o.availableKw > 0 && Number.isFinite(o.askCentsKwh))
          .map((o) => ({
            ...o,
            effectiveReserve: typeof o.reserveCentsKwh === "number" && Number.isFinite(o.reserveCentsKwh) ? o.reserveCentsKwh : o.askCentsKwh,
            carbonKgPerKwh: Number.isFinite(o.carbonKgPerKwh) ? Math.max(0, o.carbonKgPerKwh) : 0.04,
          }))
          .filter((o) => o.effectiveReserve <= effectiveCeiling);

        const solarOffer = feasibleOffers.find((o) => o.assetType === "solar_battery") ?? null;
        const v2gOffer = feasibleOffers.find((o) => o.assetType === "v2g_fleet") ?? null;
        const solarCap = solarOffer ? solarOffer.availableKw : 0;
        const v2gCap = v2gOffer ? v2gOffer.availableKw : 0;
        const commitments = feasibleOffers
          .map((o) => o.reserveCommitmentSha256)
          .filter((c) => typeof c === "string")
          .filter((c) => c.length > 0);

        /** @type {Map<string, ClearingCandidate>} */
        const candidateMap = new Map();

        /**
         * @param {number} targetSolar
         * @param {number} targetV2g
         */
        const evaluateSplit = (targetSolar, targetV2g) => {
          const solarKw = round(Math.min(solarCap, Math.max(0, targetSolar)), 1);
          const v2gKw = round(Math.min(v2gCap, Math.max(0, Math.min(targetV2g, deficitKw - solarKw))), 1);
          const clearedKw = round(solarKw + v2gKw, 1);
          const dieselKw = round(Math.max(0, deficitKw - clearedKw), 1);
          const key = `${solarKw}|${v2gKw}|${dieselKw}`;
          if (candidateMap.has(key)) return;

          let weightedAskSum = 0;
          let maxAcceptedReserve = 0;
          let assetCarbonKg = 0;
          if (solarKw > 0 && solarOffer) {
            weightedAskSum += solarKw * solarOffer.askCentsKwh;
            maxAcceptedReserve = Math.max(maxAcceptedReserve, solarOffer.effectiveReserve);
            assetCarbonKg += solarKw * solarOffer.carbonKgPerKwh;
          }
          if (v2gKw > 0 && v2gOffer) {
            weightedAskSum += v2gKw * v2gOffer.askCentsKwh;
            maxAcceptedReserve = Math.max(maxAcceptedReserve, v2gOffer.effectiveReserve);
            assetCarbonKg += v2gKw * v2gOffer.carbonKgPerKwh;
          }

          const weightedAsk = clearedKw > 0 ? weightedAskSum / clearedKw : dieselCentsKwh;
          const boundedPrice = clearedKw > 0
            ? Math.max(maxAcceptedReserve, Math.min(effectiveCeiling, weightedAsk))
            : dieselCentsKwh;
          const clearingCentsKwh = round(boundedPrice, 2);
          const totalCostUsd = round((clearedKw * clearingCentsKwh + dieselKw * dieselCentsKwh) / 100, 2);
          const co2AvoidedKg = round(Math.max(0, clearedKw * DIESEL_KG_CO2_PER_KWH - assetCarbonKg), 2);

          // Fairness measures balanced utilization ratio across available renewable assets (0..100).
          const solarUtil = solarCap > 0 ? solarKw / solarCap : 0;
          const v2gUtil = v2gCap > 0 ? v2gKw / v2gCap : 0;
          const balance = solarCap > 0 && v2gCap > 0 ? 1 - Math.abs(solarUtil - v2gUtil) : 0.7;
          const closure = deficitKw > 0 ? clearedKw / deficitKw : 0;
          const fairnessScore = round((0.6 * balance + 0.4 * closure) * 100, 1);

          const pctSolar = clearedKw > 0 ? Math.round((solarKw / clearedKw) * 100) : 0;
          const pctV2g = clearedKw > 0 ? 100 - pctSolar : 0;
          const label = clearedKw > 0
            ? `${pctSolar}% Solar / ${pctV2g}% V2G${dieselKw > 0 ? ` (+${dieselKw}kW Diesel)` : ""}`
            : `100% Diesel Fallback (${dieselKw}kW)`;

          candidateMap.set(key, {
            id: `split-${Math.round(solarKw)}s-${Math.round(v2gKw)}v`,
            label,
            solarKw,
            v2gKw,
            dieselKw,
            clearedKw,
            clearingCentsKwh,
            totalCostUsd,
            co2AvoidedKg,
            fairnessScore,
            withinBuyerCeiling: clearedKw > 0 ? clearingCentsKwh <= effectiveCeiling : false,
            paretoOptimal: false,
            commitments: [...commitments],
          });
        };

        // Sample 21 ratio steps + exact corner solutions
        for (let step = 0; step <= 20; step++) {
          const solarShare = step / 20;
          const targetSolar = Math.min(solarCap, deficitKw * solarShare);
          const remaining = Math.max(0, deficitKw - targetSolar);
          const targetV2g = Math.min(v2gCap, remaining);
          evaluateSplit(targetSolar, targetV2g);
        }
        evaluateSplit(solarCap, Math.max(0, deficitKw - solarCap));
        evaluateSplit(Math.max(0, deficitKw - v2gCap), v2gCap);
        evaluateSplit(Math.min(solarCap, deficitKw), 0);
        evaluateSplit(0, Math.min(v2gCap, deficitKw));

        const allCandidates = [...candidateMap.values()];
        const frontier = allCandidates
          .filter((cand) => !allCandidates.some((other) => other !== cand && dominates(other, cand)))
          .map((cand) => ({ ...cand, paretoOptimal: true }))
          .sort((a, b) => a.clearingCentsKwh - b.clearingCentsKwh || b.co2AvoidedKg - a.co2AvoidedKg || b.solarKw - a.solarKw);

        const maxPrice = Math.max(...frontier.map((c) => c.clearingCentsKwh), 1);
        const minPrice = Math.min(...frontier.map((c) => c.clearingCentsKwh), 0);
        const maxCo2 = Math.max(...frontier.map((c) => c.co2AvoidedKg), 1);
        const minCo2 = Math.min(...frontier.map((c) => c.co2AvoidedKg), 0);
        const maxFair = Math.max(...frontier.map((c) => c.fairnessScore), 1);
        const minFair = Math.min(...frontier.map((c) => c.fairnessScore), 0);

        const scoreCandidate = (/** @type {ClearingCandidate} */ c) => {
          const normCost = maxPrice > minPrice ? 1 - (c.clearingCentsKwh - minPrice) / (maxPrice - minPrice) : 1;
          const normCarbon = maxCo2 > minCo2 ? (c.co2AvoidedKg - minCo2) / (maxCo2 - minCo2) : 1;
          const normFair = maxFair > minFair ? (c.fairnessScore - minFair) / (maxFair - minFair) : 1;
          const dieselPenalty = zeroDiesel ? (c.dieselKw / deficitKw) * 2.5 : (c.dieselKw / deficitKw) * 0.5;
          return (
            normWeights.costWeight * normCost +
            normWeights.carbonWeight * normCarbon +
            normWeights.fairnessWeight * normFair -
            dieselPenalty
          );
        };

        const ranked = [...frontier].sort((a, b) => {
          const diff = scoreCandidate(b) - scoreCandidate(a);
          if (Math.abs(diff) > 1e-9) return diff;
          if (a.dieselKw !== b.dieselKw) return a.dieselKw - b.dieselKw;
          if (a.clearingCentsKwh !== b.clearingCentsKwh) return a.clearingCentsKwh - b.clearingCentsKwh;
          return b.solarKw - a.solarKw;
        });

        const cleared = ranked[0];
        const chartSlice = frontier.slice(0, 8);
        const cruseChart = {
          id: "pareto-frontier-chart",
          kind: /** @type {const} */ ("chart"),
          title: "Sealed-Bid Pareto Frontier (Clearing Price vs. CO2 Avoided)",
          chartType: /** @type {const} */ ("bar"),
          labels: chartSlice.map((p) => p.label),
          series: [
            { name: "Clearing Price (c/kWh)", values: chartSlice.map((p) => p.clearingCentsKwh) },
            { name: "CO2 Avoided (kg)", values: chartSlice.map((p) => p.co2AvoidedKg) },
          ],
          summary: `Selected ${cleared.label}: ${cleared.clearedKw} kW shaved at ${cleared.clearingCentsKwh} c/kWh, avoiding ${cleared.co2AvoidedKg} kg CO2.`,
          unit: "c/kWh & kg CO2",
        };

        const infeasibleReason =
          cleared.clearedKw === 0
            ? "No peer offers met the active buyer clearing ceiling; diesel peaker fallback required."
            : cleared.dieselKw > 0
              ? `Clean capacity closed ${cleared.clearedKw} kW of ${deficitKw} kW; ${cleared.dieselKw} kW residual remains.`
              : null;

        return {
          ok: true,
          cleared,
          frontier,
          cruseChart,
          infeasibleReason,
        };
      }

      /**
       * Recursively collect all object keys and string values from a payload for boundary auditing.
       * @param {unknown} value
       * @param {Set<string>} keysOut
       * @param {string[]} textOut
       */
      function collectTokens(value, keysOut, textOut) {
        if (value === null || value === undefined) return;
        if (typeof value === "string") {
          textOut.push(value);
          return;
        }
        if (Array.isArray(value)) {
          for (const item of value) collectTokens(item, keysOut, textOut);
          return;
        }
        if (typeof value === "object") {
          for (const [k, v] of Object.entries(/** @type {Record<string, unknown>} */ (value))) {
            keysOut.add(k);
            collectTokens(v, keysOut, textOut);
          }
        }
      }

      /**
       * Audit a cross-origin or upstream payload against strict sly_data private compartments.
       * @param {{
       *   direction: "outbound" | "inbound",
       *   targetOrigin: string,
       *   payload: unknown,
       *   allowedFields: readonly string[],
       *   privateFields?: readonly string[],
       * }} input
       * @returns {BoundaryAuditResult}
       */
      export function auditBoundary(input) {
        const privateFields = [...(input.privateFields ?? PRIVATE_FIELD_REGISTRY)];
        const allowedFields = [...(input.allowedFields ?? [])];
        /** @type {Set<string>} */
        const presentKeys = new Set();
        /** @type {string[]} */
        const textSegments = [];
        collectTokens(input.payload, presentKeys, textSegments);
        const joinedText = textSegments.join(" ").toLowerCase();

        /** @type {string[]} */
        const leakedFields = [];
        for (const priv of privateFields) {
          const lower = priv.toLowerCase();
          if (presentKeys.has(priv) || joinedText.includes(lower)) {
            leakedFields.push(priv);
          }
        }

        const blockedPrivateFields = privateFields.filter((f) => !leakedFields.includes(f));
        return {
          ok: leakedFields.length === 0,
          timestamp: new Date().toISOString(),
          direction: input.direction,
          targetOrigin: input.targetOrigin,
          allowedFields,
          presentFields: [...presentKeys].sort(),
          blockedPrivateFields,
          leakedFields,
          leakCount: leakedFields.length,
          disclosure: PRIVACY_DISCLOSURE_TEXT,
        };
      }

      /**
       * Deterministic canonical JSON serialization with recursively sorted object keys.
       * @param {unknown} value
       * @returns {string}
       */
      export function canonicalStringify(value) {
        if (value === null || typeof value !== "object") {
          return JSON.stringify(value);
        }
        if (Array.isArray(value)) {
          return `[${value.map((item) => canonicalStringify(item)).join(",")}]`;
        }
        const entries = Object.entries(/** @type {Record<string, unknown>} */ (value))
          .filter(([, v]) => v !== undefined)
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
        return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringify(v)}`).join(",")}}`;
      }

      /**
       * Encode bytes to base64url string.
       * @param {Uint8Array} bytes
       * @returns {string}
       */
      function bytesToBase64Url(bytes) {
        let binary = "";
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
      }

      /**
       * Decode base64url string to bytes.
       * @param {string} b64url
       * @returns {Uint8Array<ArrayBuffer>}
       */
      function base64UrlToBytes(b64url) {
        const padded = b64url.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64url.length + 3) % 4);
        const binary = atob(padded);
        const buf = new ArrayBuffer(binary.length);
        const out = new Uint8Array(buf);
        for (let i = 0; i < binary.length; i++) {
          out[i] = binary.charCodeAt(i);
        }
        return out;
      }

      /**
       * Compute lowercase hex SHA-256 digest via Web Crypto.
       * @param {string} input
       * @param {Crypto} [cryptoImpl]
       * @returns {Promise<string>}
       */
      export async function sha256Hex(input, cryptoImpl = globalThis.crypto) {
        const bytes = new TextEncoder().encode(String(input));
        const digest = await cryptoImpl.subtle.digest("SHA-256", bytes);
        return Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      }

      /**
       * Generate an ephemeral browser/Worker ECDSA P-256 key pair for dispatch receipts.
       * @param {Crypto} [cryptoImpl]
       * @returns {Promise<ReceiptKeyPair>}
       */
      export async function createReceiptKeyPair(cryptoImpl = globalThis.crypto) {
        const pair = await cryptoImpl.subtle.generateKey(
          { name: "ECDSA", namedCurve: "P-256" },
          true,
          ["sign", "verify"],
        );
        const publicKeyJwk = await cryptoImpl.subtle.exportKey("jwk", pair.publicKey);
        const fingerprintFull = await sha256Hex(
          canonicalStringify({ kty: publicKeyJwk.kty, crv: publicKeyJwk.crv, x: publicKeyJwk.x, y: publicKeyJwk.y }),
          cryptoImpl,
        );
        return {
          publicKeyJwk,
          keyFingerprint: fingerprintFull.slice(0, 16),
          privateKey: pair.privateKey,
          publicKey: pair.publicKey,
        };
      }

      /**
       * Sign a confirmed dispatch settlement using ECDSA P-256 + SHA-256.
       * @param {{
       *   settlement: ClearingCandidate,
       *   auditSummary: Record<string, unknown>,
       *   keyPair: ReceiptKeyPair,
       *   issuedAt?: string,
       *   receiptId?: string,
       *   cryptoImpl?: Crypto,
       * }} input
       * @returns {Promise<SignedDispatchReceipt>}
       */
      export async function signDispatchReceipt(input) {
        const cryptoImpl = input.cryptoImpl ?? globalThis.crypto;
        const issuedAt = input.issuedAt ?? new Date().toISOString();
        const auditDigestSha256 = await sha256Hex(canonicalStringify(input.auditSummary), cryptoImpl);
        const body = {
          version: 1,
          issuedAt,
          settlement: input.settlement,
          auditDigestSha256,
        };
        const canonicalBody = canonicalStringify(body);
        const payloadHashSha256 = await sha256Hex(canonicalBody, cryptoImpl);
        const receiptId = input.receiptId ?? `WM-${payloadHashSha256.slice(0, 12).toUpperCase()}`;

        const signatureBuf = await cryptoImpl.subtle.sign(
          { name: "ECDSA", hash: "SHA-256" },
          input.keyPair.privateKey,
          new TextEncoder().encode(canonicalBody),
        );

        return {
          version: 1,
          receiptId,
          issuedAt,
          algorithm: "ECDSA-P256-SHA256",
          settlement: input.settlement,
          auditDigestSha256,
          payloadHashSha256,
          signatureBase64Url: bytesToBase64Url(new Uint8Array(signatureBuf)),
          publicKeyJwk: input.keyPair.publicKeyJwk,
          keyFingerprint: input.keyPair.keyFingerprint,
        };
      }

      /**
       * Independently verify a SignedDispatchReceipt's SHA-256 hash and ECDSA P-256 signature.
       * @param {SignedDispatchReceipt} receipt
       * @param {Crypto} [cryptoImpl]
       * @returns {Promise<ReceiptVerification>}
       */
      export async function verifyDispatchReceipt(receipt, cryptoImpl = globalThis.crypto) {
        if (!receipt || typeof receipt !== "object" || !receipt.publicKeyJwk || !receipt.signatureBase64Url) {
          return {
            valid: false,
            payloadHashMatches: false,
            signatureValid: false,
            keyFingerprint: "",
            reason: "Receipt is missing required cryptographic fields.",
          };
        }
        const canonicalBody = canonicalStringify({
          version: receipt.version,
          issuedAt: receipt.issuedAt,
          settlement: receipt.settlement,
          auditDigestSha256: receipt.auditDigestSha256,
        });
        const expectedHash = await sha256Hex(canonicalBody, cryptoImpl);
        const payloadHashMatches = expectedHash === receipt.payloadHashSha256;

        let signatureValid = false;
        let keyFingerprint = "";
        try {
          const importedKey = await cryptoImpl.subtle.importKey(
            "jwk",
            receipt.publicKeyJwk,
            { name: "ECDSA", namedCurve: "P-256" },
            false,
            ["verify"],
          );
          const fpFull = await sha256Hex(canonicalStringify({
            kty: receipt.publicKeyJwk.kty,
            crv: receipt.publicKeyJwk.crv,
            x: receipt.publicKeyJwk.x,
            y: receipt.publicKeyJwk.y,
          }), cryptoImpl);
          keyFingerprint = fpFull.slice(0, 16);
          signatureValid = await cryptoImpl.subtle.verify(
            { name: "ECDSA", hash: "SHA-256" },
            importedKey,
            base64UrlToBytes(receipt.signatureBase64Url),
            new TextEncoder().encode(canonicalBody),
          );
        } catch {
          signatureValid = false;
        }

        const valid = payloadHashMatches && signatureValid && keyFingerprint === receipt.keyFingerprint;
        return {
          valid,
          payloadHashMatches,
          signatureValid,
          keyFingerprint,
          reason: valid
            ? "SHA-256 payload digest and ECDSA P-256 signature verified."
            : !payloadHashMatches
              ? "Settlement payload hash mismatch (receipt was altered)."
              : "ECDSA P-256 signature verification failed.",
        };
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/wwaw-sealed-arbiter.test.mjs`
      Expected: # pass 8
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(oss-toolkit): add wwaw-sealed-arbiter Pareto engine, sly_data auditor, and ECDSA receipts`

---

### Task 4: Export barrel `index.js`, strict `index.d.ts`, and verify `tsc --noEmit`

**Files:**
- Create: `packages/wwaw-adaptive-arbiter/index.js`
- Create: `packages/wwaw-adaptive-arbiter/index.d.ts`
- Test: `tests/oss-toolkit-exports.test.mjs`

**Depends on:** Task 2, Task 3
**Effort:** medium
**Provides:** `packages/wwaw-adaptive-arbiter/index.js`, `packages/wwaw-adaptive-arbiter/index.d.ts`
**Requires:** `MORPH_MODES`, `inferMorphMode(signals) -> MorphDecision`, `normalizeCrusePayload(payload) -> NormalizedCrusePayload`, `createMorphController(options) -> MorphController`, `DIESEL_KG_CO2_PER_KWH`, `PRIVATE_FIELD_REGISTRY`, `PRIVACY_DISCLOSURE_TEXT`, `clearSealedBids(input) -> ParetoClearingResult`, `auditBoundary(input) -> BoundaryAuditResult`, `canonicalStringify(value) -> string`, `sha256Hex(input) -> Promise<string>`, `createReceiptKeyPair() -> Promise<ReceiptKeyPair>`, `signDispatchReceipt(input) -> Promise<SignedDispatchReceipt>`, `verifyDispatchReceipt(receipt) -> Promise<ReceiptVerification>`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import * as toolkit from "../packages/wwaw-adaptive-arbiter/index.js";

      test("barrel exports all wwaw-morph and wwaw-sealed-arbiter symbols", () => {
        const expected = [
          "MORPH_MODES",
          "inferMorphMode",
          "normalizeCrusePayload",
          "createMorphController",
          "DIESEL_KG_CO2_PER_KWH",
          "PRIVATE_FIELD_REGISTRY",
          "PRIVACY_DISCLOSURE_TEXT",
          "clearSealedBids",
          "auditBoundary",
          "canonicalStringify",
          "sha256Hex",
          "createReceiptKeyPair",
          "signDispatchReceipt",
          "verifyDispatchReceipt",
        ];
        for (const name of expected) {
          assert.ok(name in toolkit, `Missing barrel export: ${name}`);
        }
      });

      test("index.d.ts declares matching public symbols with zero any casts", () => {
        const dts = fs.readFileSync("packages/wwaw-adaptive-arbiter/index.d.ts", "utf8");
        assert.match(dts, /export declare function createMorphController/);
        assert.match(dts, /export declare function clearSealedBids/);
        assert.match(dts, /export declare function auditBoundary/);
        assert.match(dts, /export declare function verifyDispatchReceipt/);
        assert.equal(/\bas any\b/.test(dts), false);
      });

      test("end-to-end barrel flow morphs, clears Pareto split, audits sly_data, and verifies receipt", async () => {
        const morph = toolkit.createMorphController();
        morph.recordSignal({ selectedPeakHour: 17, deficitKw: 130, zeroDiesel: true });
        assert.equal(morph.getSnapshot().mode, toolkit.MORPH_MODES.NEGOTIATE);

        const clearing = toolkit.clearSealedBids({
          deficitKw: 130,
          buyerCeilingCentsKwh: 24,
          zeroDiesel: true,
          offers: [
            { originId: "solar", providerName: "Suncrest", assetType: "solar_battery", availableKw: 80, askCentsKwh: 16, carbonKgPerKwh: 0.02 },
            { originId: "ev", providerName: "Metro EV", assetType: "v2g_fleet", availableKw: 70, askCentsKwh: 20, carbonKgPerKwh: 0.06 },
          ],
        });
        assert.equal(clearing.ok, true);
        assert.ok(clearing.cleared);

        const audit = toolkit.auditBoundary({
          direction: "outbound",
          targetOrigin: "https://wattmesh-solar.pages.dev",
          payload: { deficitKw: 130, zeroDiesel: true },
          allowedFields: ["deficitKw", "zeroDiesel"],
        });
        assert.equal(audit.leakCount, 0);

        const kp = await toolkit.createReceiptKeyPair();
        const receipt = await toolkit.signDispatchReceipt({ settlement: clearing.cleared, auditSummary: { leakCount: audit.leakCount }, keyPair: kp });
        const check = await toolkit.verifyDispatchReceipt(receipt);
        assert.equal(check.valid, true);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/oss-toolkit-exports.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `packages/wwaw-adaptive-arbiter/index.js`:
      ```js
      // @ts-check
      export {
        MORPH_MODES,
        inferMorphMode,
        normalizeCrusePayload,
        createMorphController,
      } from "./wwaw-morph.js";

      export {
        DIESEL_KG_CO2_PER_KWH,
        PRIVATE_FIELD_REGISTRY,
        PRIVACY_DISCLOSURE_TEXT,
        clearSealedBids,
        auditBoundary,
        canonicalStringify,
        sha256Hex,
        createReceiptKeyPair,
        signDispatchReceipt,
        verifyDispatchReceipt,
      } from "./wwaw-sealed-arbiter.js";
      ```
      Create `packages/wwaw-adaptive-arbiter/index.d.ts`:
      ```ts
      export type MorphMode = "monitor" | "negotiate" | "settled";

      export declare const MORPH_MODES: {
        readonly MONITOR: "monitor";
        readonly NEGOTIATE: "negotiate";
        readonly SETTLED: "settled";
      };

      export interface MorphSignals {
        selectedPeakHour: number | null;
        deficitKw: number;
        zeroDiesel: boolean;
        hasSettledReceipt: boolean;
        activeCruseCount: number;
      }

      export interface MorphDecision {
        mode: MorphMode;
        reason: string;
        suggestedPanels: string[];
      }

      export interface NormalizedCruseComponent {
        id: string;
        kind: string;
        [key: string]: unknown;
      }

      export interface NormalizedCrusePayload {
        version: 1;
        components: NormalizedCruseComponent[];
      }

      export interface MorphTransition {
        prevMode: MorphMode;
        nextMode: MorphMode;
        reason: string;
        suggestedPanels: string[];
        timestamp: string;
      }

      export interface MorphSnapshot {
        mode: MorphMode;
        reason: string;
        suggestedPanels: string[];
        signals: MorphSignals;
        cruseComponents: NormalizedCruseComponent[];
        transitionCount: number;
        lastTransition: MorphTransition | null;
      }

      export interface MorphController {
        getSnapshot(): MorphSnapshot;
        recordSignal(partial: Partial<MorphSignals>): MorphSnapshot;
        ingestCruse(payload: unknown): MorphSnapshot;
        subscribe(listener: (snapshot: MorphSnapshot) => void): () => void;
        bindRoot(element: unknown): () => void;
        reset(): MorphSnapshot;
      }

      export declare function inferMorphMode(signals?: Partial<MorphSignals>): MorphDecision;
      export declare function normalizeCrusePayload(payload: unknown): NormalizedCrusePayload;
      export declare function createMorphController(options?: {
        initialSignals?: Partial<MorphSignals>;
        onMorph?: (transition: MorphTransition) => void;
      }): MorphController;

      export declare const DIESEL_KG_CO2_PER_KWH: number;
      export declare const PRIVATE_FIELD_REGISTRY: readonly string[];
      export declare const PRIVACY_DISCLOSURE_TEXT: string;

      export interface SealedOffer {
        originId: string;
        providerName: string;
        assetType: "solar_battery" | "v2g_fleet";
        availableKw: number;
        askCentsKwh: number;
        carbonKgPerKwh: number;
        reserveCentsKwh?: number;
        reserveCommitmentSha256?: string;
        maxRampPct?: number;
      }

      export interface ObjectiveWeights {
        costWeight?: number;
        carbonWeight?: number;
        fairnessWeight?: number;
      }

      export interface ClearingCandidate {
        id: string;
        label: string;
        solarKw: number;
        v2gKw: number;
        dieselKw: number;
        clearedKw: number;
        clearingCentsKwh: number;
        totalCostUsd: number;
        co2AvoidedKg: number;
        fairnessScore: number;
        withinBuyerCeiling: boolean;
        paretoOptimal: boolean;
        commitments: string[];
      }

      export interface CruseChartPayload {
        id: string;
        kind: "chart";
        title: string;
        chartType: "bar";
        labels: string[];
        series: Array<{ name: string; values: number[] }>;
        summary: string;
        unit: string;
      }

      export type ParetoClearingResult =
        | {
            ok: true;
            cleared: ClearingCandidate;
            frontier: ClearingCandidate[];
            cruseChart: CruseChartPayload;
            infeasibleReason: string | null;
          }
        | {
            ok: false;
            reason: string;
            field: string;
            cleared: null;
            frontier: [];
            cruseChart: null;
            infeasibleReason: string;
          };

      export interface BoundaryAuditResult {
        ok: boolean;
        timestamp: string;
        direction: "outbound" | "inbound";
        targetOrigin: string;
        allowedFields: string[];
        presentFields: string[];
        blockedPrivateFields: string[];
        leakedFields: string[];
        leakCount: number;
        disclosure: string;
      }

      export interface ReceiptKeyPair {
        publicKeyJwk: JsonWebKey;
        keyFingerprint: string;
        privateKey: CryptoKey;
        publicKey: CryptoKey;
      }

      export interface SignedDispatchReceipt {
        version: 1;
        receiptId: string;
        issuedAt: string;
        algorithm: "ECDSA-P256-SHA256";
        settlement: ClearingCandidate;
        auditDigestSha256: string;
        payloadHashSha256: string;
        signatureBase64Url: string;
        publicKeyJwk: JsonWebKey;
        keyFingerprint: string;
      }

      export interface ReceiptVerification {
        valid: boolean;
        payloadHashMatches: boolean;
        signatureValid: boolean;
        keyFingerprint: string;
        reason: string;
      }

      export declare function clearSealedBids(input: {
        deficitKw: number;
        buyerCeilingCentsKwh?: number;
        policyMaxCentsKwh?: number;
        zeroDiesel?: boolean;
        weights?: ObjectiveWeights;
        offers: SealedOffer[];
      }): ParetoClearingResult;

      export declare function auditBoundary(input: {
        direction: "outbound" | "inbound";
        targetOrigin: string;
        payload: unknown;
        allowedFields: readonly string[];
        privateFields?: readonly string[];
      }): BoundaryAuditResult;

      export declare function canonicalStringify(value: unknown): string;
      export declare function sha256Hex(input: string, cryptoImpl?: Crypto): Promise<string>;
      export declare function createReceiptKeyPair(cryptoImpl?: Crypto): Promise<ReceiptKeyPair>;
      export declare function signDispatchReceipt(input: {
        settlement: ClearingCandidate;
        auditSummary: Record<string, unknown>;
        keyPair: ReceiptKeyPair;
        issuedAt?: string;
        receiptId?: string;
        cryptoImpl?: Crypto;
      }): Promise<SignedDispatchReceipt>;
      export declare function verifyDispatchReceipt(receipt: SignedDispatchReceipt, cryptoImpl?: Crypto): Promise<ReceiptVerification>;
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/oss-toolkit-exports.test.mjs`
      Expected: # pass 3
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(oss-toolkit): add barrel exports and strict TypeScript declarations`

---

### Task 5: Author `packages/wwaw-adaptive-arbiter/README.md` (`R8-minimal v1`)

**Files:**
- Create: `packages/wwaw-adaptive-arbiter/README.md`

**Depends on:** Task 4
**Effort:** medium
**Provides:** `packages/wwaw-adaptive-arbiter/README.md`
**Requires:** `packages/wwaw-adaptive-arbiter/index.js`

Schema: **`R8-minimal v1`** (no overlay, per `readme-schemas.md` monorepo package rule).
Concrete stamp on line 1: `<!-- readme-schema: R8-minimal v1 -->`
Resolved heading list (exact order, verbatim):
1. `# wwaw-adaptive-arbiter`
2. `## Demo`
3. `## What it does`
4. `## Quickstart`
5. `## Built at Open Agentic Web Challenge`
6. `## How it works`
7. `## License`

- [ ] **Step 1: Verify schema check fails before README exists**
      Run: `Test-Path packages/wwaw-adaptive-arbiter/README.md`
      Expected: False
- [ ] **Step 2: Write `packages/wwaw-adaptive-arbiter/README.md` conforming verbatim to `R8-minimal v1`**
      ````markdown
      <!-- readme-schema: R8-minimal v1 -->
      # wwaw-adaptive-arbiter

      Zero-dependency browser ES modules for WWAW Spec §7 adaptive UI morphing, sealed-bid Pareto clearing, `sly_data` boundary auditing, and Web Crypto receipts.

      ## Demo

      See the root [WattMesh README](../../README.md#demo) for the live 4-origin deployment URLs and `< 2:00` browser demo video showcasing `wwaw-morph.js` and `wwaw-sealed-arbiter.js` in production.

      ## What it does

      Open Agentic Web (WWAW MVP Profile 0.3) sites often remain static chat widgets because builders lack lightweight, browser-native primitives for Spec §7 adaptive interfaces and deterministic multi-party arbitration. `wwaw-adaptive-arbiter` packages two standalone zero-dependency ES modules (`wwaw-morph.js` and `wwaw-sealed-arbiter.js`) that drop directly into any static WWAW site with zero bundler and zero runtime dependencies. It translates implied user context and CRUSE payloads into Trusted-Types-safe DOM morphs, clears sealed multi-objective Pareto bids deterministically, audits cross-origin payloads against `sly_data` private compartments, and signs/verifies Web Crypto ECDSA P-256 + SHA-256 settlement receipts.

      ## Quickstart

      ```js
      import {
        createMorphController,
        clearSealedBids,
        auditBoundary,
        createReceiptKeyPair,
        signDispatchReceipt,
        verifyDispatchReceipt,
      } from "./packages/wwaw-adaptive-arbiter/index.js";

      const morph = createMorphController();
      morph.recordSignal({ selectedPeakHour: 17, deficitKw: 142, zeroDiesel: true });

      const result = clearSealedBids({
        deficitKw: 142,
        buyerCeilingCentsKwh: 24,
        zeroDiesel: true,
        offers: [
          { originId: "suncrest_solar_coop", providerName: "Suncrest Solar Co-op", assetType: "solar_battery", availableKw: 95, askCentsKwh: 16.5, carbonKgPerKwh: 0.02 },
          { originId: "metro_ev_fleet", providerName: "Metro EV Fleet Depot", assetType: "v2g_fleet", availableKw: 85, askCentsKwh: 21.0, carbonKgPerKwh: 0.06 },
        ],
      });

      const audit = auditBoundary({
        direction: "outbound",
        targetOrigin: "https://wattmesh-solar.pages.dev",
        payload: { deficitKw: 142, zeroDiesel: true },
        allowedFields: ["deficitKw", "zeroDiesel"],
      });

      const keyPair = await createReceiptKeyPair();
      const receipt = await signDispatchReceipt({
        settlement: result.cleared,
        auditSummary: { leakCount: audit.leakCount },
        keyPair,
      });
      const verified = await verifyDispatchReceipt(receipt);
      console.log(verified.valid, result.cleared.label);
      ```

      Run unit tests from the repository root:

      ```powershell
      node --test --test-reporter=tap tests/wwaw-morph.test.mjs tests/wwaw-sealed-arbiter.test.mjs tests/oss-toolkit-exports.test.mjs
      ```

      ## Built at Open Agentic Web Challenge

      - **Event:** Open Agentic Web Challenge (Cognizant AI Labs, Nov 2026 – Jan 2027)
      - **Target:** Unified Main Competition (1st Place Overall) — reusable community open-source deliverable supporting Stage 2 **Potential Impact**
      - **Built during the event:** Both modules (`wwaw-morph.js`, `wwaw-sealed-arbiter.js`), strict `index.d.ts` declarations, and the full Node v22 test suite were authored from scratch for WattMesh during the competition window.

      ## How it works

      ### `wwaw-morph.js` (Spec §7 Adaptive UI & CRUSE)
      - `inferMorphMode(signals)` maps implied user interaction (`selectedPeakHour`, `deficitKw`, `zeroDiesel`, `activeCruseCount`, `hasSettledReceipt`) to `"monitor"`, `"negotiate"`, or `"settled"`.
      - `normalizeCrusePayload(payload)` validates WWAW CRUSE v1 components, clamps charts to ≤ 8 series and ≤ 120 labels, and strips unsafe tags/attributes.
      - `createMorphController().bindRoot(el)` updates `data-wwaw-mode`, `data-wwaw-panels`, `data-wwaw-reason`, and `aria-live` attributes only — 100% Trusted-Types safe with zero `innerHTML` writes.

      ### `wwaw-sealed-arbiter.js` (Pareto Clearing, `sly_data` Audit & Receipts)
      - `clearSealedBids(input)` computes the exact non-dominated Pareto frontier across cost (`¢/kWh`), avoided diesel emissions (`0.625 kg CO₂/kWh`), and asset utilization fairness, accepting either public sealed offer envelopes (over MCP/LLM) or browser-local buyer ceiling bounds.
      - `auditBoundary(input)` inspects outbound and inbound payloads for accidental disclosure of private `sly_data` field names (`max_clearing_cents_kwh`, `critical_feeder_id`, `utility_budget_cap_usd`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`).
      - **Privacy scope:** Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (`max_clearing_cents_kwh`, `critical_feeder_id`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`) are enforced as protocol-level `sly_data` compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or `to_upstream`/`from_downstream` allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools.
      - `createReceiptKeyPair()`, `signDispatchReceipt()`, and `verifyDispatchReceipt()` use standard Web Crypto (`crypto.subtle`) SHA-256 canonical digests and ECDSA P-256 signatures.

      ## License

      Licensed under the **Apache License, Version 2.0** — see [LICENSE](./LICENSE).
      ````
- [ ] **Step 3: Run the locked `R8-minimal v1` schema conformance check**
      Run: `$want = @('# wwaw-adaptive-arbiter','## Demo','## What it does','## Quickstart','## Built at Open Agentic Web Challenge','## How it works','## License'); $stamp = '<!-- readme-schema: R8-minimal v1 -->'; $lines = Get-Content packages/wwaw-adaptive-arbiter/README.md -Encoding UTF8; $fence = ([char]96).ToString() * 3; $inFence = $false; $got = foreach ($l in $lines) { if ($l.StartsWith($fence)) { $inFence = -not $inFence } elseif (-not $inFence -and $l -cmatch '^#{1,2} ') { $l } }; $ok = ($got.Count -eq $want.Count); if ($ok) { for ($i = 0; $i -lt $want.Count; $i++) { if ($got[$i] -cne $want[$i]) { $ok = $false } } }; if ($ok -and ($lines[0] -ceq $stamp)) { 'PASS' } else { 'FAIL' }`
      Expected: PASS
- [ ] **Step 4: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `docs(oss-toolkit): add R8-minimal v1 README for wwaw-adaptive-arbiter`
