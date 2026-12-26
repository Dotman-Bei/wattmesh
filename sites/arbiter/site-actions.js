// @ts-check
import {
  clearSealedBids,
  sha256Hex,
  canonicalStringify,
} from "../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

/**
 * Evaluate deterministic Pareto clearing over public sealed offer parameters.
 * @param {Record<string, unknown>} [args]
 */
export async function evaluateSealedClearing(args = {}) {
  const deficitKw = Number(args.deficitKw ?? 142);
  const policyMaxCentsKwh = args.policyMaxCentsKwh === undefined ? 32 : Number(args.policyMaxCentsKwh);
  const zeroDiesel = args.zeroDiesel === undefined ? true : Boolean(args.zeroDiesel);
  const solarAvailableKw = Number(args.solarAvailableKw ?? 95);
  const solarAskCentsKwh = Number(args.solarAskCentsKwh ?? 16.5);
  const v2gAvailableKw = Number(args.v2gAvailableKw ?? 85);
  const v2gAskCentsKwh = Number(args.v2gAskCentsKwh ?? 21.0);

  const result = clearSealedBids({
    deficitKw,
    policyMaxCentsKwh,
    zeroDiesel,
    weights: {
      costWeight: args.costWeight === undefined ? 0.4 : Number(args.costWeight),
      carbonWeight: args.carbonWeight === undefined ? 0.4 : Number(args.carbonWeight),
      fairnessWeight: args.fairnessWeight === undefined ? 0.2 : Number(args.fairnessWeight),
    },
    offers: [
      {
        originId: "suncrest_solar_coop",
        providerName: "Suncrest Solar Co-op",
        assetType: "solar_battery",
        availableKw: solarAvailableKw,
        askCentsKwh: solarAskCentsKwh,
        carbonKgPerKwh: 0.02,
      },
      {
        originId: "metro_ev_fleet",
        providerName: "Metro EV Fleet Depot",
        assetType: "v2g_fleet",
        availableKw: v2gAvailableKw,
        askCentsKwh: v2gAskCentsKwh,
        carbonKgPerKwh: 0.06,
      },
    ],
  });

  if (!result.ok) {
    return { ok: false, reason: result.reason, field: result.field };
  }

  const clearingHashSha256 = await sha256Hex(canonicalStringify(result.cleared));
  const clearingReceiptId = `CG-${clearingHashSha256.slice(0, 10).toUpperCase()}`;

  return {
    ok: true,
    arbiterMode: "local-deterministic",
    cleared: result.cleared,
    frontier: result.frontier,
    cruseChart: result.cruseChart,
    infeasibleReason: result.infeasibleReason,
    sly_data: {
      clearing_receipt_id: clearingReceiptId,
      clearing_hash_sha256: clearingHashSha256,
      sealed_audit_digest: clearingHashSha256.slice(0, 16),
    },
  };
}

/**
 * Register local ClearGrid Arbiter actions.
 * @param {{ register: (def: Record<string, unknown>) => void }} actions
 */
export function registerActions(actions) {
  actions.register({
    name: "evaluate_sealed_clearing",
    description: "Compute deterministic multi-objective Pareto clearing across public sealed solar and V2G offers.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["deficitKw"],
      properties: {
        deficitKw: { type: "number", minimum: 1, maximum: 10000 },
        policyMaxCentsKwh: { type: "number", minimum: 1, maximum: 100, default: 32 },
        zeroDiesel: { type: "boolean", default: true },
        solarAvailableKw: { type: "number", minimum: 0, maximum: 5000, default: 95 },
        solarAskCentsKwh: { type: "number", minimum: 1, maximum: 100, default: 16.5 },
        v2gAvailableKw: { type: "number", minimum: 0, maximum: 5000, default: 85 },
        v2gAskCentsKwh: { type: "number", minimum: 1, maximum: 100, default: 21.0 },
        costWeight: { type: "number", minimum: 0, maximum: 1, default: 0.4 },
        carbonWeight: { type: "number", minimum: 0, maximum: 1, default: 0.4 },
        fairnessWeight: { type: "number", minimum: 0, maximum: 1, default: 0.2 },
      },
    },
    slyData: { reads: [], writes: ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"] },
    async execute(/** @type {Record<string, unknown>} */ args) {
      return evaluateSealedClearing(args);
    },
  });
}
