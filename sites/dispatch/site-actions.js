// @ts-check
import { fetchCityTelemetry } from "../../shared/open-meteo.js";
import {
  clearSealedBids,
  auditBoundary,
  createReceiptKeyPair,
  signDispatchReceipt,
  PRIVACY_DISCLOSURE_TEXT,
} from "../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

/**
 * @typedef {{
 *   getPublicState: () => Record<string, unknown>,
 *   setFocus: (args: { cityId?: string, peakHour?: number, deficitKw?: number, zeroDiesel?: boolean }) => Promise<Record<string, unknown>> | Record<string, unknown>,
 *   runPreview: (args: { deficitKw?: number, zeroDiesel?: boolean }) => Record<string, unknown>,
 *   commitSettlement: (args: { deficitKw?: number, peakHour?: number, zeroDiesel?: boolean }) => Promise<Record<string, unknown>>,
 * }} DispatchActionBridge
 */

/** @type {DispatchActionBridge | null} */
let activeBridge = null;

// Fallback local state when site-actions runs standalone (e.g., headless tests before UI mounts)
const fallbackState = {
  cityId: "austin",
  peakHour: 17,
  deficitKw: 142,
  zeroDiesel: true,
  // Browser-local private buyer compartment (never returned in public state)
  privateBuyerCeilingCentsKwh: 24,
};

/** @type {import("../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ReceiptKeyPair | null} */
let fallbackKeyPair = null;

/**
 * Attach the live frontend-data controller bridge so agent tool calls drive live page state.
 * @param {DispatchActionBridge | null} bridge
 */
export function setDispatchActionBridge(bridge) {
  activeBridge = bridge;
}

/**
 * Build deterministic peer offers for standalone fallback preview.
 * @param {number} deficitKw
 */
function defaultOffers(deficitKw) {
  return [
    {
      originId: "suncrest_solar_coop",
      providerName: "Suncrest Solar Co-op",
      assetType: /** @type {const} */ ("solar_battery"),
      availableKw: 95,
      askCentsKwh: deficitKw > 100 ? 16.8 : 16.2,
      carbonKgPerKwh: 0.02,
    },
    {
      originId: "metro_ev_fleet",
      providerName: "Metro EV Fleet Depot",
      assetType: /** @type {const} */ ("v2g_fleet"),
      availableKw: 88,
      askCentsKwh: deficitKw > 100 ? 21.3 : 20.8,
      carbonKgPerKwh: 0.06,
    },
  ];
}

/**
 * Return safe public grid state (never exposing buyer private ceiling).
 */
export function readPublicGridState() {
  if (activeBridge) return activeBridge.getPublicState();
  return {
    ok: true,
    cityId: fallbackState.cityId,
    peakHour: fallbackState.peakHour,
    deficitKw: fallbackState.deficitKw,
    zeroDiesel: fallbackState.zeroDiesel,
    privacyDisclosure: PRIVACY_DISCLOSURE_TEXT,
  };
}

/**
 * Register all 5 WattMesh Dispatch local site actions.
 * @param {{ register: (def: Record<string, unknown>) => void }} actions
 */
