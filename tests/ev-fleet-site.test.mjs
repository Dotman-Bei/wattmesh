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
