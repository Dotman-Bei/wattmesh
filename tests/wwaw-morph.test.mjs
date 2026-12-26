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