export function registerActions(actions) {
  actions.register({
    name: "get_grid_state",
    description: "Read the current public microgrid console state (city, selected peak hour, deficit kW, Zero Diesel flag, active mode). Never exposes private sly_data ceilings.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    async execute() {
      return readPublicGridState();
    },
  });

  actions.register({
    name: "fetch_live_forecast",
    description: "Fetch live Open-Meteo solar irradiance (W/m2) and temperature (C) forecast for a city preset (default austin) with automatic offline fallback.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cityId: { type: "string", enum: ["austin", "phoenix", "sandiego", "berlin"], default: "austin" },
      },
    },
    async execute(/** @type {Record<string, unknown>} */ args) {
      const cityId = typeof args?.cityId === "string" ? args.cityId : fallbackState.cityId;
      const snap = await fetchCityTelemetry(cityId, { timeoutMs: 3500 });
      const peak = snap.hourly[snap.recommendedPeakHour];
      return {
        ok: true,
        city: snap.city.name,
        cityId: snap.city.id,
        source: snap.source,
        recommendedPeakHour: snap.recommendedPeakHour,
        peakTemperatureC: peak.temperatureC,
        peakShortwaveWm2: peak.shortwaveWm2,
        peakDeficitKw: snap.peakDeficitKw,
      };
    },
  });

  actions.register({
    name: "set_grid_focus",
    description: "Update the microgrid console focus (city, peak hour, deficit kW, Zero Diesel priority), triggering Spec §7 adaptive UI morph into the negotiation arena.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cityId: { type: "string", enum: ["austin", "phoenix", "sandiego", "berlin"] },
        peakHour: { type: "integer", minimum: 0, maximum: 23 },
        deficitKw: { type: "number", minimum: 0, maximum: 5000 },
        zeroDiesel: { type: "boolean" },
      },
    },
    async execute(/** @type {Record<string, unknown>} */ args) {
      if (args.peakHour !== undefined && (!Number.isInteger(args.peakHour) || Number(args.peakHour) < 0 || Number(args.peakHour) > 23)) {
        return { ok: false, reason: "peakHour must be an integer between 0 and 23.", field: "peakHour" };
      }
      if (args.deficitKw !== undefined && (!Number.isFinite(Number(args.deficitKw)) || Number(args.deficitKw) < 0 || Number(args.deficitKw) > 5000)) {
        return { ok: false, reason: "deficitKw must be between 0 and 5000.", field: "deficitKw" };
      }
      if (typeof args.cityId === "string") fallbackState.cityId = args.cityId;
      if (typeof args.peakHour === "number") fallbackState.peakHour = args.peakHour;
      if (typeof args.deficitKw === "number") fallbackState.deficitKw = args.deficitKw;
      if (typeof args.zeroDiesel === "boolean") fallbackState.zeroDiesel = args.zeroDiesel;

      if (activeBridge) {
        return await activeBridge.setFocus({
          cityId: typeof args.cityId === "string" ? args.cityId : undefined,
          peakHour: typeof args.peakHour === "number" ? args.peakHour : undefined,
          deficitKw: typeof args.deficitKw === "number" ? args.deficitKw : undefined,
          zeroDiesel: typeof args.zeroDiesel === "boolean" ? args.zeroDiesel : undefined,
        });
      }
      return { ok: true, mode: "negotiate", ...readPublicGridState() };
    },
  });

  actions.register({
    name: "run_pareto_preview",
    description: "Compute a deterministic sealed-bid Pareto frontier preview locally using browser-local sly_data ceiling bounds and return the CRUSE chart payload.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        deficitKw: { type: "number", minimum: 1, maximum: 5000, default: 142 },
        zeroDiesel: { type: "boolean", default: true },
      },
    },
    async execute(/** @type {Record<string, unknown>} */ args) {
      const deficitKw = args.deficitKw === undefined ? fallbackState.deficitKw : Number(args.deficitKw);
      const zeroDiesel = args.zeroDiesel === undefined ? fallbackState.zeroDiesel : Boolean(args.zeroDiesel);
      if (!Number.isFinite(deficitKw) || deficitKw <= 0) {
        return { ok: false, reason: "deficitKw must be positive.", field: "deficitKw" };
      }
      if (activeBridge) return activeBridge.runPreview({ deficitKw, zeroDiesel });
      return clearSealedBids({
        deficitKw,
        buyerCeilingCentsKwh: fallbackState.privateBuyerCeilingCentsKwh,
        zeroDiesel,
        offers: defaultOffers(deficitKw),
      });
    },
  });

  actions.register({
    name: "commit_dispatch_settlement",
    description: "Irreversibly commit the cleared peak-shaving dispatch schedule and stamp a verifiable ECDSA P-256 + SHA-256 receipt. Always pauses for visitor browser confirmation first.",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        deficitKw: { type: "number", minimum: 1, maximum: 5000, default: 142 },
        peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
        zeroDiesel: { type: "boolean", default: true },
      },
    },
    slyData: { reads: [], writes: ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"] },
    async execute(/** @type {Record<string, unknown>} */ args) {
      const deficitKw = args.deficitKw === undefined ? fallbackState.deficitKw : Number(args.deficitKw);
      const peakHour = args.peakHour === undefined ? fallbackState.peakHour : Number(args.peakHour);
      const zeroDiesel = args.zeroDiesel === undefined ? fallbackState.zeroDiesel : Boolean(args.zeroDiesel);
      if (!Number.isFinite(deficitKw) || deficitKw <= 0) {
        return { ok: false, reason: "deficitKw must be positive.", field: "deficitKw" };
      }
      if (!Number.isInteger(peakHour) || peakHour < 0 || peakHour > 23) {
        return { ok: false, reason: "peakHour must be an integer between 0 and 23.", field: "peakHour" };
      }

      if (activeBridge) {
        return activeBridge.commitSettlement({ deficitKw, peakHour, zeroDiesel });
      }

      const clearedRes = clearSealedBids({
        deficitKw,
        buyerCeilingCentsKwh: fallbackState.privateBuyerCeilingCentsKwh,
        zeroDiesel,
        offers: defaultOffers(deficitKw),
      });
      if (!clearedRes.ok) return { ok: false, reason: clearedRes.reason, field: clearedRes.field };

      const audit = auditBoundary({
        direction: "outbound",
        targetOrigin: "local-settlement",
        payload: clearedRes.cleared,
        allowedFields: ["solarKw", "v2gKw", "dieselKw", "clearedKw", "clearingCentsKwh", "co2AvoidedKg"],
      });
      if (!fallbackKeyPair) fallbackKeyPair = await createReceiptKeyPair();
      const receipt = await signDispatchReceipt({
        settlement: clearedRes.cleared,
        auditSummary: { leakCount: audit.leakCount, peakHour },
        keyPair: fallbackKeyPair,
      });
      return {
        ok: true,
        receipt,
        sly_data: {
          clearing_receipt_id: receipt.receiptId,
          clearing_hash_sha256: receipt.payloadHashSha256,
          sealed_audit_digest: receipt.auditDigestSha256.slice(0, 16),
        },
      };
    },
  });
}
