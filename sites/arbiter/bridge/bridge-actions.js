// @ts-check
import { evaluateSealedClearing } from "../site-actions.js";

/**
 * Register cross-origin read-only bridge action for ClearGrid Arbiter.
 * @param {{ register: (def: Record<string, unknown>) => void }} actions
 */
export function registerActions(actions) {
  actions.register({
    name: "evaluate_sealed_clearing",
    description: "Run ClearGrid deterministic Pareto clearing over public sealed offers across origins.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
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
      },
    },
    async execute(/** @type {Record<string, unknown>} */ args) {
      return evaluateSealedClearing(args);
    },
  });
}
