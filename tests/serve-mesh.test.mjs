import test from "node:test";
import assert from "node:assert/strict";
import { startLocalMesh } from "../scripts/serve-mesh.mjs";

test("startLocalMesh serves all 4 origins with _headers CORS * and worker CSP", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    for (const key of ["dispatch", "solarCoop", "evFleet", "arbiter"]) {
      const url = mesh.origins[key];
      const res = await fetch(`${url}/agent-manifest.json`);
      assert.equal(res.status, 200, `${key} manifest failed`);
      assert.equal(res.headers.get("access-control-allow-origin"), "*", `${key} missing CORS *`);
      const workerRes = await fetch(`${url}/runtime/sandbox-worker.js`);
      assert.equal(workerRes.status, 200);
      assert.match(workerRes.headers.get("content-security-policy") ?? "", /script-src blob:/);
      const bridgeRes = await fetch(`${url}/bridge/action-bridge.html`);
      assert.equal(bridgeRes.status, 200);
      assert.equal(bridgeRes.headers.get("x-frame-options"), null);
    }
  } finally {
    await mesh.close();
  }
});

test("startLocalMesh serves live JSON-RPC /mcp endpoint with CORS *", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    const health = await fetch(mesh.origins.mcp.replace(/\/mcp$/, "/health"));
    assert.equal(health.status, 200);
    assert.equal(health.headers.get("access-control-allow-origin"), "*");
    const rpc = await fetch(mesh.origins.mcp, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    });
    assert.equal(rpc.status, 200);
    const json = await rpc.json();
    assert.equal(json.result.tools.length, 3);
  } finally {
    await mesh.close();
  }
});

test("dispatch manifest served by startLocalMesh references live local peer origins", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    const res = await fetch(`${mesh.origins.dispatch}/agent-manifest.json`);
    const manifest = await res.json();
    assert.ok(manifest.allowed_peers.includes(mesh.origins.solarCoop));
    assert.ok(manifest.allowed_peers.includes(mesh.origins.evFleet));
    assert.ok(manifest.allowed_peers.includes(mesh.origins.arbiter));
  } finally {
    await mesh.close();
  }
});

test("startLocalMesh serves dispatch data/index.js with valid JavaScript MIME type", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    const res = await fetch(`${mesh.origins.dispatch}/data/index.js`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", /javascript/);
  } finally {
    await mesh.close();
  }
});
