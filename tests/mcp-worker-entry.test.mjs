import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../workers/mcp/src/worker.js";

test("worker default export exposes fetch(request) delegating to handleMcpRequest", async () => {
  assert.equal(typeof worker.fetch, "function");
  const res = await worker.fetch(new Request("https://wattmesh-mcp.example/health"));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.service, "wattmesh-cleargrid-mcp");
});

test("wrangler.toml configures stateless worker with zero secrets or bindings", () => {
  const toml = fs.readFileSync("workers/mcp/wrangler.toml", "utf8");
  assert.match(toml, /name\s*=\s*"wattmesh-mcp"/);
  assert.match(toml, /main\s*=\s*"src\/worker\.js"/);
  assert.equal(/API_KEY|SECRET/i.test(toml), false);
});

test("worker handles CORS preflight for browser MCP clients", async () => {
  const res = await worker.fetch(new Request("https://wattmesh-mcp.example/mcp", { method: "OPTIONS" }));
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
});
