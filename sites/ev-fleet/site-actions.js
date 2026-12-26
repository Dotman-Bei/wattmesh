// @ts-check
import { sha256Hex } from "../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

// Protocol-level private sly_data compartments (never emitted across origins or into LLM text)
const SEALED_FLEET_RESERVE_CENTS_KWH = 18.5;
const SEALED_MIN_SOC_FLOOR_PCT = 42;
const SEALED_ROUTE_IDS = Object.freeze(["RT-BUS-14A", "RT-DELIV-08C", "RT-SHUTTLE-03"]);

/**
 * Compute public sealed V2G discharge offer envelope for a peak window.
 * @param {Record<string, unknown>} [args]
 */
export async function computeV2gDischargeOffer(args = {}) {
  const peakHour = args.peakHour === undefined ? 17 : Number(args.peakHour);
  const requestedKw = args.requestedKw === undefined ? 80 : Number(args.requestedKw);
  if (!Number.isInteger(peakHour) || peakHour < 0 || peakHour > 23) {
    return { ok: false, reason: "peakHour must be an integer between 0 and 23.", field: "peakHour" };
  }
  if (!Number.isFinite(requestedKw) || requestedKw < 1 || requestedKw > 5000) {
    return { ok: false, reason: "requestedKw must be between 1 and 5000.", field: "requestedKw" };
  }

  const dockedBuses = peakHour >= 15 && peakHour <= 20 ? 11 : peakHour >= 10 && peakHour <= 14 ? 7 : 9;
  const usablePerBusKw = Math.round(((88 - SEALED_MIN_SOC_FLOOR_PCT) / 100) * 18);
  const availableKw = Math.min(115, dockedBuses * usablePerBusKw);
  const askCentsKwh = Math.round((SEALED_FLEET_RESERVE_CENTS_KWH + (requestedKw > 80 ? 2.8 : 2.3)) * 10) / 10;
  const reserveCommitmentSha256 = await sha256Hex(
    `metro_ev_fleet|${peakHour}|${SEALED_FLEET_RESERVE_CENTS_KWH}|${SEALED_MIN_SOC_FLOOR_PCT}|${SEALED_ROUTE_IDS.length}`,
  );

  return {
    ok: true,
    originId: "metro_ev_fleet",
    providerName: "Metro EV Fleet Depot",
    assetType: "v2g_fleet",
    peakHour,
    dockedChargersActive: dockedBuses,
    windowDurationHours: 2,
    availableKw,
    askCentsKwh,
    carbonKgPerKwh: 0.06,
    reserveCommitmentSha256,
    sly_data: {
      sealed_audit_digest: reserveCommitmentSha256.slice(0, 16),
    },
  };
}

/**
 * Register local Metro EV Fleet Depot actions.
 * @param {{ register: (def: Record<string, unknown>) => void }} actions
 */
export function registerActions(actions) {
  actions.register({
    name: "get_v2g_discharge_offer",
    description: "Compute Metro EV Fleet Depot's bidirectional V2G discharge capacity, ask c/kWh, carbon intensity, and SHA-256 commitment for a peak hour.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
        requestedKw: { type: "number", minimum: 1, maximum: 5000, default: 80 },
      },
    },
    slyData: { reads: [], writes: ["sealed_audit_digest"] },
    async execute(/** @type {Record<string, unknown>} */ args) {
      return computeV2gDischargeOffer(args);
    },
  });
}
