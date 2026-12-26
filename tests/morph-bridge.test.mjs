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
