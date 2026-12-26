import test from "node:test";
import assert from "node:assert/strict";
import {
  MCP_TOOL_DEFINITIONS,
  estimateDieselOffset,
  handleMcpRequest,
} from "../workers/mcp/src/mcp-handler.js";
import {
  clearSealedBids,
  createReceiptKeyPair,
  signDispatchReceipt,
} from "../packages/wwaw-adaptive-arbiter/index.js";

test("OPTIONS /mcp returns 204 with full CORS headers", async () => {
  const res = await handleMcpRequest(new Request("https://wattmesh-mcp.example/mcp", { method: "OPTIONS" }));
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
  assert.match(res.headers.get("access-control-allow-methods") ?? "", /POST/);
});

test("GET /health returns 200 JSON with CORS * and lists all 3 tools", async () => {
  const res = await handleMcpRequest(new Request("https://wattmesh-mcp.example/health", { method: "GET" }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.deepEqual(body.tools, ["clear_sealed_pareto_bids", "verify_dispatch_receipt", "estimate_diesel_offset"]);
});

test("POST /mcp initialize returns MCP protocol version and tools capability", async () => {
  const res = await handleMcpRequest(new Request("https://wattmesh-mcp.example/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
  }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
  const body = await res.json();
  assert.equal(body.result.protocolVersion, "2025-03-26");
  assert.equal(body.result.serverInfo.name, "wattmesh-cleargrid-mcp");
});

test("POST /mcp tools/list returns 3 public-envelope tools without private sly_data fields", async () => {
  const res = await handleMcpRequest(new Request("https://wattmesh-mcp.example/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
  }));
  const body = await res.json();
  assert.equal(body.result.tools.length, 3);
  assert.equal(MCP_TOOL_DEFINITIONS.length, 3);
  const serialized = JSON.stringify(body.result.tools);
  assert.equal(serialized.includes("max_clearing_cents_kwh"), false);
  assert.equal(serialized.includes("member_reserve_cents_kwh"), false);
});

test("POST /mcp tools/call clear_sealed_pareto_bids clears public sealed offers deterministically", async () => {
  const res = await handleMcpRequest(new Request("https://wattmesh-mcp.example/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "clear_sealed_pareto_bids",
        arguments: {
          deficitKw: 140,
          policyMaxCentsKwh: 28,
          zeroDiesel: true,
          offers: [
            { originId: "suncrest_solar_coop", providerName: "Suncrest Solar Co-op", assetType: "solar_battery", availableKw: 90, askCentsKwh: 16.5, carbonKgPerKwh: 0.02 },
            { originId: "metro_ev_fleet", providerName: "Metro EV Fleet Depot", assetType: "v2g_fleet", availableKw: 80, askCentsKwh: 21.0, carbonKgPerKwh: 0.06 },
          ],
        },
      },
    }),
  }));
  const body = await res.json();
  assert.equal(body.result.isError, false);
  assert.equal(body.result.structuredContent.ok, true);
  assert.equal(body.result.structuredContent.cleared.dieselKw, 0);
});

test("POST /mcp tools/call verify_dispatch_receipt cryptographically verifies ECDSA P-256 receipt", async () => {
  const kp = await createReceiptKeyPair();
  const cleared = clearSealedBids({
    deficitKw: 100,
    policyMaxCentsKwh: 26,
    zeroDiesel: true,
    offers: [
      { originId: "suncrest_solar_coop", providerName: "Suncrest", assetType: "solar_battery", availableKw: 60, askCentsKwh: 16, carbonKgPerKwh: 0.02 },
      { originId: "metro_ev_fleet", providerName: "Metro EV", assetType: "v2g_fleet", availableKw: 60, askCentsKwh: 20, carbonKgPerKwh: 0.05 },
    ],
  }).cleared;
  assert.ok(cleared);
  const receipt = await signDispatchReceipt({ settlement: cleared, auditSummary: { leakCount: 0 }, keyPair: kp });

  const res = await handleMcpRequest(new Request("https://wattmesh-mcp.example/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "verify_dispatch_receipt", arguments: { receipt } },
    }),
  }));
  const body = await res.json();
  assert.equal(body.result.isError, false);
  assert.equal(body.result.structuredContent.valid, true);
});

test("POST /mcp tools/call estimate_diesel_offset calculates avoided CO2 and fuel", async () => {
  const direct = estimateDieselOffset({ shavedKw: 142, durationHours: 1 });
  assert.equal(direct.ok, true);
  assert.ok(direct.co2AvoidedKg > 80);

  const res = await handleMcpRequest(new Request("https://wattmesh-mcp.example/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "estimate_diesel_offset", arguments: { shavedKw: 142, durationHours: 2 } },
    }),
  }));
  const body = await res.json();
  assert.equal(body.result.isError, false);
  assert.equal(body.result.structuredContent.kwhShaved, 284);
});

test("Unknown JSON-RPC method returns -32601 error still carrying Access-Control-Allow-Origin: *", async () => {
  const res = await handleMcpRequest(new Request("https://wattmesh-mcp.example/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 6, method: "unknown/method", params: {} }),
  }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
  const body = await res.json();
  assert.equal(body.error.code, -32601);
});
