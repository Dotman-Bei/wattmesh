// @ts-check
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assembleSites, resolveOrigins } from "./assemble-sites.mjs";
import { handleMcpRequest } from "../workers/mcp/src/mcp-handler.js";

/** @type {Record<string, string>} */
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".png": "image/png",
};

/**
 * Parse a Cloudflare Pages `_headers` file into path -> header map.
 * @param {string} headersPath
 * @returns {Map<string, Record<string, string>>}
 */
function parseHeadersFile(headersPath) {
  /** @type {Map<string, Record<string, string>>} */
  const map = new Map();
  if (!fs.existsSync(headersPath)) return map;
  let currentRoute = "";
  for (const rawLine of fs.readFileSync(headersPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!line.startsWith(" ") && !line.startsWith("\t")) {
      currentRoute = line.trim();
      if (!map.has(currentRoute)) map.set(currentRoute, {});
    } else if (currentRoute) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        const name = line.slice(0, idx).trim();
        const value = line.slice(idx + 1).trim();
        const bucket = map.get(currentRoute);
        if (bucket) bucket[name] = value;
      }
    }
  }
  return map;
}

/**
 * Create a static HTTP server for one assembled site directory honoring `_headers`.
 * @param {string} siteDir
 * @param {string} host
 * @param {number} port
 * @returns {Promise<{ server: http.Server, url: string }>}
 */
function listenStaticSite(siteDir, host, port) {
  const headerRules = parseHeadersFile(path.join(siteDir, "_headers"));
  const server = http.createServer((req, res) => {
    const reqPath = new URL(req.url || "/", "http://127.0.0.1").pathname;
    const cleanPath = reqPath === "/" ? "/index.html" : reqPath;
    const absPath = path.resolve(siteDir, "." + cleanPath);
    if (!absPath.startsWith(path.resolve(siteDir)) || !fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(absPath).toLowerCase();
    /** @type {Record<string, string>} */
    const headers = { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" };
    const routeHeaders = headerRules.get(reqPath) ?? headerRules.get(cleanPath);
    if (routeHeaders) Object.assign(headers, routeHeaders);
    res.writeHead(200, headers);
    fs.createReadStream(absPath).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      const addr = server.address();
      const actualPort = typeof addr === "object" && addr ? addr.port : port;
      const formattedHost = host.includes(":") ? `[${host}]` : host;
      resolve({ server, url: `http://${formattedHost}:${actualPort}` });
    });
  });
}

/**
 * Create a local HTTP server wrapping workers/mcp/src/mcp-handler.js.
 * @param {string} host
 * @param {number} port
 * @returns {Promise<{ server: http.Server, url: string }>}
 */
function listenMcpServer(host, port) {
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const bodyBuf = Buffer.concat(chunks);
    const fullUrl = `http://${host}:${port}${req.url || "/"}`;
    const reqHeaders = new Headers();
    for (const [key, val] of Object.entries(req.headers)) {
      if (val === undefined) continue;
      if (Array.isArray(val)) {
        for (const item of val) reqHeaders.append(key, item);
      } else {
        reqHeaders.set(key, val);
      }
    }
    const webReq = new Request(fullUrl, {
      method: req.method || "GET",
      headers: reqHeaders,
      body: req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS" ? undefined : new Uint8Array(bodyBuf),
    });
    const webRes = await handleMcpRequest(webReq);
    /** @type {Record<string, string>} */
    const outHeaders = {};
    webRes.headers.forEach((v, k) => { outHeaders[k] = v; });
    res.writeHead(webRes.status, outHeaders);
    const arr = new Uint8Array(await webRes.arrayBuffer());
    res.end(arr);
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      const addr = server.address();
      const actualPort = typeof addr === "object" && addr ? addr.port : port;
      resolve({ server, url: `http://${host}:${actualPort}/mcp` });
    });
  });
}

/**
 * @typedef {{
 *   origins: { dispatch: string, solarCoop: string, evFleet: string, arbiter: string, mcp: string },
 *   outDir: string,
 *   close: () => Promise<void>,
 * }} LocalMeshHandle
 */

/**
 * Assemble and launch all 4 local WattMesh origins + local /mcp server.
 * @param {{ ephemeralPorts?: boolean, outDir?: string }} [options]
 * @returns {Promise<LocalMeshHandle>}
 */
export async function startLocalMesh(options = {}) {
  const outDir = options.outDir ?? fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-mesh-"));
  const defaults = resolveOrigins("local");
  const mcpPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.mcp).port || 4105);
  const dispatchPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.dispatch).port || 4101);
  const solarPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.solarCoop).port || 4102);
  const evPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.evFleet).port || 4103);
  const arbiterPort = options.ephemeralPorts ? 0 : Number(new URL(defaults.arbiter).port || 4104);

  const mcpSrv = await listenMcpServer("127.0.0.1", mcpPort);
  // Reserve site ports first via listeners pointed at assembled directories
  fs.mkdirSync(path.join(outDir, "dispatch"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "solar-coop"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "ev-fleet"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "arbiter"), { recursive: true });

  // First assemble with local defaults so _headers exist before creating static servers
  await assembleSites({ mode: "local", outDir });

  const dispatchSrv = await listenStaticSite(path.join(outDir, "dispatch"), "127.0.0.1", dispatchPort);
  const solarSrv = await listenStaticSite(path.join(outDir, "solar-coop"), "localhost", solarPort);
  const evSrv = await listenStaticSite(path.join(outDir, "ev-fleet"), "::1", evPort);
  const arbiterSrv = await listenStaticSite(path.join(outDir, "arbiter"), "127.0.0.1", arbiterPort);

  const origins = {
    dispatch: dispatchSrv.url,
    solarCoop: solarSrv.url,
    evFleet: evSrv.url,
    arbiter: arbiterSrv.url,
    mcp: mcpSrv.url,
  };

  // Re-assemble with the exact bound URLs (critical when ephemeralPorts is true)
  await assembleSites({
    mode: "local",
    outDir,
    env: {
      WATTMESH_DISPATCH_URL: origins.dispatch,
      WATTMESH_SOLAR_URL: origins.solarCoop,
      WATTMESH_EVFLEET_URL: origins.evFleet,
      WATTMESH_ARBITER_URL: origins.arbiter,
      WATTMESH_MCP_URL: origins.mcp,
    },
  });

  const servers = [dispatchSrv.server, solarSrv.server, evSrv.server, arbiterSrv.server, mcpSrv.server];
  return {
    origins,
    outDir,
    async close() {
      await Promise.all(servers.map((s) => new Promise((r) => s.close(() => r(undefined)))));
    },
  };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  startLocalMesh({ ephemeralPorts: false, outDir: "dist" })
    .then((m) => {
      console.log("WattMesh local 4-origin mesh running:");
      console.log(JSON.stringify(m.origins, null, 2));
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
