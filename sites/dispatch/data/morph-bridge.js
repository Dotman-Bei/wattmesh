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
