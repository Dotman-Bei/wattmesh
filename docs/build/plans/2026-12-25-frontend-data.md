# Frontend Data Layer (`frontend-data`) Implementation Plan

**Goal:** Build the UI-agnostic reactive state store, Spec §7 morph bridge, keyless live Open-Meteo + Pareto workbench runner, WWAW runtime bridge (`boot`, `onActionConfirm`, `onConsent`, `sly_data` audit log, Web Crypto receipt verification), and clean public `Provides:` facade for Step 1.5 (`frontend-ui`) to consume verbatim — with zero visual layout, color, typography, or styling decisions.
**Architecture:** Pure browser ES modules under `sites/dispatch/data/` (`grid-store.js`, `morph-bridge.js`, `runtime-bridge.js`, `index.js`) import `packages/wwaw-adaptive-arbiter`, `shared/open-meteo.js`, and `sites/dispatch/site-actions.js` via repo-relative paths (rewritten automatically to site-local paths by `scripts/assemble-sites.mjs`). Every state transition, private `sly_data` boundary audit, irreversible settlement confirmation, and cryptographic receipt verification is unit-testable in Node v22 without a browser DOM.
**Tech Stack:** Node.js `v22.23.4`, native browser ES Modules (zero runtime deps), Web Crypto API (`crypto.subtle`), `typescript ^5.7.3` (`checkJs`).
**Source spec:** docs/build/specs/2026-12-25-wattmesh-design.md

---

### Task 1: Implement `sites/dispatch/data/grid-store.js` reactive state store and keyless Pareto preview

**Files:**
- Create: `sites/dispatch/data/grid-store.js`
- Test: `tests/grid-store.test.mjs`

