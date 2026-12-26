import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerActions as registerSite } from "../sites/arbiter/site-actions.js";
import { registerActions as registerBridge } from "../sites/arbiter/bridge/bridge-actions.js";
import { MCP_TOOL_DEFINITIONS } from "../workers/mcp/src/mcp-handler.js";
import { auditBoundary } from "../packages/wwaw-adaptive-arbiter/index.js";

test("cleargrid_arbiter network binds all 3 MCP tools via {{MCP_URL}} placeholder and strict N11 sly_data", () => {
  const net = JSON.parse(fs.readFileSync("sites/arbiter/cleargrid_arbiter.network.template.json", "utf8"));
  const specialist = net.tools.find((t) => t.name === "pareto_clearing_specialist");
  const mcpEntry = specialist.tools.find((t) => typeof t === "object" && t !== null);
  assert.equal(mcpEntry.url, "{{MCP_URL}}");
  assert.deepEqual(mcpEntry.tools, MCP_TOOL_DEFINITIONS.map((d) => d.name));
  const front = net.tools.find((t) => t.name === "arbiter_coordinator");
  assert.deepEqual(front.allow.to_upstream.sly_data, ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"]);
  assert.equal(front.allow.to_downstream.sly_data, false);
});

test("arbiter evaluate_sealed_clearing computes Pareto optimum deterministically with zero leaks", async () => {
  /** @type {Array<{ name: string, effect: string, execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
  const reg = [];
  registerSite({ register(def) { reg.push(def); } });
  assert.equal(reg[0].name, "evaluate_sealed_clearing");
  assert.equal(reg[0].effect, "read");

  const result = await reg[0].execute({
    deficitKw: 142,
    policyMaxCentsKwh: 26,
    zeroDiesel: true,
    solarAvailableKw: 95,
    solarAskCentsKwh: 16.5,
    v2gAvailableKw: 85,
    v2gAskCentsKwh: 21.0,
  });
  assert.equal(result.ok, true);
  assert.equal(result.arbiterMode, "local-deterministic");
  assert.equal(result.cleared.dieselKw, 0);
  const audit = auditBoundary({
    direction: "inbound",
    targetOrigin: "https://wattmesh-arbiter.pages.dev",
    payload: result,
    allowedFields: ["ok", "arbiterMode", "cleared", "frontier", "cruseChart"],
  });
  assert.equal(audit.leakCount, 0);
});

test("arbiter evaluate_sealed_clearing refuses invalid deficitKw without throwing", async () => {
  /** @type {Array<{ execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
  const reg = [];
  registerSite({ register(def) { reg.push(def); } });
  const bad = await reg[0].execute({ deficitKw: 0 });
  assert.equal(bad.ok, false);
  assert.equal(bad.field, "deficitKw");
});

test("arbiter bridge-actions registers cross-origin read action", async () => {
  /** @type {Array<{ availability: string, callerOrigins: string[], execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
  const reg = [];
  registerBridge({ register(def) { reg.push(def); } });
  assert.equal(reg[0].availability, "bridge");
  assert.deepEqual(reg[0].callerOrigins, ["*"]);
  const out = await reg[0].execute({ deficitKw: 120, zeroDiesel: true, solarAvailableKw: 80, solarAskCentsKwh: 16, v2gAvailableKw: 70, v2gAskCentsKwh: 20 });
  assert.equal(out.ok, true);
});

test("arbiter _headers exposes CORS * on manifests, well-known, and worker CSP", () => {
  const headers = fs.readFileSync("sites/arbiter/_headers", "utf8");
  assert.match(headers, /\/cleargrid_arbiter\.network\.json[\s\S]*Access-Control-Allow-Origin:\s*\*/);
  assert.match(headers, /\/\.well-known\/agent-card\.json[\s\S]*Access-Control-Allow-Origin:\s*\*/);
  assert.equal(/X-Frame-Options/i.test(headers), false);
});
