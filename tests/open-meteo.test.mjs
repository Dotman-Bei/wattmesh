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
