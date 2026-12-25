# ClearGrid MCP Worker Implementation Plan

**Goal:** Build the stateless, browser-CORS-enabled Cloudflare Worker (`workers/mcp/`) serving JSON-RPC 2.0 MCP tools (`clear_sealed_pareto_bids`, `verify_dispatch_receipt`, `estimate_diesel_offset`) for `ClearGrid Arbiter` and external MCP clients at `$0` free-tier hosting.
**Architecture:** A pure Fetch `Request -> Response` handler (`workers/mcp/src/mcp-handler.js`) imports the zero-dependency clearing and Web Crypto verification engine from `packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js` so it runs identically in Node v22 tests, the local mesh server, and Cloudflare Workers runtime (`workers/mcp/src/worker.js`). Every response (including CORS preflight and JSON-RPC errors) carries `Access-Control-Allow-Origin: *`, and MCP schemas accept only public sealed offer envelopes (never requiring private `sly_data` fields).
**Tech Stack:** Node.js `v22.23.4`, Cloudflare Workers (`wrangler ^4.0.0`, `compatibility_date = "2026-12-01"`), Web Crypto API (`crypto.subtle`), `typescript ^5.7.3` (`checkJs`).
**Source spec:** docs/build/specs/2026-12-25-wattmesh-design.md

---

### Task 1: Implement stateless CORS JSON-RPC 2.0 MCP handler (`mcp-handler.js`)

**Files:**
- Create: `workers/mcp/src/mcp-handler.js`
- Test: `tests/mcp-handler.test.mjs`

**Depends on:** oss-toolkit:3, oss-toolkit:4
**Effort:** high
**Provides:** `MCP_TOOL_DEFINITIONS`, `estimateDieselOffset(params) -> DieselOffsetResult`, `handleMcpRequest(request) -> Promise<Response>`
**Requires:** `packages/wwaw-adaptive-arbiter/index.js`, `DIESEL_KG_CO2_PER_KWH`, `clearSealedBids(input) -> ParetoClearingResult`, `createReceiptKeyPair() -> Promise<ReceiptKeyPair>`, `signDispatchReceipt(input) -> Promise<SignedDispatchReceipt>`, `verifyDispatchReceipt(receipt) -> Promise<ReceiptVerification>`

