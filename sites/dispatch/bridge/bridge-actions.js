// @ts-check
import { readPublicGridState } from "../site-actions.js";

/**
 * Register cross-origin read-only status bridge for WattMesh Dispatch.
 * @param {{ register: (def: Record<string, unknown>) => void }} actions
 */
export function registerActions(actions) {
  actions.register({
    name: "get_grid_state",
    description: "Read WattMesh Dispatch public feeder focus state across origins (never exposes private sly_data).",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    async execute() {
      return readPublicGridState();
    },
  });
}
