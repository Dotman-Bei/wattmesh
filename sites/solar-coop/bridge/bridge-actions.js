// @ts-check
import { computeSolarSupplyOffer } from "../site-actions.js";

/**
 * Register cross-origin read-only bridge action for Suncrest Solar Co-op.
 * @param {{ register: (def: Record<string, unknown>) => void }} actions
 */
export function registerActions(actions) {
  actions.register({
    name: "get_solar_supply_offer",
    description: "Read Suncrest Solar Co-op's public sealed solar-battery peak discharge offer across origins.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        cityId: { type: "string", enum: ["austin", "phoenix", "sandiego", "berlin"], default: "austin" },
        peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
        requestedKw: { type: "number", minimum: 1, maximum: 5000, default: 100 },
      },
    },
    async execute(/** @type {Record<string, unknown>} */ args) {
      return computeSolarSupplyOffer(args);
    },
  });
}
