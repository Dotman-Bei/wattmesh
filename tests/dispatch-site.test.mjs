import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerActions, setDispatchActionBridge } from "../sites/dispatch/site-actions.js";
import { registerActions as registerBridge } from "../sites/dispatch/bridge/bridge-actions.js";
import { verifyDispatchReceipt } from "../packages/wwaw-adaptive-arbiter/index.js";

test("wattmesh_dispatch network has 4 agents, 3 peer links, strict N11 sly_data, and fits prompt budgets", () => {
  const manifest = JSON.parse(fs.readFileSync("sites/dispatch/agent-manifest.template.json", "utf8"));
  const net = JSON.parse(fs.readFileSync("sites/dispatch/wattmesh_dispatch.network.template.json", "utf8"));
  assert.equal(manifest.networks[0].name, "wattmesh_dispatch");
  assert.equal(manifest.networks[0].front_man, "grid_coordinator");
  assert.equal(manifest.allowed_peers.length, 3);
  const llmAgents = net.tools.filter((t) => typeof t.instructions === "string");
  assert.equal(llmAgents.length, 4);
  for (const a of llmAgents) {
    assert.ok(a.instructions.length < 3500, `Instructions too long for ${a.name}`);
    if (a.allow) {
      for (const dir of ["to_downstream", "to_upstream", "from_downstream"]) {
        const rule = a.allow[dir]?.sly_data;
        if (rule !== undefined) {
          assert.notEqual(rule, true);
          assert.notEqual(rule, "*");
        }
      }
    }
  }
  const negotiator = net.tools.find((t) => t.name === "mandate_negotiator");
  assert.equal(negotiator.allow.to_downstream.sly_data, false);
  assert.ok(negotiator.tools.includes("{{SOLAR_URL}}/suncrest_solar_coop"));
  assert.ok(negotiator.tools.includes("{{EVFLEET_URL}}/metro_ev_fleet"));
  assert.ok(negotiator.tools.includes("{{ARBITER_URL}}/cleargrid_arbiter"));
});

test("dispatch site-actions registers 5 actions with commit_dispatch_settlement marked irreversible", () => {
  /** @type {Array<{ name: string, effect: string, inputSchema: Record<string, unknown> }>} */
  const reg = [];
  registerActions({ register(def) { reg.push(def); } });
  assert.deepEqual(
    reg.map((r) => [r.name, r.effect]),
    [
      ["get_grid_state", "read"],
      ["fetch_live_forecast", "read"],
      ["set_grid_focus", "write"],
      ["run_pareto_preview", "read"],
      ["commit_dispatch_settlement", "irreversible"],
    ],
  );
  // Ensure no disallowed JSON Schema keyword "pattern"
  assert.equal(JSON.stringify(reg).includes('"pattern"'), false);
});

test("dispatch site-actions executes preview and stamps verifiable ECDSA receipt on settlement", async () => {
  setDispatchActionBridge(null);
  /** @type {Map<string, { execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
  const byName = new Map();
  registerActions({ register(def) { byName.set(def.name, def); } });

  const focus = await byName.get("set_grid_focus").execute({ cityId: "austin", peakHour: 17, deficitKw: 142, zeroDiesel: true });
  assert.equal(focus.ok, true);

  const preview = await byName.get("run_pareto_preview").execute({ deficitKw: 142, zeroDiesel: true });
  assert.equal(preview.ok, true);
  assert.equal(preview.cleared.dieselKw, 0);

  const settled = await byName.get("commit_dispatch_settlement").execute({ deficitKw: 142, peakHour: 17, zeroDiesel: true });
  assert.equal(settled.ok, true);
  const verified = await verifyDispatchReceipt(settled.receipt);
  assert.equal(verified.valid, true);
});

test("dispatch site-actions refuses invalid inputs without throwing", async () => {
  /** @type {Map<string, { execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
  const byName = new Map();
  registerActions({ register(def) { byName.set(def.name, def); } });
  const bad = await byName.get("set_grid_focus").execute({ peakHour: 42 });
  assert.equal(bad.ok, false);
  assert.equal(bad.field, "peakHour");
});

test("dispatch bridge-actions exposes read-only get_grid_state across origins", async () => {
  /** @type {Array<{ name: string, availability: string, callerOrigins: string[], execute: () => Promise<Record<string, unknown>> }>} */
  const reg = [];
  registerBridge({ register(def) { reg.push(def); } });
  assert.equal(reg[0].name, "get_grid_state");
  assert.equal(reg[0].availability, "bridge");
  assert.deepEqual(reg[0].callerOrigins, ["*"]);
  const state = await reg[0].execute();
  assert.equal(state.ok, true);
  assert.equal("max_clearing_cents_kwh" in state, false);
});

test("dispatch index.html and console.html include agent-manifest link, light-DOM #agent-app, reference driver mode, and safe #btn-analyze-peak label", () => {
  const idx = fs.readFileSync("sites/dispatch/index.html", "utf8");
  const con = fs.readFileSync("sites/dispatch/console.html", "utf8");
  for (const html of [idx, con]) {
    assert.match(html, /<link rel="agent-manifest" href="\/agent-manifest\.json">/);
    assert.match(html, /id="agent-app"/);
    assert.match(html, /id="btn-analyze-peak"[^>]*>Analyze Peak Window<\/button>/);
    assert.equal(html.includes('data-agent-check="start"'), false);
    assert.equal(/id="btn-analyze-peak"[^>]*>(?:[^<]*)(sign in|log in|connect with|pay|buy|checkout|delete|remove)/i.test(html), false);
  }
});