- [ ] **Step 1: Write the failing test**
      ```js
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
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/mcp-handler.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `workers/mcp/src/mcp-handler.js`:
      ```js
      // @ts-check
      import {
        DIESEL_KG_CO2_PER_KWH,
        clearSealedBids,
        verifyDispatchReceipt,
      } from "../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

      const CORS_HEADERS = Object.freeze({
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "86400",
      });

      const DIESEL_LITERS_PER_KWH = 0.27;

      export const MCP_TOOL_DEFINITIONS = Object.freeze([
        {
          name: "clear_sealed_pareto_bids",
          description:
            "Compute deterministic multi-objective Pareto clearing across public sealed Solar Co-op and EV Fleet offer envelopes. Never requires or accepts private sly_data fields.",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            required: ["deficitKw", "offers"],
            properties: {
              deficitKw: { type: "number", minimum: 1, maximum: 10000, description: "Peak feeder shortfall in kW." },
              policyMaxCentsKwh: { type: "number", minimum: 1, maximum: 100, description: "Optional public tariff ceiling in cents/kWh." },
              zeroDiesel: { type: "boolean", description: "Prioritize 100% clean peak shaving without diesel fallback." },
              weights: {
                type: "object",
                additionalProperties: false,
                properties: {
                  costWeight: { type: "number", minimum: 0, maximum: 1 },
                  carbonWeight: { type: "number", minimum: 0, maximum: 1 },
                  fairnessWeight: { type: "number", minimum: 0, maximum: 1 },
                },
              },
              offers: {
                type: "array",
                minItems: 1,
                maxItems: 8,
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["originId", "providerName", "assetType", "availableKw", "askCentsKwh", "carbonKgPerKwh"],
                  properties: {
                    originId: { type: "string", minLength: 1, maxLength: 80 },
                    providerName: { type: "string", minLength: 1, maxLength: 120 },
                    assetType: { type: "string", enum: ["solar_battery", "v2g_fleet"] },
                    availableKw: { type: "number", minimum: 0, maximum: 10000 },
                    askCentsKwh: { type: "number", minimum: 1, maximum: 100 },
                    carbonKgPerKwh: { type: "number", minimum: 0, maximum: 2 },
                    reserveCommitmentSha256: { type: "string", minLength: 16, maxLength: 128 },
                  },
                },
              },
            },
          },
        },
        {
          name: "verify_dispatch_receipt",
          description: "Verify the canonical SHA-256 payload digest and ECDSA P-256 Web Crypto signature of a WattMesh dispatch settlement receipt.",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            required: ["receipt"],
            properties: {
              receipt: { type: "object", description: "SignedDispatchReceipt JSON object emitted by WattMesh Dispatch." },
            },
          },
        },
        {
          name: "estimate_diesel_offset",
          description: "Estimate avoided diesel peaker fuel (liters) and avoided CO2 emissions (kg) for a peak-shaving dispatch window.",
          inputSchema: {
            type: "object",
            additionalProperties: false,
            required: ["shavedKw"],
            properties: {
              shavedKw: { type: "number", minimum: 0, maximum: 50000, description: "Clean peak capacity dispatched in kW." },
              durationHours: { type: "number", minimum: 0.25, maximum: 24, description: "Peak dispatch window duration in hours (default 1)." },
            },
          },
        },
      ]);

      /**
       * @typedef {{
       *   ok: true,
       *   shavedKw: number,
       *   durationHours: number,
       *   kwhShaved: number,
       *   co2AvoidedKg: number,
       *   dieselLitersAvoided: number,
       *   emissionFactorKgPerKwh: number,
       * } | {
       *   ok: false,
       *   reason: string,
       *   field: string,
       * }} DieselOffsetResult
       */

      /**
       * Compute avoided diesel peaker emissions and fuel liters.
       * @param {{ shavedKw?: number, durationHours?: number }} params
       * @returns {DieselOffsetResult}
       */
      export function estimateDieselOffset(params) {
        const shavedKw = Number(params?.shavedKw);
        const durationHours = params?.durationHours === undefined ? 1 : Number(params.durationHours);
        if (!Number.isFinite(shavedKw) || shavedKw < 0 || shavedKw > 50000) {
          return { ok: false, reason: "shavedKw must be between 0 and 50000.", field: "shavedKw" };
        }
        if (!Number.isFinite(durationHours) || durationHours < 0.25 || durationHours > 24) {
          return { ok: false, reason: "durationHours must be between 0.25 and 24.", field: "durationHours" };
        }
        const kwhShaved = Math.round(shavedKw * durationHours * 100) / 100;
        const co2AvoidedKg = Math.round(kwhShaved * DIESEL_KG_CO2_PER_KWH * 100) / 100;
        const dieselLitersAvoided = Math.round(kwhShaved * DIESEL_LITERS_PER_KWH * 100) / 100;
        return {
          ok: true,
          shavedKw,
          durationHours,
          kwhShaved,
          co2AvoidedKg,
          dieselLitersAvoided,
          emissionFactorKgPerKwh: DIESEL_KG_CO2_PER_KWH,
        };
      }

      /**
       * Build a CORS-enabled JSON Response.
       * @param {unknown} payload
       * @param {number} [status]
       * @returns {Response}
       */
      function jsonResponse(payload, status = 200) {
        return new Response(JSON.stringify(payload), {
          status,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            ...CORS_HEADERS,
          },
        });
      }

      /**
       * Stateless Fetch handler for /health and JSON-RPC 2.0 /mcp requests.
       * @param {Request} request
       * @returns {Promise<Response>}
       */
      export async function handleMcpRequest(request) {
        const url = new URL(request.url);

        if (request.method === "OPTIONS") {
          return new Response(null, { status: 204, headers: CORS_HEADERS });
        }

        if (request.method === "GET" && (url.pathname === "/health" || url.pathname === "/")) {
          return jsonResponse({
            ok: true,
            service: "wattmesh-cleargrid-mcp",
            protocol: "2025-03-26",
            tools: MCP_TOOL_DEFINITIONS.map((t) => t.name),
          });
        }

        if (request.method !== "POST" || url.pathname !== "/mcp") {
          return jsonResponse(
            { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Use POST /mcp or GET /health." } },
            404,
          );
        }

        /** @type {{ jsonrpc?: string, id?: string | number | null, method?: string, params?: Record<string, unknown> }} */
        let rpc;
        try {
          rpc = /** @type {typeof rpc} */ (await request.json());
        } catch {
          return jsonResponse(
            { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error: invalid JSON body." } },
            400,
          );
        }

        const id = rpc?.id ?? null;
        const method = typeof rpc?.method === "string" ? rpc.method : "";

        if (method === "notifications/initialized") {
          return new Response(null, { status: 202, headers: CORS_HEADERS });
        }

        if (method === "initialize") {
          return jsonResponse({
            jsonrpc: "2.0",
            id,
            result: {
              protocolVersion: "2025-03-26",
              serverInfo: { name: "wattmesh-cleargrid-mcp", version: "1.0.0" },
              capabilities: { tools: { listChanged: false } },
            },
          });
        }

        if (method === "tools/list") {
          return jsonResponse({
            jsonrpc: "2.0",
            id,
            result: { tools: MCP_TOOL_DEFINITIONS },
          });
        }

        if (method === "tools/call") {
          /** @type {Record<string, unknown>} */
          const params = rpc.params && typeof rpc.params === "object"
            ? /** @type {Record<string, unknown>} */ (rpc.params)
            : {};
          const toolName = typeof params.name === "string" ? params.name : "";
          /** @type {Record<string, unknown>} */
          const args = params.arguments && typeof params.arguments === "object"
            ? /** @type {Record<string, unknown>} */ (params.arguments)
            : {};

          if (toolName === "clear_sealed_pareto_bids") {
            const rawOffers = Array.isArray(args.offers) ? args.offers : [];
            const sanitizedOffers = rawOffers
              .filter((o) => o && typeof o === "object")
              .map((o) => {
                const rec = /** @type {Record<string, unknown>} */ (o);
                return {
                  originId: String(rec.originId ?? ""),
                  providerName: String(rec.providerName ?? ""),
                  assetType: rec.assetType === "v2g_fleet" ? /** @type {const} */ ("v2g_fleet") : /** @type {const} */ ("solar_battery"),
                  availableKw: Number(rec.availableKw),
                  askCentsKwh: Number(rec.askCentsKwh),
                  carbonKgPerKwh: Number(rec.carbonKgPerKwh),
                  reserveCommitmentSha256: typeof rec.reserveCommitmentSha256 === "string" ? rec.reserveCommitmentSha256 : undefined,
                };
              });

            const result = clearSealedBids({
              deficitKw: Number(args.deficitKw),
              policyMaxCentsKwh: args.policyMaxCentsKwh !== undefined ? Number(args.policyMaxCentsKwh) : 45,
              zeroDiesel: Boolean(args.zeroDiesel),
              weights: args.weights && typeof args.weights === "object"
                ? /** @type {{ costWeight?: number, carbonWeight?: number, fairnessWeight?: number }} */ (args.weights)
                : undefined,
              offers: sanitizedOffers,
            });
            return jsonResponse({
              jsonrpc: "2.0",
              id,
              result: {
                content: [{ type: "text", text: JSON.stringify(result) }],
                structuredContent: result,
                isError: !result.ok,
              },
            });
          }

          if (toolName === "verify_dispatch_receipt") {
            const verification = await verifyDispatchReceipt(
              /** @type {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").SignedDispatchReceipt} */ (args.receipt),
            );
            return jsonResponse({
              jsonrpc: "2.0",
              id,
              result: {
                content: [{ type: "text", text: JSON.stringify(verification) }],
                structuredContent: verification,
                isError: !verification.valid,
              },
            });
          }

          if (toolName === "estimate_diesel_offset") {
            const offset = estimateDieselOffset({
              shavedKw: args.shavedKw !== undefined ? Number(args.shavedKw) : undefined,
              durationHours: args.durationHours !== undefined ? Number(args.durationHours) : undefined,
            });
            return jsonResponse({
              jsonrpc: "2.0",
              id,
              result: {
                content: [{ type: "text", text: JSON.stringify(offset) }],
                structuredContent: offset,
                isError: !offset.ok,
              },
            });
          }

          return jsonResponse({
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: `Unknown MCP tool: ${toolName}` },
          });
        }

        return jsonResponse({
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        });
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/mcp-handler.test.mjs`
      Expected: # pass 8
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(mcp-worker): implement stateless CORS JSON-RPC 2.0 MCP handler`

---

### Task 2: Add Cloudflare Worker entrypoint (`worker.js`) and `wrangler.toml`

**Files:**
- Create: `workers/mcp/src/worker.js`
- Create: `workers/mcp/wrangler.toml`
- Test: `tests/mcp-worker-entry.test.mjs`

**Depends on:** Task 1
**Effort:** low
**Model tier:** fast
**Provides:** `workers/mcp/src/worker.js`, `workers/mcp/wrangler.toml`
**Requires:** `handleMcpRequest(request) -> Promise<Response>`

- [ ] **Step 1: Write the failing test**
      ```js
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
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/mcp-worker-entry.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `workers/mcp/src/worker.js`:
      ```js
      // @ts-check
      import { handleMcpRequest } from "./mcp-handler.js";

      export default {
        /**
         * Cloudflare Worker Fetch entrypoint for ClearGrid MCP server.
         * @param {Request} request
         * @returns {Promise<Response>}
         */
        async fetch(request) {
          return handleMcpRequest(request);
        },
      };
      ```
      Create `workers/mcp/wrangler.toml`:
      ```toml
      name = "wattmesh-mcp"
      main = "src/worker.js"
      compatibility_date = "2026-12-01"
      workers_dev = true
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/mcp-worker-entry.test.mjs`
      Expected: # pass 3
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(mcp-worker): add Cloudflare Worker entry and wrangler configuration`
