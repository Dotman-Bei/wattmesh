// @ts-check
import { fetchCityTelemetry } from "../../shared/open-meteo.js";
import { sha256Hex } from "../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

// Protocol-level private sly_data compartment (never emitted in bridge returns or LLM text)
const SEALED_MEMBER_RESERVE_CENTS_KWH = 14.0;

/**
 * Compute public sealed solar-battery offer envelope from live Open-Meteo irradiance.
 * @param {Record<string, unknown>} [args]
 */
export async function computeSolarSupplyOffer(args = {}) {
  const cityId = typeof args.cityId === "string" && args.cityId.trim() ? args.cityId.trim().toLowerCase() : "austin";
  const peakHour = args.peakHour === undefined ? 17 : Number(args.peakHour);
  const requestedKw = args.requestedKw === undefined ? 100 : Number(args.requestedKw);
  if (!Number.isInteger(peakHour) || peakHour < 0 || peakHour > 23) {
    return { ok: false, reason: "peakHour must be an integer between 0 and 23.", field: "peakHour" };
  }
  if (!Number.isFinite(requestedKw) || requestedKw < 1 || requestedKw > 5000) {
    return { ok: false, reason: "requestedKw must be between 1 and 5000.", field: "requestedKw" };
  }

  const telemetry = await fetchCityTelemetry(cityId, {
    offlineOnly: Boolean(args.offlineOnly),
    timeoutMs: 3000,
  });
  const point = telemetry.hourly[peakHour] ?? telemetry.hourly[17];
  const batteryHeadroomKw = 68;
  const solarBoostKw = Math.round(point.shortwaveWm2 * 0.13);
  const availableKw = Math.min(130, batteryHeadroomKw + solarBoostKw);
  const congestionSpread = requestedKw > 100 ? 2.8 : 2.2;
  const askCentsKwh = Math.round((SEALED_MEMBER_RESERVE_CENTS_KWH + congestionSpread) * 10) / 10;
  const reserveCommitmentSha256 = await sha256Hex(
    `suncrest_solar_coop|${cityId}|${peakHour}|${SEALED_MEMBER_RESERVE_CENTS_KWH}`,
  );

  return {
    ok: true,
    originId: "suncrest_solar_coop",
    providerName: "Suncrest Solar Co-op",
    assetType: "solar_battery",
    cityId: telemetry.city.id,
    peakHour,
    telemetrySource: telemetry.source,
    shortwaveWm2: point.shortwaveWm2,
    availableKw,
    askCentsKwh,
    carbonKgPerKwh: 0.02,
    reserveCommitmentSha256,
    sly_data: {
      sealed_audit_digest: reserveCommitmentSha256.slice(0, 16),
    },
  };
}

/**
 * Register local Suncrest Solar Co-op actions.
 * @param {{ register: (def: Record<string, unknown>) => void }} actions
 */
export function registerActions(actions) {
  actions.register({
    name: "get_solar_supply_offer",
    description: "Compute Suncrest Solar Co-op's available rooftop PV and stationary battery discharge offer (kW, ask c/kWh, carbon intensity, SHA-256 reserve commitment) for a city and peak hour.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cityId: { type: "string", enum: ["austin", "phoenix", "sandiego", "berlin"], default: "austin" },
        peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
        requestedKw: { type: "number", minimum: 1, maximum: 5000, default: 100 },
      },
    },
    slyData: { reads: [], writes: ["sealed_audit_digest"] },
    async execute(/** @type {Record<string, unknown>} */ args) {
      return computeSolarSupplyOffer(args);
    },
  });
}
