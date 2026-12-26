// @ts-check
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * @typedef {{
 *   dispatch: string,
 *   solarCoop: string,
 *   evFleet: string,
 *   arbiter: string,
 *   mcp: string,
 * }} ResolvedOrigins
 * @typedef {{
 *   mode: "local" | "production",
 *   outDir: string,
 *   origins: ResolvedOrigins,
 *   sites: string[],
 *   usedFallbackTokens: boolean,
 * }} AssemblySummary
 */

const SITE_SPECS = Object.freeze([
  { key: "dispatch", network: "wattmesh_dispatch" },
  { key: "solar-coop", network: "suncrest_solar_coop" },
  { key: "ev-fleet", network: "metro_ev_fleet" },
  { key: "arbiter", network: "cleargrid_arbiter" },
]);

const FALLBACK_TOKENS_CSS =
  "/* WattMesh fallback tokens — replaced when Step 1.5 writes sites/shared/tokens.css */\n" +
  ":root { box-sizing: border-box; }\n" +
  "*, *::before, *::after { box-sizing: inherit; }\n";

/**
 * Strip trailing slashes from an origin URL.
 * @param {string} url
 * @returns {string}
 */
function trimSlash(url) {
  return String(url).trim().replace(/\/+$/, "");
}

/**
 * Resolve configured origin URLs from config/origins.json + WATTMESH_*_URL environment overrides.
 * @param {"local" | "production"} [mode]
 * @param {Record<string, string | undefined>} [env]
 * @returns {ResolvedOrigins}
 */
export function resolveOrigins(mode = "production", env = process.env) {
  const cfg = JSON.parse(fs.readFileSync("config/origins.json", "utf8"));
  const base = cfg[mode] ?? cfg.production;
  return {
    dispatch: trimSlash(env.WATTMESH_DISPATCH_URL || base.dispatch),
    solarCoop: trimSlash(env.WATTMESH_SOLAR_URL || base.solarCoop),
    evFleet: trimSlash(env.WATTMESH_EVFLEET_URL || base.evFleet),
    arbiter: trimSlash(env.WATTMESH_ARBITER_URL || base.arbiter),
    mcp: trimSlash(env.WATTMESH_MCP_URL || base.mcp),
  };
}

/**
 * Substitute origin placeholders in template text.
 * @param {string} text
 * @param {ResolvedOrigins} origins
 * @returns {string}
 */
function substituteOrigins(text, origins) {
  return text
    .replaceAll("{{DISPATCH_URL}}", origins.dispatch)
    .replaceAll("{{SOLAR_URL}}", origins.solarCoop)
    .replaceAll("{{EVFLEET_URL}}", origins.evFleet)
    .replaceAll("{{ARBITER_URL}}", origins.arbiter)
    .replaceAll("{{MCP_URL}}", origins.mcp);
}

/**
 * Rewrite repo-relative imports in copied site JS files to self-contained site-local paths.
 * @param {string} sourceText
 * @param {number} depthFromSiteRoot
 * @returns {string}
 */
