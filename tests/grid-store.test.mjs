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
