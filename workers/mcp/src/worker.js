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
