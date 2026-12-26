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