function rewriteBrowserImports(sourceText, depthFromSiteRoot) {
  const prefix = depthFromSiteRoot === 0 ? "./" : "../".repeat(depthFromSiteRoot);
  return sourceText
    .replace(/(?:\.\.\/)+packages\/wwaw-adaptive-arbiter\//g, `${prefix}lib/wwaw-adaptive-arbiter/`)
    .replace(/(?:\.\.\/)+shared\/open-meteo\.js/g, `${prefix}shared/open-meteo.js`)
    .replace(/(?:\.\.\/)+vendor\/wwaw-runtime\//g, `${prefix}runtime/`);
}

/**
 * Recursively copy a directory.
 * @param {string} srcDir
 * @param {string} destDir
 * @param {{ rewriteJs?: boolean, siteRoot?: string }} [opts]
 */
function copyTree(srcDir, destDir, opts = {}) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyTree(srcPath, destPath, opts);
    } else {
      if (entry.name.endsWith(".template.json")) continue;
      if (opts.rewriteJs && (entry.name.endsWith(".js") || entry.name.endsWith(".mjs"))) {
        const relDir = path.relative(opts.siteRoot ?? destDir, path.dirname(destPath));
        const depth = relDir === "" ? 0 : relDir.split(path.sep).length;
        const raw = fs.readFileSync(srcPath, "utf8");
        fs.writeFileSync(destPath, rewriteBrowserImports(raw, depth), "utf8");
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }
}

/**
 * Assemble all 4 standalone static WWAW 0.3 deploy folders into outDir.
 * @param {{
 *   mode?: "local" | "production",
 *   outDir?: string,
 *   env?: Record<string, string | undefined>,
 *   tokensPath?: string,
 * }} [options]
 * @returns {Promise<AssemblySummary>}
 */
export async function assembleSites(options = {}) {
  const mode = options.mode ?? "production";
  const outDir = options.outDir ?? "dist";
  const origins = resolveOrigins(mode, options.env ?? process.env);
  const tokensPath = options.tokensPath ?? path.join("sites", "shared", "tokens.css");
  const hasTokens = fs.existsSync(tokensPath);
  const tokensCss = hasTokens ? fs.readFileSync(tokensPath, "utf8") : FALLBACK_TOKENS_CSS;

  const themePath = path.join("sites", "shared", "theme.json");
  const optionalTheme = fs.existsSync(themePath) ? JSON.parse(fs.readFileSync(themePath, "utf8")) : null;

  fs.mkdirSync(outDir, { recursive: true });
  /** @type {string[]} */
  const builtSites = [];

  for (const spec of SITE_SPECS) {
    const srcRoot = path.join("sites", spec.key);
    const destRoot = path.join(outDir, spec.key);
    fs.rmSync(destRoot, { recursive: true, force: true });
    fs.mkdirSync(destRoot, { recursive: true });

    copyTree(srcRoot, destRoot, { rewriteJs: true, siteRoot: destRoot });

    const manifestObj = JSON.parse(
      substituteOrigins(fs.readFileSync(path.join(srcRoot, "agent-manifest.template.json"), "utf8"), origins),
    );
    if (optionalTheme && typeof optionalTheme === "object") {
      manifestObj.theme = optionalTheme;
    }
    fs.writeFileSync(path.join(destRoot, "agent-manifest.json"), JSON.stringify(manifestObj, null, 2) + "\n", "utf8");

    const netJson = substituteOrigins(
      fs.readFileSync(path.join(srcRoot, `${spec.network}.network.template.json`), "utf8"),
      origins,
    );
    fs.writeFileSync(path.join(destRoot, `${spec.network}.network.json`), netJson, "utf8");

    const linksJson = substituteOrigins(
      fs.readFileSync(path.join(srcRoot, "links.template.json"), "utf8"),
      origins,
    );
    fs.writeFileSync(path.join(destRoot, "links.json"), linksJson, "utf8");

    const agentCardJson = substituteOrigins(
      fs.readFileSync(path.join(srcRoot, "agent-card.template.json"), "utf8"),
      origins,
    );
    const wellKnownDir = path.join(destRoot, ".well-known");
    fs.mkdirSync(wellKnownDir, { recursive: true });
    fs.writeFileSync(path.join(wellKnownDir, "agent-card.json"), agentCardJson, "utf8");
    fs.writeFileSync(path.join(wellKnownDir, "nsdeploy.json"), JSON.stringify(manifestObj.linking, null, 2) + "\n", "utf8");
    fs.writeFileSync(path.join(wellKnownDir, "nsdeploy-agent.json"), JSON.stringify(manifestObj.agent_mcp, null, 2) + "\n", "utf8");
    fs.writeFileSync(path.join(destRoot, "agent-mcp.json"), JSON.stringify(manifestObj.agent_mcp, null, 2) + "\n", "utf8");

    copyTree("vendor/wwaw-runtime", path.join(destRoot, "runtime"));
    fs.mkdirSync(path.join(destRoot, "lib", "wwaw-adaptive-arbiter"), { recursive: true });
    for (const modFile of ["index.js", "wwaw-morph.js", "wwaw-sealed-arbiter.js"]) {
      fs.copyFileSync(
        path.join("packages", "wwaw-adaptive-arbiter", modFile),
        path.join(destRoot, "lib", "wwaw-adaptive-arbiter", modFile),
      );
    }
    fs.mkdirSync(path.join(destRoot, "shared"), { recursive: true });
    fs.copyFileSync(path.join("shared", "open-meteo.js"), path.join(destRoot, "shared", "open-meteo.js"));
    fs.writeFileSync(path.join(destRoot, "tokens.css"), tokensCss, "utf8");

    fs.writeFileSync(path.join(destRoot, "origins.json"), JSON.stringify(origins, null, 2) + "\n", "utf8");

    builtSites.push(spec.key);
  }

  return {
    mode,
    outDir,
    origins,
    sites: builtSites,
    usedFallbackTokens: !hasTokens,
  };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const modeIdx = process.argv.indexOf("--mode");
  const modeArg = modeIdx >= 0 ? process.argv[modeIdx + 1] : "production";
  const mode = modeArg === "local" ? "local" : "production";
  assembleSites({ mode })
    .then((s) => console.log(`Assembled ${s.sites.join(", ")} (${s.mode}) into ${s.outDir}`))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
