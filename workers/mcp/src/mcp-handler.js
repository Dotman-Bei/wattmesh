// @ts-check
import {
  DIESEL_KG_CO2_PER_KWH,
  clearSealedBids,
  verifyDispatchReceipt,
} from "../../../packages/wwaw-adaptive-arbiter/index.js";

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
