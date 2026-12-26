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
