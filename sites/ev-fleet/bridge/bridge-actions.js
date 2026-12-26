// @ts-check
import { computeV2gDischargeOffer } from "../site-actions.js";

/**
 * Register cross-origin read-only bridge action for Metro EV Fleet Depot.
 * @param {{ register: (def: Record<string, unknown>) => void }} actions
 */
export function registerActions(actions) {
  actions.register({
    name: "get_v2g_discharge_offer",
    description: "Read Metro EV Fleet Depot's public sealed V2G discharge offer across origins.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        peakHour: { type: "integer", minimum: 0, maximum: 23, default: 17 },
        requestedKw: { type: "number", minimum: 1, maximum: 5000, default: 80 },
      },
    },
    async execute(/** @type {Record<string, unknown>} */ args) {
      return computeV2gDischargeOffer(args);
    },
  });
}