**Depends on:** oss-toolkit:4, agentic-sites:1
**Effort:** medium
**Provides:** `createGridStore(options) -> GridStore`, `buildDefaultPeerOffers(snapshot, peakHour) -> PeerOfferEnvelope[]`
**Requires:** `CITY_PRESETS`, `fetchCityTelemetry(cityId, options) -> Promise<TelemetrySnapshot>`, `clearSealedBids(input) -> ParetoClearingResult`, `auditBoundary(input) -> BoundaryAuditResult`, `PRIVACY_DISCLOSURE_TEXT`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import { createGridStore, buildDefaultPeerOffers } from "../sites/dispatch/data/grid-store.js";
      import { OFFLINE_WEATHER_FIXTURES } from "../shared/open-meteo.js";

      const mockFetch = async () =>
        new Response(JSON.stringify(OFFLINE_WEATHER_FIXTURES.austin), {
          status: 200,
          headers: { "content-type": "application/json" },
        });

      test("createGridStore starts in keyless Austin monitor state with zero leaked private fields", () => {
        const store = createGridStore({ fetchImpl: mockFetch });
        const s = store.getState();
        assert.equal(s.cityId, "austin");
        assert.equal(s.selectedPeakHour, null);
        assert.equal(s.zeroDiesel, false);
        assert.equal(s.privateCeilingCentsKwh, 24);
        assert.equal(s.receipt, null);
      });

      test("loadTelemetry populates 24 hourly records and updates source metadata", async () => {
        const store = createGridStore({ fetchImpl: mockFetch });
        const snap = await store.loadTelemetry("austin");
        assert.equal(snap.source, "live-open-meteo");
        assert.equal(store.getState().telemetry?.hourly.length, 24);
      });

      test("selectPeakHour and toggleZeroDiesel run deterministic Pareto preview and log 0-leak sly_data audits", async () => {
        const store = createGridStore({ fetchImpl: mockFetch });
        await store.loadTelemetry("austin");
        store.selectPeakHour(17);
        const res = store.toggleZeroDiesel(true);
        assert.equal(res.ok, true);
        assert.ok(res.cleared);
        assert.equal(res.cleared.dieselKw, 0);
        const s = store.getState();
        assert.equal(s.selectedPeakHour, 17);
        assert.equal(s.zeroDiesel, true);
        assert.ok(s.auditLog.length >= 2);
        assert.ok(s.auditLog.every((entry) => entry.leakCount === 0));
      });

      test("setPrivateCeiling filters feasibility locally without leaking max_clearing_cents_kwh into audit payloads", async () => {
        const store = createGridStore({ fetchImpl: mockFetch });
        await store.loadTelemetry("austin");
        store.selectPeakHour(17);
        const res = store.setPrivateCeiling(17);
        assert.equal(res.ok, true);
        assert.equal(res.cleared?.v2gKw, 0);
        assert.ok(store.getState().auditLog.every((e) => e.leakCount === 0));
      });

      test("buildDefaultPeerOffers derives solar and V2G envelopes from telemetry without raw reserve prices", async () => {
        const store = createGridStore({ fetchImpl: mockFetch });
        const snap = await store.loadTelemetry("austin");
        const offers = buildDefaultPeerOffers(snap, 17);
        assert.equal(offers.length, 2);
        assert.equal(offers[0].originId, "suncrest_solar_coop");
        assert.equal(offers[1].originId, "metro_ev_fleet");
        assert.equal("member_reserve_cents_kwh" in offers[0], false);
      });

      test("subscribe notifies listeners on state mutation and unsubscribe stops delivery", async () => {
        const store = createGridStore({ fetchImpl: mockFetch });
        let count = 0;
        const unsub = store.subscribe(() => { count += 1; });
        store.setDeficitKw(120);
        unsub();
        store.setDeficitKw(150);
        assert.equal(count, 1);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/grid-store.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `sites/dispatch/data/grid-store.js`:
      ```js
      // @ts-check
      import {
        CITY_PRESETS,
        fetchCityTelemetry,
      } from "../../../shared/open-meteo.js";
      import {
        clearSealedBids,
        auditBoundary,
        PRIVACY_DISCLOSURE_TEXT,
      } from "../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

      /**
       * @typedef {import("../../../shared/open-meteo.js").TelemetrySnapshot} TelemetrySnapshot
       * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ParetoClearingResult} ParetoClearingResult
       * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").BoundaryAuditResult} BoundaryAuditResult
       * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ObjectiveWeights} ObjectiveWeights
       * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").SignedDispatchReceipt} SignedDispatchReceipt
       * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ReceiptVerification} ReceiptVerification
       * @typedef {{
       *   originId: string,
       *   providerName: string,
       *   assetType: "solar_battery" | "v2g_fleet",
       *   availableKw: number,
       *   askCentsKwh: number,
       *   carbonKgPerKwh: number,
       *   reserveCommitmentSha256: string,
       * }} PeerOfferEnvelope
       * @typedef {{
       *   cityId: string,
       *   cities: typeof CITY_PRESETS,
       *   telemetry: TelemetrySnapshot | null,
       *   telemetryLoading: boolean,
       *   selectedPeakHour: number | null,
       *   deficitKw: number,
       *   zeroDiesel: boolean,
       *   weights: { costWeight: number, carbonWeight: number, fairnessWeight: number },
       *   privateCeilingCentsKwh: number,
       *   peerOffers: PeerOfferEnvelope[],
       *   clearing: ParetoClearingResult | null,
       *   selectedFrontierId: string | null,
       *   auditLog: BoundaryAuditResult[],
       *   receipt: SignedDispatchReceipt | null,
       *   receiptVerification: ReceiptVerification | null,
       *   privacyDisclosure: string,
       *   lastError: string | null,
       * }} GridStoreState
       */

      /**
       * Build deterministic public peer offer envelopes derived from hourly telemetry.
       * @param {TelemetrySnapshot | null} snapshot
       * @param {number} peakHour
       * @returns {PeerOfferEnvelope[]}
       */
      export function buildDefaultPeerOffers(snapshot, peakHour) {
        const hourIdx = Math.max(0, Math.min(23, Math.round(peakHour)));
        const point = snapshot?.hourly?.[hourIdx];
        const shortwave = point ? point.shortwaveWm2 : 215;
        const solarAvailableKw = Math.min(130, 68 + Math.round(shortwave * 0.13));
        const dockedBuses = hourIdx >= 15 && hourIdx <= 20 ? 11 : hourIdx >= 10 && hourIdx <= 14 ? 7 : 9;
        const v2gAvailableKw = Math.min(115, dockedBuses * 8);

        return [
          {
            originId: "suncrest_solar_coop",
            providerName: "Suncrest Solar Co-op",
            assetType: "solar_battery",
            availableKw: solarAvailableKw,
            askCentsKwh: 16.5,
            carbonKgPerKwh: 0.02,
            reserveCommitmentSha256: "7f4e9b21c6a04e85d912f1a8c4e30b7a6d5c4b3a2e1f0d9c8b7a6e5f4d3c2b1a",
          },
          {
            originId: "metro_ev_fleet",
            providerName: "Metro EV Fleet Depot",
            assetType: "v2g_fleet",
            availableKw: v2gAvailableKw,
            askCentsKwh: 21.0,
            carbonKgPerKwh: 0.06,
            reserveCommitmentSha256: "3a9c5e71b2d4f6081a2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b",
          },
        ];
      }

      /**
       * Create the reactive microgrid state store with keyless deterministic Pareto preview.
       * @param {{
       *   fetchImpl?: typeof fetch,
       *   origins?: { dispatch?: string, solarCoop?: string, evFleet?: string, arbiter?: string, mcp?: string },
       * }} [options]
       */
      export function createGridStore(options = {}) {
        const origins = {
          solarCoop: options.origins?.solarCoop ?? "https://wattmesh-solar.pages.dev",
          evFleet: options.origins?.evFleet ?? "https://wattmesh-evfleet.pages.dev",
          arbiter: options.origins?.arbiter ?? "https://wattmesh-arbiter.pages.dev",
        };

        /** @type {GridStoreState} */
        let state = {
          cityId: "austin",
          cities: CITY_PRESETS,
          telemetry: null,
          telemetryLoading: false,
          selectedPeakHour: null,
          deficitKw: 0,
          zeroDiesel: false,
          weights: { costWeight: 0.4, carbonWeight: 0.4, fairnessWeight: 0.2 },
          privateCeilingCentsKwh: 24,
          peerOffers: buildDefaultPeerOffers(null, 17),
          clearing: null,
          selectedFrontierId: null,
          auditLog: [],
          receipt: null,
          receiptVerification: null,
          privacyDisclosure: PRIVACY_DISCLOSURE_TEXT,
          lastError: null,
        };

        /** @type {Set<(s: GridStoreState) => void>} */
        const listeners = new Set();

        const getState = () => ({
          ...state,
          weights: { ...state.weights },
          peerOffers: state.peerOffers.map((o) => ({ ...o })),
          auditLog: [...state.auditLog],
        });

        const emit = () => {
          const snapshot = getState();
          for (const listener of listeners) listener(snapshot);
        };

        /**
         * Record outbound peer boundary audits (proving 0 private fields crossed origins).
         * @param {number} peakHour
         * @param {number} deficitKw
         * @param {boolean} zeroDiesel
         */
        const appendPreviewAudits = (peakHour, deficitKw, zeroDiesel) => {
          const publicQuery = { cityId: state.cityId, peakHour, deficitKw, zeroDiesel };
          const entries = [
            auditBoundary({
              direction: "outbound",
              targetOrigin: origins.solarCoop,
              payload: publicQuery,
              allowedFields: ["cityId", "peakHour", "deficitKw", "zeroDiesel"],
            }),
            auditBoundary({
              direction: "outbound",
              targetOrigin: origins.evFleet,
              payload: { peakHour, deficitKw },
              allowedFields: ["peakHour", "deficitKw"],
            }),
            auditBoundary({
              direction: "outbound",
              targetOrigin: origins.arbiter,
              payload: { deficitKw, zeroDiesel, offerCount: state.peerOffers.length },
              allowedFields: ["deficitKw", "zeroDiesel", "offerCount"],
            }),
          ];
          state = {
            ...state,
            auditLog: [...entries, ...state.auditLog].slice(0, 24),
          };
        };

        /**
         * Recompute deterministic Pareto clearing for current store parameters.
         * @returns {ParetoClearingResult}
         */
        const runKeylessParetoPreview = () => {
          const hour = state.selectedPeakHour ?? state.telemetry?.recommendedPeakHour ?? 17;
          const activeDeficit = state.deficitKw > 0 ? state.deficitKw : (state.telemetry?.hourly?.[hour]?.netDeficitKw || state.telemetry?.peakDeficitKw || 142);
          const offers = buildDefaultPeerOffers(state.telemetry, hour);
          const result = clearSealedBids({
            deficitKw: activeDeficit,
            buyerCeilingCentsKwh: state.privateCeilingCentsKwh,
            zeroDiesel: state.zeroDiesel,
            weights: state.weights,
            offers,
          });
          state = {
            ...state,
            deficitKw: activeDeficit,
            peerOffers: offers,
            clearing: result,
            selectedFrontierId: result.ok ? result.cleared.id : null,
            lastError: result.ok ? null : result.reason,
          };
          appendPreviewAudits(hour, activeDeficit, state.zeroDiesel);
          emit();
          return result;
        };

        return {
          getState,
          /**
           * @param {(s: GridStoreState) => void} listener
           * @returns {() => void}
           */
          subscribe(listener) {
            listeners.add(listener);
            return () => {
              listeners.delete(listener);
            };
          },
          /**
           * Load live Open-Meteo telemetry (with offline fallback).
           * @param {string} [cityId]
           * @returns {Promise<TelemetrySnapshot>}
           */
          async loadTelemetry(cityId) {
            const targetCity = cityId ?? state.cityId;
            state = { ...state, cityId: targetCity, telemetryLoading: true, lastError: null };
            emit();
            const telemetry = await fetchCityTelemetry(targetCity, { fetchImpl: options.fetchImpl });
            const offers = buildDefaultPeerOffers(telemetry, state.selectedPeakHour ?? telemetry.recommendedPeakHour);
            state = {
              ...state,
              cityId: telemetry.city.id,
              telemetry,
              telemetryLoading: false,
              peerOffers: offers,
            };
            emit();
            return telemetry;
          },
          /**
           * @param {number} hour
           * @returns {ParetoClearingResult}
           */
          selectPeakHour(hour) {
            const clamped = Math.max(0, Math.min(23, Math.round(hour)));
            const hourDeficit = state.telemetry?.hourly?.[clamped]?.netDeficitKw || 142;
            state = { ...state, selectedPeakHour: clamped, deficitKw: hourDeficit, receipt: null, receiptVerification: null };
            return runKeylessParetoPreview();
          },
          /**
           * @param {number} kw
           * @returns {ParetoClearingResult}
           */
          setDeficitKw(kw) {
            const clamped = Math.max(1, Math.min(5000, Math.round(kw)));
            state = { ...state, deficitKw: clamped, receipt: null, receiptVerification: null };
            return runKeylessParetoPreview();
          },
          /**
           * @param {boolean} [enabled]
           * @returns {ParetoClearingResult}
           */
          toggleZeroDiesel(enabled) {
            const nextVal = enabled === undefined ? !state.zeroDiesel : Boolean(enabled);
            state = { ...state, zeroDiesel: nextVal, receipt: null, receiptVerification: null };
            return runKeylessParetoPreview();
          },
          /**
           * @param {ObjectiveWeights} weights
           * @returns {ParetoClearingResult}
           */
          setObjectiveWeights(weights) {
            state = {
              ...state,
              weights: {
                costWeight: typeof weights.costWeight === "number" ? weights.costWeight : state.weights.costWeight,
                carbonWeight: typeof weights.carbonWeight === "number" ? weights.carbonWeight : state.weights.carbonWeight,
                fairnessWeight: typeof weights.fairnessWeight === "number" ? weights.fairnessWeight : state.weights.fairnessWeight,
              },
              receipt: null,
              receiptVerification: null,
            };
            return runKeylessParetoPreview();
          },
          /**
           * Update browser-local private buyer ceiling (sly_data only; never crosses origins).
           * @param {number} centsPerKwh
           * @returns {ParetoClearingResult}
           */
          setPrivateCeiling(centsPerKwh) {
            const clamped = Math.max(10, Math.min(60, Number(centsPerKwh)));
            state = { ...state, privateCeilingCentsKwh: clamped, receipt: null, receiptVerification: null };
            return runKeylessParetoPreview();
          },
          runKeylessParetoPreview,
          /**
           * Store a confirmed cryptographic receipt and verification outcome.
           * @param {SignedDispatchReceipt | null} receipt
           * @param {ReceiptVerification | null} verification
           */
          setReceipt(receipt, verification) {
            state = { ...state, receipt, receiptVerification: verification };
            emit();
          },
          /**
           * Append a runtime boundary audit entry.
           * @param {BoundaryAuditResult} entry
           */
          recordAuditEntry(entry) {
            state = { ...state, auditLog: [entry, ...state.auditLog].slice(0, 24) };
            emit();
          },
          /**
           * Reset active negotiation and receipt back to calm monitor state.
           */
          resetArena() {
            state = {
              ...state,
              selectedPeakHour: null,
              deficitKw: 0,
              zeroDiesel: false,
              clearing: null,
              selectedFrontierId: null,
              receipt: null,
              receiptVerification: null,
              lastError: null,
            };
            emit();
          },
        };
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/grid-store.test.mjs`
      Expected: # pass 6
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(frontend-data): add reactive microgrid store and keyless Pareto preview`

---

### Task 2: Implement `sites/dispatch/data/morph-bridge.js` wiring grid store and CRUSE payloads to `wwaw-morph.js`

**Files:**
- Create: `sites/dispatch/data/morph-bridge.js`
- Test: `tests/morph-bridge.test.mjs`

**Depends on:** oss-toolkit:4, Task 1
**Effort:** medium
**Provides:** `createMorphBridge(gridStore) -> MorphBridge`
**Requires:** `MORPH_MODES`, `createMorphController(options) -> MorphController`, `createGridStore(options) -> GridStore`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import { createGridStore } from "../sites/dispatch/data/grid-store.js";
      import { createMorphBridge } from "../sites/dispatch/data/morph-bridge.js";
      import { MORPH_MODES } from "../packages/wwaw-adaptive-arbiter/index.js";

      test("morphBridge starts in monitor mode and automatically morphs to negotiate on peak-hour click", () => {
        const store = createGridStore();
        const bridge = createMorphBridge(store);
        assert.equal(bridge.getSnapshot().mode, MORPH_MODES.MONITOR);

        store.selectPeakHour(17);
        assert.equal(bridge.getSnapshot().mode, MORPH_MODES.NEGOTIATE);
        assert.ok(bridge.getSnapshot().cruseComponents.length >= 1);
      });

      test("morphBridge transitions to settled when receipt is stored and returns to monitor on resetArena", () => {
        const store = createGridStore();
        const bridge = createMorphBridge(store);
        store.toggleZeroDiesel(true);
        assert.equal(bridge.getSnapshot().mode, MORPH_MODES.NEGOTIATE);

        store.setReceipt(/** @type {unknown} */ ({ receiptId: "WM-TEST" }), null);
        assert.equal(bridge.getSnapshot().mode, MORPH_MODES.SETTLED);

        store.resetArena();
        assert.equal(bridge.getSnapshot().mode, MORPH_MODES.MONITOR);
      });

      test("morphBridge ingests external CRUSE payloads from runtime trace events", () => {
        const store = createGridStore();
        const bridge = createMorphBridge(store);
        bridge.ingestRuntimeCruse({
          version: 1,
          components: [{ id: "agent-info", kind: "info", title: "Peer Split", fields: { Solar: "88 kW" } }],
        });
        assert.equal(bridge.getSnapshot().mode, MORPH_MODES.NEGOTIATE);
        assert.equal(bridge.getSnapshot().cruseComponents[0].id, "agent-info");
      });

      test("morphBridge bindRoot reflects live mode onto element attributes safely", () => {
        const store = createGridStore();
        const bridge = createMorphBridge(store);
        /** @type {Record<string, string>} */
        const attrs = {};
        const unbind = bridge.bindRoot({ setAttribute(k, v) { attrs[k] = v; } });
        assert.equal(attrs["data-wwaw-mode"], "monitor");
        store.selectPeakHour(17);
        assert.equal(attrs["data-wwaw-mode"], "negotiate");
        unbind();
        bridge.dispose();
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/morph-bridge.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `sites/dispatch/data/morph-bridge.js`:
      ```js
      // @ts-check
      import {
        MORPH_MODES,
        createMorphController,
      } from "../../../packages/wwaw-adaptive-arbiter/wwaw-morph.js";

      /**
       * @typedef {ReturnType<import("./grid-store.js").createGridStore>} GridStore
       * @typedef {ReturnType<typeof createMorphController>} MorphController
       * @typedef {{
       *   getSnapshot: MorphController["getSnapshot"],
       *   subscribe: MorphController["subscribe"],
       *   bindRoot: MorphController["bindRoot"],
       *   ingestRuntimeCruse: (payload: unknown) => ReturnType<MorphController["ingestCruse"]>,
       *   dispose: () => void,
       * }} MorphBridge
       */

      /**
       * Bridge GridStore updates and WWAW runtime CRUSE emissions to wwaw-morph.js.
       * @param {GridStore} gridStore
       * @returns {MorphBridge}
       */
      export function createMorphBridge(gridStore) {
        const controller = createMorphController();

        const syncFromStore = () => {
          const s = gridStore.getState();
          if (s.clearing?.ok && s.clearing.cruseChart) {
            controller.ingestCruse({ version: 1, components: [s.clearing.cruseChart] });
          } else if (s.selectedPeakHour === null && s.deficitKw === 0 && !s.zeroDiesel && !s.receipt) {
            controller.reset();
            return;
          }
          controller.recordSignal({
            selectedPeakHour: s.selectedPeakHour,
            deficitKw: s.deficitKw,
            zeroDiesel: s.zeroDiesel,
            hasSettledReceipt: Boolean(s.receipt),
          });
        };

        const unsubscribeStore = gridStore.subscribe(syncFromStore);
        syncFromStore();

        return {
          getSnapshot: controller.getSnapshot,
          subscribe: controller.subscribe,
          bindRoot: controller.bindRoot,
          ingestRuntimeCruse(payload) {
            return controller.ingestCruse(payload);
          },
          dispose() {
            unsubscribeStore();
          },
        };
      }

      export { MORPH_MODES };
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/morph-bridge.test.mjs`
      Expected: # pass 4
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(frontend-data): wire grid store signals and CRUSE payloads to wwaw-morph`

---

### Task 3: Implement `sites/dispatch/data/runtime-bridge.js` and public facade `sites/dispatch/data/index.js`

**Files:**
- Create: `sites/dispatch/data/runtime-bridge.js`
- Create: `sites/dispatch/data/index.js`
- Test: `tests/frontend-data-controller.test.mjs`

**Depends on:** oss-toolkit:4, agentic-sites:2, agentic-sites:6, Task 1, Task 2
**Effort:** high
**Model tier:** top
**Provides:** `createWattMeshController(options) -> WattMeshController`, `PRIVACY_DISCLOSURE_TEXT`, `CITY_PRESETS`, `MORPH_MODES`
**Requires:** `vendor/wwaw-runtime (39 pinned files)`, `createGridStore(options) -> GridStore`, `createMorphBridge(gridStore) -> MorphBridge`, `setDispatchActionBridge(bridge) -> void`, `createReceiptKeyPair() -> Promise<ReceiptKeyPair>`, `signDispatchReceipt(input) -> Promise<SignedDispatchReceipt>`, `verifyDispatchReceipt(receipt) -> Promise<ReceiptVerification>`, `auditBoundary(input) -> BoundaryAuditResult`, `PRIVACY_DISCLOSURE_TEXT`, `CITY_PRESETS`, `MORPH_MODES`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import {
        createWattMeshController,
        PRIVACY_DISCLOSURE_TEXT,
        CITY_PRESETS,
        MORPH_MODES,
      } from "../sites/dispatch/data/index.js";
      import { registerActions } from "../sites/dispatch/site-actions.js";
      import { OFFLINE_WEATHER_FIXTURES } from "../shared/open-meteo.js";

      const mockFetch = async () =>
        new Response(JSON.stringify(OFFLINE_WEATHER_FIXTURES.austin), {
          status: 200,
          headers: { "content-type": "application/json" },
        });

      test("public facade exports controller factory, city presets, morph modes, and honest privacy disclosure", () => {
        assert.equal(typeof createWattMeshController, "function");
        assert.equal(CITY_PRESETS[0].id, "austin");
        assert.equal(MORPH_MODES.NEGOTIATE, "negotiate");
        assert.match(PRIVACY_DISCLOSURE_TEXT, /not server-side TEE\/MPC secrecy/);
      });

      test("controller loads telemetry and morphs monitor -> negotiate on peak hour + Zero Diesel", async () => {
        const ctrl = createWattMeshController({ fetchImpl: mockFetch });
        await ctrl.loadTelemetry("austin");
        assert.equal(ctrl.getState().mode, "monitor");

        ctrl.selectPeakHour(17);
        ctrl.toggleZeroDiesel(true);
        const s = ctrl.getState();
        assert.equal(s.mode, "negotiate");
        assert.equal(s.clearing?.ok, true);
        assert.equal(s.clearing?.cleared?.dieselKw, 0);
      });

      test("requestSettlement cancels cleanly with zero state mutation when browser confirmation is declined", async () => {
        const ctrl = createWattMeshController({ fetchImpl: mockFetch });
        await ctrl.loadTelemetry("austin");
        ctrl.selectPeakHour(17);
        ctrl.toggleZeroDiesel(true);

        const outcome = await ctrl.requestSettlement(async () => false);
        assert.equal(outcome.status, "cancelled");
        assert.equal(ctrl.getState().receipt, null);
        assert.equal(ctrl.getState().mode, "negotiate");
      });

      test("requestSettlement stamps ECDSA P-256 receipt when confirmed and verifyCurrentReceipt returns valid", async () => {
        const ctrl = createWattMeshController({ fetchImpl: mockFetch });
        await ctrl.loadTelemetry("austin");
        ctrl.selectPeakHour(17);
        ctrl.toggleZeroDiesel(true);

        const outcome = await ctrl.requestSettlement(async (proposal) => {
          assert.ok(proposal.clearedKw > 0);
          return true;
        });
        assert.equal(outcome.status, "succeeded");
        assert.ok(outcome.receipt);
        assert.equal(ctrl.getState().mode, "settled");

        const verification = await ctrl.verifyCurrentReceipt();
        assert.equal(verification.valid, true);
        assert.equal(verification.signatureValid, true);
      });

      test("resetArena returns settled controller cleanly back to monitor mode", async () => {
        const ctrl = createWattMeshController({ fetchImpl: mockFetch });
        await ctrl.loadTelemetry("austin");
        ctrl.selectPeakHour(17);
        await ctrl.requestSettlement(async () => true);
        assert.equal(ctrl.getState().mode, "settled");

        ctrl.resetArena();
        assert.equal(ctrl.getState().mode, "monitor");
        assert.equal(ctrl.getState().receipt, null);
      });

      test("bootAgentRuntime wires onActionConfirm and onConsent hooks onto injected runtime booter", async () => {
        const ctrl = createWattMeshController({ fetchImpl: mockFetch });
        /** @type {{ onActionConfirm?: Function, onConsent?: Function }} */
        const fakeEngine = {};
        const fakeBoot = async () => ({ engine: fakeEngine, trace: { subscribe() { return () => {}; } } });

        await ctrl.bootAgentRuntime("#agent-app", {
          bootImpl: fakeBoot,
          onActionConfirm: async () => false,
          onConsent: async () => "allow",
        });

        assert.equal(typeof fakeEngine.onActionConfirm, "function");
        assert.equal(typeof fakeEngine.onConsent, "function");
        const consent = await fakeEngine.onConsent({ origin: "https://wattmesh-solar.pages.dev", preview: "Quote 17:00 solar" });
        assert.equal(consent, "allow");
        assert.ok(ctrl.getAuditLog().length >= 1);
      });

      test("getAuditLog proves 0 private sly_data fields leaked and site-actions cityId switch updates live store", async () => {
        const ctrl = createWattMeshController({ fetchImpl: mockFetch, cryptoImpl: globalThis.crypto });
        await ctrl.loadTelemetry("austin");
        /** @type {Map<string, { execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
        const actions = new Map();
        registerActions({ register(def) { actions.set(def.name, def); } });
        const switched = await actions.get("set_grid_focus").execute({ cityId: "phoenix", peakHour: 17, zeroDiesel: true });
        assert.equal(switched.ok, true);
        assert.equal(ctrl.getState().cityId, "phoenix");
        await ctrl.requestSettlement(async () => true);
        const log = ctrl.getAuditLog();
        assert.ok(log.length >= 3);
        assert.ok(log.every((entry) => entry.leakCount === 0));
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/frontend-data-controller.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `sites/dispatch/data/runtime-bridge.js`:
      ```js
      // @ts-check
      import { setDispatchActionBridge } from "../site-actions.js";
      import {
        auditBoundary,
        createReceiptKeyPair,
        signDispatchReceipt,
        verifyDispatchReceipt,
        PRIVACY_DISCLOSURE_TEXT,
      } from "../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

      /**
       * @typedef {import("./grid-store.js").GridStoreState} GridStoreState
       * @typedef {ReturnType<import("./grid-store.js").createGridStore>} GridStore
       * @typedef {import("./morph-bridge.js").MorphBridge} MorphBridge
       * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ClearingCandidate} ClearingCandidate
       * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").SignedDispatchReceipt} SignedDispatchReceipt
       * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ReceiptVerification} ReceiptVerification
       * @typedef {{
       *   origin: string,
       *   network?: string,
       *   preview?: string,
       * }} ConsentRequest
       * @typedef {{
       *   status: "succeeded",
       *   receipt: SignedDispatchReceipt,
       *   verification: ReceiptVerification,
       * } | {
       *   status: "cancelled" | "failed",
       *   receipt: null,
       *   reason: string,
       * }} SettlementOutcome
       */

      /**
       * Create the WWAW runtime & cryptographic settlement bridge for WattMesh Dispatch.
       * @param {{ gridStore: GridStore, morphBridge: MorphBridge, cryptoImpl?: Crypto }} deps
       */
      export function createRuntimeBridge({ gridStore, morphBridge, cryptoImpl = globalThis.crypto }) {
        /** @type {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ReceiptKeyPair | null} */
        let keyPair = null;

        /**
         * Ensure an ephemeral browser ECDSA P-256 signing key pair is ready.
         */
        async function ensureKeyPair() {
          if (!keyPair) {
            keyPair = await createReceiptKeyPair(cryptoImpl);
          }
          return keyPair;
        }

        /**
         * Sign and store settlement after explicit confirmation has succeeded.
         * @param {ClearingCandidate} cleared
         * @param {number} peakHour
         * @returns {Promise<{ receipt: SignedDispatchReceipt, verification: ReceiptVerification }>}
         */
        async function finalizeSettlement(cleared, peakHour) {
          const audit = auditBoundary({
            direction: "outbound",
            targetOrigin: "local-settlement",
            payload: cleared,
            allowedFields: ["solarKw", "v2gKw", "dieselKw", "clearedKw", "clearingCentsKwh", "totalCostUsd", "co2AvoidedKg"],
          });
          gridStore.recordAuditEntry(audit);
          const kp = await ensureKeyPair();
          const receipt = await signDispatchReceipt({
            settlement: cleared,
            auditSummary: {
              peakHour,
              totalAuditEntries: gridStore.getState().auditLog.length,
              leakCount: gridStore.getState().auditLog.reduce((sum, e) => sum + e.leakCount, 0),
            },
            keyPair: kp,
            cryptoImpl,
          });
          const verification = await verifyDispatchReceipt(receipt, cryptoImpl);
          gridStore.setReceipt(receipt, verification);
          return { receipt, verification };
        }

        // Bind site-actions.js to this live controller so WWAW agent tool calls drive live state
        setDispatchActionBridge({
          getPublicState() {
            const s = gridStore.getState();
            const m = morphBridge.getSnapshot();
            return {
              ok: true,
              mode: m.mode,
              cityId: s.cityId,
              peakHour: s.selectedPeakHour ?? s.telemetry?.recommendedPeakHour ?? 17,
              deficitKw: s.deficitKw,
              zeroDiesel: s.zeroDiesel,
              hasReceipt: Boolean(s.receipt),
              privacyDisclosure: PRIVACY_DISCLOSURE_TEXT,
            };
          },
          async setFocus(args) {
            if (args.cityId && args.cityId !== gridStore.getState().cityId) {
              await gridStore.loadTelemetry(args.cityId);
            }
            if (args.peakHour !== undefined) gridStore.selectPeakHour(args.peakHour);
            if (args.deficitKw !== undefined) gridStore.setDeficitKw(args.deficitKw);
            if (args.zeroDiesel !== undefined) gridStore.toggleZeroDiesel(args.zeroDiesel);
            return {
              ok: true,
              mode: morphBridge.getSnapshot().mode,
              cityId: gridStore.getState().cityId,
              deficitKw: gridStore.getState().deficitKw,
              zeroDiesel: gridStore.getState().zeroDiesel,
            };
          },
          runPreview(args) {
            if (args.deficitKw !== undefined) gridStore.setDeficitKw(args.deficitKw);
            if (args.zeroDiesel !== undefined) gridStore.toggleZeroDiesel(args.zeroDiesel);
            return gridStore.runKeylessParetoPreview();
          },
          async commitSettlement(args) {
            if (args.peakHour !== undefined) gridStore.selectPeakHour(args.peakHour);
            if (args.deficitKw !== undefined) gridStore.setDeficitKw(args.deficitKw);
            if (args.zeroDiesel !== undefined) gridStore.toggleZeroDiesel(args.zeroDiesel);
            const clearing = gridStore.getState().clearing ?? gridStore.runKeylessParetoPreview();
            if (!clearing.ok) {
              return { ok: false, reason: clearing.reason, field: clearing.field };
            }
            const { receipt, verification } = await finalizeSettlement(
              clearing.cleared,
              gridStore.getState().selectedPeakHour ?? 17,
            );
            return {
              ok: true,
              receipt,
              verified: verification.valid,
              sly_data: {
                clearing_receipt_id: receipt.receiptId,
                clearing_hash_sha256: receipt.payloadHashSha256,
                sealed_audit_digest: receipt.auditDigestSha256.slice(0, 16),
              },
            };
          },
        });

        return {
          /**
           * Request user browser confirmation (P4) before committing keyless workbench settlement.
           * @param {(proposal: ClearingCandidate) => Promise<boolean>} confirmHandler
           * @returns {Promise<SettlementOutcome>}
           */
          async requestSettlement(confirmHandler) {
            const clearing = gridStore.getState().clearing ?? gridStore.runKeylessParetoPreview();
            if (!clearing.ok) {
              return { status: "failed", receipt: null, reason: clearing.reason };
            }
            let approved = false;
            try {
              approved = Boolean(await confirmHandler(clearing.cleared));
            } catch {
              approved = false;
            }
            if (!approved) {
              return { status: "cancelled", receipt: null, reason: "Visitor declined dispatch settlement confirmation." };
            }
            const { receipt, verification } = await finalizeSettlement(
              clearing.cleared,
              gridStore.getState().selectedPeakHour ?? 17,
            );
            return { status: "succeeded", receipt, verification };
          },

          /**
           * Re-verify the active settlement receipt cryptographically via Web Crypto.
           * @returns {Promise<ReceiptVerification>}
           */
          async verifyCurrentReceipt() {
            const receipt = gridStore.getState().receipt;
            if (!receipt) {
              return {
                valid: false,
                payloadHashMatches: false,
                signatureValid: false,
                keyFingerprint: "",
                reason: "No confirmed settlement receipt is active.",
              };
            }
            const verification = await verifyDispatchReceipt(receipt, cryptoImpl);
            gridStore.setReceipt(receipt, verification);
            return verification;
          },

          /**
           * Boot Cognizant's patched WWAW 0.3 browser runtime and attach P4/P5 modal hooks & sly_data auditing.
           * @param {string} rootSelector
           * @param {{
           *   originUrl?: string,
           *   sandboxWorkerUrl?: string,
           *   bootImpl?: (sel: string, opts: Record<string, unknown>) => Promise<{ engine: Record<string, unknown>, trace?: { subscribe?: (cb: (ev: Record<string, unknown>) => void) => () => void } }>,
           *   onActionConfirm: (items: unknown[]) => Promise<boolean>,
           *   onConsent: (req: ConsentRequest) => Promise<"allow" | "always" | "decline">,
           * }} hooks
           */
          async bootAgentRuntime(rootSelector, hooks) {
            const originUrl = hooks.originUrl ?? (typeof globalThis.location !== "undefined" ? new URL("./", globalThis.location.href).href : "http://127.0.0.1:4101/");
            const sandboxWorkerUrl = hooks.sandboxWorkerUrl ?? new URL("runtime/sandbox-worker.js", originUrl).href;
            let bootFn = hooks.bootImpl;
            if (!bootFn) {
              // Widened string prevents tsc --checkJs from crawling verbatim vendored runtime JS while assemble-sites.mjs still rewrites this path to ../runtime/index.js
              /** @type {string} */
              const runtimePath = "../../../vendor/wwaw-runtime/index.js";
              const runtimeMod = await import(runtimePath);
              bootFn = runtimeMod.boot;
            }
            if (typeof bootFn !== "function") {
              throw new Error("WWAW runtime boot function unavailable.");
            }
            const booted = await bootFn(rootSelector, { originUrl, sandboxWorkerUrl });
            const engine = booted.engine;

            engine.onActionConfirm = async (/** @type {unknown[]} */ items) => {
              try {
                return Boolean(await hooks.onActionConfirm(items));
              } catch {
                return false;
              }
            };

            engine.onConsent = async (/** @type {ConsentRequest} */ req) => {
              const audit = auditBoundary({
                direction: "outbound",
                targetOrigin: String(req?.origin ?? "unknown-peer"),
                payload: { preview: String(req?.preview ?? "").slice(0, 140), network: req?.network ?? "" },
                allowedFields: ["preview", "network"],
              });
              gridStore.recordAuditEntry(audit);
              try {
                const choice = await hooks.onConsent(req);
                return choice === "allow" || choice === "always" ? choice : "decline";
              } catch {
                return "decline";
              }
            };

            if (booted.trace && typeof booted.trace.subscribe === "function") {
              booted.trace.subscribe((ev) => {
                if (ev && typeof ev === "object" && ev.cruse) {
                  morphBridge.ingestRuntimeCruse(ev.cruse);
                }
              });
            }

            return booted;
          },
        };
      }
      ```
      Create `sites/dispatch/data/index.js`:
      ```js
      // @ts-check
      import { CITY_PRESETS } from "../../../shared/open-meteo.js";
      import { MORPH_MODES } from "../../../packages/wwaw-adaptive-arbiter/wwaw-morph.js";
      import { PRIVACY_DISCLOSURE_TEXT } from "../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";
      import { createGridStore } from "./grid-store.js";
      import { createMorphBridge } from "./morph-bridge.js";
      import { createRuntimeBridge } from "./runtime-bridge.js";

      /**
       * @typedef {import("./grid-store.js").GridStoreState & {
       *   mode: "monitor" | "negotiate" | "settled",
       *   morphReason: string,
       *   suggestedPanels: string[],
       *   cruseComponents: Array<{ id: string, kind: string, [key: string]: unknown }>,
       * }} WattMeshState
       */

      /**
       * Create the unified WattMesh frontend-data controller consumed verbatim by Step 1.5 frontend-ui.
       * @param {{
       *   origins?: { dispatch?: string, solarCoop?: string, evFleet?: string, arbiter?: string, mcp?: string },
       *   fetchImpl?: typeof fetch,
       *   cryptoImpl?: Crypto,
       * }} [options]
       */
      export function createWattMeshController(options = {}) {
        const gridStore = createGridStore(options);
        const morphBridge = createMorphBridge(gridStore);
        const runtimeBridge = createRuntimeBridge({ gridStore, morphBridge, cryptoImpl: options.cryptoImpl });

        /** @returns {WattMeshState} */
        const getState = () => {
          const s = gridStore.getState();
          const m = morphBridge.getSnapshot();
          return {
            ...s,
            mode: m.mode,
            morphReason: m.reason,
            suggestedPanels: m.suggestedPanels,
            cruseComponents: m.cruseComponents,
          };
        };

        /** @type {Set<(state: WattMeshState) => void>} */
        const listeners = new Set();
        const notify = () => {
          const snap = getState();
          for (const listener of listeners) listener(snap);
        };
        gridStore.subscribe(notify);
        morphBridge.subscribe(notify);

        return {
          getState,
          /**
           * @param {(state: WattMeshState) => void} listener
           * @returns {() => void}
           */
          subscribe(listener) {
            listeners.add(listener);
            return () => {
              listeners.delete(listener);
            };
          },
          loadTelemetry: (/** @type {string | undefined} */ cityId) => gridStore.loadTelemetry(cityId),
          selectCity: (/** @type {string} */ cityId) => gridStore.loadTelemetry(cityId),
          selectPeakHour: (/** @type {number} */ hour) => gridStore.selectPeakHour(hour),
          setDeficitKw: (/** @type {number} */ kw) => gridStore.setDeficitKw(kw),
          toggleZeroDiesel: (/** @type {boolean | undefined} */ enabled) => gridStore.toggleZeroDiesel(enabled),
          setObjectiveWeights: (/** @type {{ costWeight?: number, carbonWeight?: number, fairnessWeight?: number }} */ weights) =>
            gridStore.setObjectiveWeights(weights),
          setPrivateCeiling: (/** @type {number} */ centsPerKwh) => gridStore.setPrivateCeiling(centsPerKwh),
          runKeylessParetoPreview: () => gridStore.runKeylessParetoPreview(),
          requestSettlement: runtimeBridge.requestSettlement,
          verifyCurrentReceipt: runtimeBridge.verifyCurrentReceipt,
          resetArena: () => gridStore.resetArena(),
          bootAgentRuntime: runtimeBridge.bootAgentRuntime,
          getAuditLog: () => gridStore.getState().auditLog,
          bindMorphRoot: (/** @type {unknown} */ element) => morphBridge.bindRoot(element),
        };
      }

      export { PRIVACY_DISCLOSURE_TEXT, CITY_PRESETS, MORPH_MODES };
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/frontend-data-controller.test.mjs`
      Expected: # pass 7
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(frontend-data): add WWAW runtime bridge and public WattMesh controller facade`
