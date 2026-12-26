import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { resolveOrigins, assembleSites } from "../scripts/assemble-sites.mjs";

test("resolveOrigins honors WATTMESH_*_URL environment overrides over config/origins.json", () => {
  const origins = resolveOrigins("production", {
    WATTMESH_DISPATCH_URL: "https://custom-dispatch.pages.dev/",
    WATTMESH_SOLAR_URL: "https://custom-solar.pages.dev",
    WATTMESH_MCP_URL: "https://custom-mcp.workers.dev/mcp",
  });
  assert.equal(origins.dispatch, "https://custom-dispatch.pages.dev");
  assert.equal(origins.solarCoop, "https://custom-solar.pages.dev");
  assert.equal(origins.mcp, "https://custom-mcp.workers.dev/mcp");
});

test("assembleSites builds all 4 origins into target outDir with resolved URLs and zero leftover placeholders", async () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-dist-"));
  const summary = await assembleSites({ mode: "production", outDir });
  assert.deepEqual(summary.sites, ["dispatch", "solar-coop", "ev-fleet", "arbiter"]);

  const dispatchManifest = fs.readFileSync(path.join(outDir, "dispatch", "agent-manifest.json"), "utf8");
  const dispatchNet = fs.readFileSync(path.join(outDir, "dispatch", "wattmesh_dispatch.network.json"), "utf8");
  const arbiterNet = fs.readFileSync(path.join(outDir, "arbiter", "cleargrid_arbiter.network.json"), "utf8");
  assert.equal(/\{\{[A-Z_]+\}\}/.test(dispatchManifest + dispatchNet + arbiterNet), false);
  assert.match(arbiterNet, /https:\/\/wattmesh-mcp\.workers\.dev\/mcp/);
});

test("assembleSites generates .well-known/nsdeploy.json, nsdeploy-agent.json, agent-card.json, and agent-mcp.json", async () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-wk-"));
  await assembleSites({ mode: "local", outDir });
  for (const site of ["dispatch", "solar-coop", "ev-fleet", "arbiter"]) {
    assert.ok(fs.existsSync(path.join(outDir, site, ".well-known", "nsdeploy.json")));
    assert.ok(fs.existsSync(path.join(outDir, site, ".well-known", "nsdeploy-agent.json")));
    assert.ok(fs.existsSync(path.join(outDir, site, ".well-known", "agent-card.json")));
    assert.ok(fs.existsSync(path.join(outDir, site, "agent-mcp.json")));
    assert.ok(fs.existsSync(path.join(outDir, site, "runtime", "index.js")));
    assert.ok(fs.existsSync(path.join(outDir, site, "runtime", "sandbox-worker.js")));
  }
});

test("assembleSites handles absent sites/shared/tokens.css gracefully with valid fallback stylesheet", async () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-css-"));
  await assembleSites({ mode: "local", outDir, tokensPath: path.join(outDir, "does-not-exist-tokens.css") });
  const css = fs.readFileSync(path.join(outDir, "dispatch", "tokens.css"), "utf8");
  assert.match(css, /WattMesh fallback tokens/);
});

test("assembleSites rewrites JS module imports so assembled dist files have zero escaping ../../packages or ../../shared paths", async () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-imp-"));
  await assembleSites({ mode: "local", outDir });
  const dispatchActions = fs.readFileSync(path.join(outDir, "dispatch", "site-actions.js"), "utf8");
  const solarBridge = fs.readFileSync(path.join(outDir, "solar-coop", "bridge", "bridge-actions.js"), "utf8");
  assert.equal(dispatchActions.includes("../../packages/"), false);
  assert.equal(dispatchActions.includes("../../shared/"), false);
  assert.equal(solarBridge.includes("../../packages/"), false);
});

test("assembled dist site-actions and bridge-actions modules dynamically import and execute cleanly", async () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-dyn-"));
  await assembleSites({ mode: "local", outDir });
  const solarMod = await import(pathToFileURL(path.join(outDir, "solar-coop", "bridge", "bridge-actions.js")).href);
  const evMod = await import(pathToFileURL(path.join(outDir, "ev-fleet", "bridge", "bridge-actions.js")).href);
  const arbiterMod = await import(pathToFileURL(path.join(outDir, "arbiter", "bridge", "bridge-actions.js")).href);
  const dispatchMod = await import(pathToFileURL(path.join(outDir, "dispatch", "site-actions.js")).href);
  assert.equal(typeof solarMod.registerActions, "function");
  assert.equal(typeof evMod.registerActions, "function");
  assert.equal(typeof arbiterMod.registerActions, "function");
  assert.equal(typeof dispatchMod.registerActions, "function");
});

test("assembled manifests pass static N4/N11/F1 checks across all 4 origins", async () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-chk-"));
  await assembleSites({ mode: "production", outDir });
  for (const [site, netFile] of [
    ["dispatch", "wattmesh_dispatch.network.json"],
    ["solar-coop", "suncrest_solar_coop.network.json"],
    ["ev-fleet", "metro_ev_fleet.network.json"],
    ["arbiter", "cleargrid_arbiter.network.json"],
  ]) {
    const rawNet = fs.readFileSync(path.join(outDir, site, netFile), "utf8");
    assert.equal(/\$\{[A-Z0-9_]+\}/.test(rawNet), false, `Found env placeholder in ${site}`);
    assert.equal(/"sly_data"\s*:\s*(true|"\*")/.test(rawNet), false, `Found N11 wildcard in ${site}`);
    assert.equal(/(sk-|otk_|AIza|Bearer\s+[A-Za-z0-9])/.test(rawNet), false, `Found secret token in ${site}`);
  }
});
