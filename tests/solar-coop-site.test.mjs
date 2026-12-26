import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerActions as registerSite } from "../sites/solar-coop/site-actions.js";
import { registerActions as registerBridge } from "../sites/solar-coop/bridge/bridge-actions.js";
import { auditBoundary } from "../packages/wwaw-adaptive-arbiter/index.js";

test("suncrest_solar_coop manifest and network obey WWAW MVP 0.3 and N11 sly_data rules", () => {
  const manifest = JSON.parse(fs.readFileSync("sites/solar-coop/agent-manifest.template.json", "utf8"));
  const net = JSON.parse(fs.readFileSync("sites/solar-coop/suncrest_solar_coop.network.template.json", "utf8"));
  assert.equal(manifest.networks[0].name, "suncrest_solar_coop");
  assert.equal(manifest.networks[0].front_man, "solar_coop_coordinator");
  assert.deepEqual(manifest.actions.agentTools, ["get_solar_supply_offer"]);
  assert.equal(net.llm_config.model_name, "alibaba/qwen3.8-flash");
  const front = net.tools.find((t) => t.name === "solar_coop_coordinator");
  assert.deepEqual(front.allow.to_upstream.sly_data, ["sealed_audit_digest"]);
  assert.equal(front.allow.to_downstream.sly_data, false);
});

test("solar-coop site-actions registers get_solar_supply_offer and returns public sealed envelope", async () => {
  /** @type {Array<{ name: string, effect: string, execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
  const reg = [];
  registerSite({ register(def) { reg.push(def); } });
  assert.equal(reg.length, 1);
  assert.equal(reg[0].name, "get_solar_supply_offer");
  assert.equal(reg[0].effect, "read");

  const result = await reg[0].execute({ cityId: "austin", peakHour: 17, requestedKw: 90, offlineOnly: true });
  assert.equal(result.ok, true);
  assert.equal(result.originId, "suncrest_solar_coop");
  assert.equal(result.assetType, "solar_battery");
  assert.ok(typeof result.reserveCommitmentSha256 === "string" && result.reserveCommitmentSha256.length === 64);
  assert.equal("member_reserve_cents_kwh" in result, false);
  assert.equal("reserveCentsKwh" in result, false);

  const audit = auditBoundary({
    direction: "inbound",
    targetOrigin: "https://wattmesh-solar.pages.dev",
    payload: result,
    allowedFields: ["ok", "originId", "providerName", "assetType", "availableKw", "askCentsKwh", "carbonKgPerKwh", "reserveCommitmentSha256"],
  });
  assert.equal(audit.leakCount, 0);
});

test("solar-coop site-actions refuses invalid peakHour without throwing", async () => {
  /** @type {Array<{ execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
  const reg = [];
  registerSite({ register(def) { reg.push(def); } });
  const bad = await reg[0].execute({ peakHour: 99, offlineOnly: true });
  assert.equal(bad.ok, false);
  assert.equal(bad.field, "peakHour");
});

test("solar-coop bridge-actions registers read bridge action with callerOrigins ['*']", async () => {
  /** @type {Array<{ name: string, effect: string, availability: string, callerOrigins: string[], execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
  const reg = [];
  registerBridge({ register(def) { reg.push(def); } });
  assert.equal(reg.length, 1);
  assert.equal(reg[0].availability, "bridge");
  assert.deepEqual(reg[0].callerOrigins, ["*"]);
  const out = await reg[0].execute({ cityId: "austin", peakHour: 17, offlineOnly: true });
  assert.equal(out.ok, true);
});

test("solar-coop _headers sets CORS * and worker CSP without framing restriction on bridge", () => {
  const headers = fs.readFileSync("sites/solar-coop/_headers", "utf8");
  assert.match(headers, /\/agent-manifest\.json[\s\S]*Access-Control-Allow-Origin:\s*\*/);
  assert.match(headers, /\/runtime\/sandbox-worker\.js[\s\S]*script-src blob:/);
  assert.equal(/X-Frame-Options/i.test(headers), false);
});
