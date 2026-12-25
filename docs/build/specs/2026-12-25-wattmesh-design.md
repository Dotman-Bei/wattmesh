# WattMesh — System Design Specification

- **Date:** 2026-12-25
- **Event:** Open Agentic Web Challenge (Cognizant AI Labs) — https://cognizant-agenticweb.devpost.com/
- **Canonical Repository:** `Dotman-Bei/wattmesh`
- **Target:** Unified Main Competition — **1st Place Overall** (\$5,000 cash + \$1,500 Mozilla Otari credits + signed Aston Martin F1 swag)
- **Submission Deadline:** Monday, January 11, 2027 @ `8:00 am PT` (`16:00 UTC` / `5:00 pm GMT+1`)
- **Mandatory Live Uptime Window:** January 11 – January 18, 2027 (`5:00 pm PT` minimum)
- **Normative Protocol:** WWAW **MVP Profile 0.3** (`cognizant-ai-labs/agentic-web`, reference runtime pinned to commit `2775370b561495317472a1edaf879d1dbf28f353`)
- **Runtime & Stack:** Pure browser ES modules + static HTML/CSS (zero bundler), Node `v22.23.4` (`node:test`), local `typescript` (`tsc --noEmit --checkJs` over `.d.ts` + JSDoc), local `wrangler`, Cloudflare Pages (4 origins, \$0) + Cloudflare Worker (`/mcp`, \$0)
- **Status:** Approved (Approach A + 3 user refinements incorporated)

---

## 1. Problem, Solution & Demo Money Shot

### Problem
During afternoon heatwaves or evening peaks, municipal utilities burn dirty diesel peaker generators or issue rolling blackouts because independent community solar-battery cooperatives and bidirectional V2G electric-vehicle fleets cannot negotiate peak-shaving dispatch across separate websites without exposing private cost ceilings, member reserve floors, and fleet route schedules. Meanwhile, virtually all open agentic websites still bolt a static chat sidebar onto an unchanged page instead of realizing WWAW Spec §7's non-chatbot adaptive interface.

### Solution
**WattMesh** is a **4-origin Open Agentic Web** community microgrid and V2G peak-shaving clearinghouse whose non-chatbot interface morphs from a live Open-Meteo Austin microgrid monitor into an active sealed-bid Pareto negotiation arena. Independent **Suncrest Solar Co-op** and **Metro EV Fleet Depot** origins negotiate through **ClearGrid Arbiter** (backed by a live CORS JSON-RPC MCP Cloudflare Worker) under strict protocol-enforced `sly_data` privacy compartments, interactive CRUSE SVG Pareto charts, browser-confirmed `effect: "irreversible"` settlement, Web Crypto SHA-256 + ECDSA P-256 verifiable receipts, and a reusable Apache-2.0 zero-dependency ES module library (`packages/wwaw-adaptive-arbiter`).

### Demo Money Shot (~15 Seconds)
1. Visitor opens **WattMesh** with **zero login wall and zero API key** to a live Open-Meteo Austin microgrid monitor displaying current temperature (`°C`), solar irradiance (`W/m²`), and 24-hour feeder shortfall.
2. Visitor clicks the `17:00 Peak` hour and toggles **`Zero Diesel`**.
3. Without opening a chatbox, `wwaw-morph.js` immediately morphs the page from `monitor` mode into `negotiate` mode (the 4-Origin Sealed-Bid Arena), triggering consent cards (`onConsent`), computing the Pareto-optimal Solar + V2G split via ClearGrid Arbiter, rendering an interactive CRUSE SVG Pareto chart (`¢/kWh` vs. `kg CO₂` avoided), and updating the real-time **`sly_data` Privacy Audit Drawer** (`0 private fields leaked`).
4. Visitor clicks **`Settle Peak Dispatch`** (or delegates via BYOK/Otari agent runtime), pausing on a real browser confirmation modal (`effect: "irreversible"`, `onActionConfirm` — declining executes nothing) before issuing a verifiable **ECDSA P-256 + SHA-256** settlement receipt (`kW peak shaved · ¢/kWh cleared · kg CO₂ avoided`).

---

## 2. Architectural Approach & Monorepo Topology

WattMesh uses **Approach A: Monorepo Source + Deterministic Origin Assembler** with zero frontend bundler:

- Every browser module — Cognizant's vendored WWAW runtime, our reusable `packages/wwaw-adaptive-arbiter`, `site-actions.js`, `bridge/bridge-actions.js`, `sites/dispatch/data/*`, and Step 1.5's `frontend-ui` scripts — executes natively as standard browser ES modules. This preserves exact parity with Cognizant's Trusted Types rules (no `?v=` or bundler-rewritten URLs) and eliminates manifest/bridge path drift.
- **Configurable Origin & MCP URLs (Guardrail #1):** `config/origins.json` defines default production and local URLs for all 4 origins and the `/mcp` Worker. Environment variables (`WATTMESH_DISPATCH_URL`, `WATTMESH_SOLAR_URL`, `WATTMESH_EVFLEET_URL`, `WATTMESH_ARBITER_URL`, `WATTMESH_MCP_URL`) override any URL at assembly time so subdomain collisions on `*.pages.dev` or `*.workers.dev` require zero source edits.
- **Placeholder-Safe `tokens.css` (Refinement #2):** `scripts/assemble-sites.mjs` copies `sites/shared/tokens.css` (authored in Step 1.5 `frontend-ui`) into each `dist/<site>/tokens.css` when present, and emits a minimal valid fallback stylesheet when absent so Subsystems 1–4 build and pass tests independently of Step 1.5.
- **Local DevDependencies (Refinement #3):** Root `package.json` pins `typescript` (`^5.7.3`), `@types/node` (`^22.10.0`), and `wrangler` (`^4.0.0`) as local `devDependencies` (run via `npx tsc --noEmit` and `npx wrangler`), never assuming global binaries.
- **Pure Static BYOK + Keyless Deterministic Workbench (Guardrail #3):** No `publisher_funded` Cloudflare Workers AI proxy is deployed. Core Open-Meteo monitoring, adaptive UI morphing, deterministic Pareto clearing preview, `sly_data` audit log, and Web Crypto receipts work keyless on load with `$0` quota risk across Jan 11–18, 2027. Entering any BYOK key (`Connect with Otari` US/EU OAuth PKCE, OpenRouter, OpenAI, Anthropic, Google AI Studio Gemini) runs live multi-agent browser LLM orchestration across all 4 origins.

### Repository Layout

```text
Dotman-Bei/wattmesh/
├── package.json                         # ESM root, node >=22, local devDeps: typescript, wrangler
├── tsconfig.json                        # strict: true, checkJs: true, allowJs: true, noEmit: true
├── config/
│   └── origins.json                     # Configurable local & production URLs for 4 origins + /mcp
├── packages/
│   └── wwaw-adaptive-arbiter/           # Subsystem 1 (oss-toolkit) — Apache-2.0 zero-dep browser ESM
│       ├── package.json
│       ├── LICENSE                      # Apache-2.0
│       ├── README.md                    # Locked schema R8-minimal v1
│       ├── index.js                     # Barrel exports
│       ├── index.d.ts                   # Strict TypeScript declarations
│       ├── wwaw-morph.js                # Spec §7 adaptive UI mode & CRUSE controller
│       └── wwaw-sealed-arbiter.js       # Pareto clearing, sly_data leak auditor, ECDSA/SHA-256 receipts
├── workers/
│   └── mcp/                             # Subsystem 2 (mcp-worker) — Stateless CORS MCP Worker ($0)
│       ├── wrangler.toml
│       └── src/
│           ├── mcp-handler.js           # Pure Fetch Request -> Response JSON-RPC 2.0 handler (testable in Node)
│           └── worker.js                # Cloudflare Worker entry exporting { fetch }
├── vendor/
│   └── wwaw-runtime/                    # Verbatim Cognizant skills/agentify-website/runtime/ (2775370b)
├── shared/
│   └── open-meteo.js                    # Live api.open-meteo.com client + verified deterministic offline fixtures
├── sites/                               # Subsystem 3 (agentic-sites) & Subsystem 4 (frontend-data)
│   ├── shared/
│   │   └── tokens.css                   # Created by Step 1.5 (frontend-ui); assembler handles absence cleanly
│   ├── dispatch/                        # Origin 1 (Primary): wattmesh_dispatch
│   │   ├── data/                        # Subsystem 4 (frontend-data): store, morph-bridge, runtime-bridge, index
│   │   ├── agent-manifest.template.json
│   │   ├── wattmesh_dispatch.network.template.json
│   │   ├── links.template.json
│   │   ├── agent-card.template.json
│   │   ├── site-actions.js
│   │   ├── bridge/
│   │   │   ├── action-bridge.html
│   │   │   ├── agent-manifest.json
│   │   │   └── bridge-actions.js
│   │   ├── _headers
│   │   ├── index.html                   # Minimal conformance shell (replaced/styled by Step 1.5 frontend-ui)
│   │   └── console.html                 # Dedicated workbench shell (styled by Step 1.5 frontend-ui)
│   ├── solar-coop/                      # Origin 2 (Peer 1): suncrest_solar_coop
│   ├── ev-fleet/                        # Origin 3 (Peer 2): metro_ev_fleet
│   └── arbiter/                         # Origin 4 (Peer 3): cleargrid_arbiter
├── scripts/                             # Assembly, local mesh server & conformance runner
│   ├── fetch-cognizant-runtime.mjs      # Pins & verifies vendor/wwaw-runtime/ from 2775370b
│   ├── assemble-sites.mjs               # Builds dist/{dispatch,solar-coop,ev-fleet,arbiter}/
│   ├── serve-mesh.mjs                   # Serves 4 distinct local origins + local /mcp for dev & Stage 1
│   └── run-conformance.mjs              # Runs Cognizant conformance/check_site.mjs (Windows probe + args)
├── .github/workflows/
│   └── conformance.yml                  # Ubuntu Node 22 + Chromium Stage-1 conformance CI fallback
├── tests/                               # Node v22 node:test suites per subsystem
├── dist/                                # Git-ignored assembled deploy artifacts
├── docs/
│   ├── build/specs/                     # This spec
│   ├── build/plans/                     # 5 subsystem plans (+ Step 1.5 frontend-ui plan)
│   ├── build/manifest.json              # Validated task DAG
│   └── gates/submission-draft.md        # Pre-filled Devpost submission draft
└── README.md                            # Locked schema R1-web-app v1
```

---

## 3. Subsystem Decomposition

| # | Subsystem | Plan File | Owned Surface | Depends On |
|---|---|---|---|---|
| 1 | `oss-toolkit` | `docs/build/plans/2026-12-25-oss-toolkit.md` | Root `package.json`, `tsconfig.json`, `packages/wwaw-adaptive-arbiter/*` (`wwaw-morph.js`, `wwaw-sealed-arbiter.js`, `.d.ts`, Apache-2.0 `LICENSE`, R8 `README.md`) | — |
| 2 | `mcp-worker` | `docs/build/plans/2026-12-25-mcp-worker.md` | `workers/mcp/wrangler.toml`, `workers/mcp/src/mcp-handler.js`, `workers/mcp/src/worker.js`, unit & CORS/JSON-RPC tests | `oss-toolkit` |
| 3 | `agentic-sites` | `docs/build/plans/2026-12-25-agentic-sites.md` | `config/origins.json`, `vendor/wwaw-runtime/`, `shared/open-meteo.js`, 4 sites (`dispatch`, `solar-coop`, `ev-fleet`, `arbiter`) manifests/networks/actions/bridges/agent-cards/`_headers`, `scripts/assemble-sites.mjs` | `oss-toolkit`, `mcp-worker` |
| 4 | `frontend-data` | `docs/build/plans/2026-12-25-frontend-data.md` | `sites/dispatch/data/{grid-store.js,morph-bridge.js,runtime-bridge.js,index.js}` — full reactive state, keyless live workbench, WWAW runtime hooks (`onActionConfirm`, `onConsent`, `sly_data` audit log, Web Crypto receipt verification) | `oss-toolkit`, `agentic-sites` |
| 1.5 | `frontend-ui` *(deferred)* | Authored by Step 1.5 `/frontend-taste` | `docs/design/frontend-reference.md`, `sites/shared/tokens.css`, landing page + full workbench UI + coherent peer pages consuming `frontend-data` `Provides:` verbatim | `frontend-data` |
| 5 | `conformance-and-deploy` | `docs/build/plans/2026-12-25-conformance-and-deploy.md` | `scripts/serve-mesh.mjs`, `scripts/run-conformance.mjs`, `.github/workflows/conformance.yml`, root `README.md` (`R1-web-app v1`), and 5 `human_gate: true` deploy/conformance/repo-public/Devpost tasks | `agentic-sites`, `frontend-data`, `mcp-worker` |

---

## 4. Detailed Technical Contracts

### 4.1 Subsystem 1: `packages/wwaw-adaptive-arbiter` (`oss-toolkit`)

Zero runtime npm dependencies; standard browser ES modules usable via native `<script type="module">` or Node ≥ 22, licensed Apache-2.0, with strict `index.d.ts`.

#### Module A: `wwaw-morph.js` (Spec §7 Non-Chatbot Adaptive UI Controller)
- **Exports:**
  - `MORPH_MODES`: `{ MONITOR: "monitor", NEGOTIATE: "negotiate", SETTLED: "settled" }`
  - `inferMorphMode(signals)` — pure function mapping `{ selectedPeakHour: number | null, deficitKw: number, zeroDiesel: boolean, hasSettledReceipt: boolean, activeCruseCount: number }` to `{ mode, reason, suggestedPanels }`:
    - If `hasSettledReceipt` → `"settled"` (`suggestedPanels: ["telemetry", "pareto", "audit", "receipt"]`).
    - Else if `selectedPeakHour !== null || deficitKw > 0 || zeroDiesel || activeCruseCount > 0` → `"negotiate"` (`suggestedPanels: ["telemetry", "peers", "pareto", "audit"]`).
    - Else → `"monitor"` (`suggestedPanels: ["telemetry"]`).
  - `normalizeCrusePayload(payload)` — validates WWAW CRUSE v1 payloads (`{ version: 1, components: [...] }`), accepts supported `kind` values (`form`, `choice`, `table`, `chart`, `info`, `report`, `html`, `confirm`, `action`), clamps charts to max `8` series / `120` labels, and strips unsafe tags/attributes for Trusted-Types safety (never uses `innerHTML`).
  - `createMorphController({ initialSignals, onMorph })` — stateful controller exposing:
    - `recordSignal(partialSignals)` → recomputes mode via `inferMorphMode`, emits transition record `{ prevMode, nextMode, reason, suggestedPanels, timestamp }` if changed.
    - `ingestCruse(payload)` → normalizes CRUSE payload, records `activeCruseCount`, updates stored CRUSE components, triggers morph if transitioning out of `monitor`.
    - `bindRoot(element)` → safely updates `data-wwaw-mode`, `data-wwaw-panels`, and `aria-live` status via DOM attributes only (100% Trusted-Types safe, zero `innerHTML`).
    - `getSnapshot()` / `subscribe(listener)` / `reset()`.

#### Module B: `wwaw-sealed-arbiter.js` (Deterministic Sealed-Bid Pareto Clearing, `sly_data` Auditor & Web Crypto Receipts)
- **Constants:**
  - `DIESEL_KG_CO2_PER_KWH = 0.625` (standard diesel peaker emissions factor).
  - `PRIVATE_FIELD_REGISTRY`: default sensitive keys across WattMesh origins (`max_clearing_cents_kwh`, `critical_feeder_id`, `utility_budget_cap_usd`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`).
- **Exports:**
  - `clearSealedBids({ deficitKw, buyerCeilingCentsKwh, policyMaxCentsKwh, zeroDiesel, weights, offers })`:
    - Validates inputs cleanly (returns `{ ok: false, reason, field }` on invalid numbers — never throws for domain validation).
    - Each offer has `{ originId, providerName, assetType: "solar_battery" | "v2g_fleet", availableKw, askCentsKwh, carbonKgPerKwh, reserveCentsKwh?, reserveCommitmentSha256?, maxRampPct? }`.
    - **Privacy-preserving optional bounds:** Both `buyerCeilingCentsKwh` and per-offer `reserveCentsKwh` are **optional** so the same pure engine runs both on public sealed offer envelopes (over MCP/LLM where private `sly_data` is never transmitted; `reserveCentsKwh` defaults to `askCentsKwh` and ceiling defaults to `policyMaxCentsKwh ?? 45`) and locally in the visitor's browser workbench where the buyer's local `sly_data` ceiling (`max_clearing_cents_kwh`) is enforced strictly client-side without leaving the browser.
    - Computes feasible sealed-bid allocations where every accepted provider satisfies `effectiveReserve <= effectiveCeiling`.
    - Evaluates candidate allocation splits across `0%..100%` solar/V2G ratio in `5%` increments (21 grid candidates) + exact corner solutions, scores each on 3 normalized objectives:
      1. **Cost (`¢/kWh`)** — uniform sealed clearing price `clearingCentsKwh = max(maxAcceptedReserve, min(effectiveCeiling, weightedAsk))` strictly bounded in `[maxAcceptedReserve, effectiveCeiling]`.
      2. **Carbon Avoided (`kg CO₂`)** — `clearedKw * (DIESEL_KG_CO2_PER_KWH - weightedAssetCarbon)`.
      3. **Shortfall Closure & Fairness** — minimizes unmet `kW` and balances stress across cooperative battery vs. V2G fleet (`zeroDiesel === true` heavily prioritizes closing 100% of deficit without diesel peaker fallback).
    - Extracts the exact **non-dominated Pareto frontier** (`frontier: Array<{ id, label, solarKw, v2gKw, dieselKw, clearingCentsKwh, totalCostUsd, co2AvoidedKg, fairnessScore, paretoOptimal: true }>`) and selects the unique deterministic optimum matching `weights` (`{ costWeight, carbonWeight, fairnessWeight }`, normalized to sum `1.0`, deterministic tie-break by lowest `dieselKw` → lowest `clearingCentsKwh` → highest `solarKw`).
    - Builds a ready-to-render **CRUSE v1 `chart` payload** (`chartType: "bar"`, labels = frontier points, series = `Clearing Price (c/kWh)` & `CO2 Avoided (kg)`).
    - Returns `{ ok: true, cleared, frontier, cruseChart, infeasibleReason: null }` (and strips all raw `reserveCentsKwh` and `buyerCeilingCentsKwh` from the returned public `cleared` summary, emitting only `clearingCentsKwh`, `withinBuyerCeiling`, and commitment digests!).
  - `auditBoundary({ direction, targetOrigin, payload, allowedFields, privateFields })`:
    - Recursively traverses `payload` keys and string values (checking key names AND serialized text matches against `privateFields` names/sentinel values).
    - Returns `{ ok: leakCount === 0, timestamp, direction, targetOrigin, allowedFields, presentFields, blockedPrivateFields, leakedFields, leakCount, disclosure }`.
    - `disclosure` carries the exact honest protocol scope statement (Refinement #1).
  - `canonicalStringify(value)` — deterministic sorted-key JSON serialization for stable SHA-256 hashing.
  - `sha256Hex(input)` — uses standard Web Crypto `crypto.subtle.digest("SHA-256", ...)`.
  - `createReceiptKeyPair()` — generates an ephemeral in-browser Web Crypto `ECDSA` `P-256` key pair and exports `{ publicKeyJwk, keyFingerprint, privateKey, publicKey }`.
  - `signDispatchReceipt({ settlement, auditSummary, keyPair })` — creates canonical settlement payload, computes `payloadHashSha256`, signs with `ECDSA / P-256 / SHA-256`, returns `{ version: 1, receiptId, issuedAt, settlement, auditDigestSha256, payloadHashSha256, signatureBase64Url, publicKeyJwk, keyFingerprint, algorithm: "ECDSA-P256-SHA256" }`.
  - `verifyDispatchReceipt(receipt)` — independently recomputes `payloadHashSha256`, imports `receipt.publicKeyJwk`, verifies `signatureBase64Url` via `crypto.subtle.verify`, and returns `{ valid: boolean, payloadHashMatches: boolean, signatureValid: boolean, keyFingerprint, reason }`.

---

### 4.2 Subsystem 2: `workers/mcp` (`mcp-worker`)

Stateless Cloudflare Worker (`$0` free tier, 100k requests/day, zero KV/D1/secrets) providing real browser-CORS MCP interoperability for `ClearGrid Arbiter` (`Origin 4`) and external MCP clients.

- **Routes:**
  - `OPTIONS /mcp` → `204 No Content` with `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: POST, GET, OPTIONS`, `Access-Control-Allow-Headers: Content-Type, Authorization`, `Access-Control-Max-Age: 86400`.
  - `GET /health` → `200 OK` JSON `{ ok: true, service: "wattmesh-cleargrid-mcp", protocol: "2025-03-26", tools: ["clear_sealed_pareto_bids", "verify_dispatch_receipt", "estimate_diesel_offset"] }` with `Access-Control-Allow-Origin: *`.
  - `POST /mcp` → JSON-RPC 2.0 handler supporting:
    - `initialize` → returns `protocolVersion: "2025-03-26"`, `serverInfo: { name: "wattmesh-cleargrid-mcp", version: "1.0.0" }`, `capabilities: { tools: { listChanged: false } }`.
    - `notifications/initialized` → `202 Accepted` empty body with CORS headers.
    - `tools/list` → returns all 3 tool definitions with strict WWAW-compatible JSON schemas:
      1. `clear_sealed_pareto_bids` — deterministic Pareto clearing over public sealed offer envelopes (`originId`, `providerName`, `assetType`, `availableKw`, `askCentsKwh`, `carbonKgPerKwh`, optional `reserveCommitmentSha256`) + `deficitKw` + optional public `policyMaxCentsKwh` + `zeroDiesel` + `weights`. **Never requires, accepts, or returns private `sly_data` fields** (`max_clearing_cents_kwh`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`); the visitor's browser applies buyer-local `max_clearing_cents_kwh` enforcement client-side after receiving the Pareto frontier.
      2. `verify_dispatch_receipt` — cryptographically verifies an ECDSA P-256 + SHA-256 settlement receipt using Web Crypto (`crypto.subtle`) inside the Worker.
      3. `estimate_diesel_offset` — computes avoided diesel peaker fuel (`L`), `kg CO₂` avoided, and peak-shaving margin for a given `kW` and duration (`hours`).
    - `tools/call` → dispatches the requested tool, returning standard MCP `{ content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result, isError: !result.ok }`.
    - Unknown methods/tools return JSON-RPC error (`-32601` / `-32602`) **still carrying `Access-Control-Allow-Origin: *`**.

---

### 4.3 Subsystem 3: 4-Origin WWAW MVP Profile 0.3 Mesh (`agentic-sites`)

#### Vendored Cognizant Browser Runtime
- `scripts/fetch-cognizant-runtime.mjs` fetches the exact `skills/agentify-website/runtime/` tree (33 JS files + `generated/*` + `LICENSE.txt` + `README.md`) pinned to `cognizant-ai-labs/agentic-web` commit `2775370b561495317472a1edaf879d1dbf28f353` into `vendor/wwaw-runtime/` and verifies file count + key exports (`boot`, `Engine`, `sandbox-worker.js`, `action-bridge.js`, `trusted-types.js`). `vendor/wwaw-runtime/` is committed verbatim and never hand-edited.

#### Live Open-Meteo Telemetry (`shared/open-meteo.js`)
- Queries `https://api.open-meteo.com/v1/forecast?latitude=<lat>&longitude=<lon>&hourly=temperature_2m,shortwave_radiation&forecast_days=1&timezone=auto` (`Access-Control-Allow-Origin: *`, zero key).
- City presets: `austin` (default, `30.27, -97.74`, `"Austin, TX"`), `phoenix` (`33.45, -112.07`, `"Phoenix, AZ"`), `sandiego` (`32.72, -117.16`, `"San Diego, CA"`), `berlin` (`52.52, 13.41`, `"Berlin, DE"`).
- Uses `AbortController` (`4000 ms` timeout). On network error, non-200 response, or malformed payload, deterministically returns the bundled verified fixture for that city (`source: "offline-fixture"`, `fetchedAt`), guaranteeing zero Stage 1 flakiness.
- Derives 24 hourly grid records: `{ hour, label, temperatureC, shortwaveWm2, projectedLoadKw, solarBaselineKw, netDeficitKw, peakSeverity: "calm" | "elevated" | "peak" }`.

#### The 4 Independent Origins (Configurable via `config/origins.json` & `WATTMESH_*_URL`)

| Origin Key | Default Production URL | Default Local URL (distinct hosts per cookie rule) | Network Name (`R1` ASCII) | Front Agent | Agents | Grounded Capabilities |
|---|---|---|---|---|---|---|
| `dispatch` *(Primary)* | `https://wattmesh.pages.dev` | `http://127.0.0.1:4101` | `wattmesh_dispatch` | `grid_coordinator` | `grid_coordinator`, `forecast_analyst`, `mandate_negotiator`, `settlement_officer` (4 agents) | `site-actions.js`: `get_grid_state` (read), `fetch_live_forecast` (read), `set_grid_focus` (write), `run_pareto_preview` (read), `commit_dispatch_settlement` (`irreversible`); Peer links to `solar-coop`, `ev-fleet`, `arbiter` |
| `solar-coop` *(Peer 1)* | `https://wattmesh-solar.pages.dev` | `http://localhost:4102` | `suncrest_solar_coop` | `solar_coop_coordinator` | `solar_coop_coordinator`, `battery_dispatch_planner` (2 agents) | `site-actions.js` + `bridge/bridge-actions.js`: `get_solar_supply_offer` (`read`, `availability: "bridge"`, `callerOrigins: ["*"]`) |
| `ev-fleet` *(Peer 2)* | `https://wattmesh-evfleet.pages.dev` | `http://[::1]:4103` | `metro_ev_fleet` | `ev_fleet_coordinator` | `ev_fleet_coordinator`, `v2g_window_scheduler` (2 agents) | `site-actions.js` + `bridge/bridge-actions.js`: `get_v2g_discharge_offer` (`read`, `availability: "bridge"`, `callerOrigins: ["*"]`) |
| `arbiter` *(Peer 3)* | `https://wattmesh-arbiter.pages.dev` | `http://127.0.0.1:4104` | `cleargrid_arbiter` | `arbiter_coordinator` | `arbiter_coordinator`, `pareto_clearing_specialist` (2 agents) | Live CORS MCP binding `{ url: "<MCP_URL>", tools: ["clear_sealed_pareto_bids", "verify_dispatch_receipt", "estimate_diesel_offset"] }` + `site-actions.js` & `bridge/bridge-actions.js`: `evaluate_sealed_clearing` (`read`, `availability: "bridge"`, `callerOrigins: ["*"]`) |

*(Note: `127.0.0.1`, `localhost`, and `[::1]` provide 3 distinct loopback hostnames; `arbiter` on `127.0.0.1:4104` uses a separate origin port and shares zero private dispatch `localStorage` because all `sly_data` stays memory-scoped per turn.)*

#### Exact WWAW MVP 0.3 Compliance Per Origin
- `llm_router`: `{ "base_url": "https://api.otari.ai/api/v1", "mock": false, "byok_router": "https://api.otari.ai/api/v1" }`; `llm_config.model_name`: `"alibaba/qwen3.8-flash"` (avoids Otari `max_tokens` HTTP 400 bug).
- `peer_policy`: `dispatch` uses `mode: "closed"` with `allowed_peers` listing the 3 configured peer origins; peers use `mode: "closed"`, `allowed_peers: []`.
- `linking`: `protocol: "nsdeploy-link/v1"` + generated `/.well-known/nsdeploy.json`, `/.well-known/nsdeploy-agent.json`, `/agent-mcp.json`, `/links.json`, and `/.well-known/agent-card.json` (A2A Agent Card + NANDA-compatible `agentFacts` section: `id`, `handle`, `owner`, `endpoint`, `capabilities`).
- `_headers` (Cloudflare Pages):
  - `Access-Control-Allow-Origin: *` on `/agent-manifest.json`, `/<network>.network.json`, `/links.json`, `/agent-mcp.json`, `/.well-known/nsdeploy.json`, `/.well-known/nsdeploy-agent.json`, `/.well-known/agent-card.json`.
  - `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'` on `/runtime/sandbox-worker.js`.
  - Zero `X-Frame-Options` or restrictive `frame-ancestors` on `/bridge/action-bridge.html`.
- All `inputSchema` objects strictly obey WWAW's allowed JSON Schema keyword subset (zero `"pattern"`, `additionalProperties: false`, max depth ≤ 8). All validation errors return `{ ok: false, reason, field }` rather than throwing.
- All agent instruction lengths stay `< 3,500` chars; total system prompt + tool schemas `< 12,000` chars. Internal and peer delegation parameters are named `"request"`.

---

### 4.4 Honest `sly_data` Privacy Compartment Contract (Refinement #1)

- **Strict `N11` Allow-List Rules (Zero `true` or `"*"` Wildcards):**
  - `wattmesh_dispatch` (`grid_coordinator` & `mandate_negotiator`):
    - Private buyer `sly_data` compartment: `["max_clearing_cents_kwh", "critical_feeder_id", "utility_budget_cap_usd"]`.
    - `allow.to_downstream.sly_data`: **`false`** on every peer network invocation (zero buyer ceiling/feeder/budget fields travel to any peer network).
    - `allow.from_downstream.sly_data`: `["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"]`.
    - `allow.to_upstream.sly_data`: `["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"]`.
  - `suncrest_solar_coop`:
    - Private peer `sly_data` compartment: `["member_reserve_cents_kwh"]` — used internally when pricing supply offers; `allow.to_upstream.sly_data: ["sealed_audit_digest"]` ONLY.
  - `metro_ev_fleet`:
    - Private peer `sly_data` compartment: `["route_schedule_ids", "min_soc_floor_pct"]` — used internally when computing discharge availability; `allow.to_upstream.sly_data: ["sealed_audit_digest"]` ONLY.
  - `cleargrid_arbiter`:
    - `allow.to_upstream.sly_data: ["clearing_receipt_id", "clearing_hash_sha256", "sealed_audit_digest"]`.
- **Mandatory Honest Disclosure Wording (verbatim in Spec, Audit Drawer UI copy, and README):**
  > *"Privacy scope: Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (`max_clearing_cents_kwh`, `critical_feeder_id`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`) are enforced as protocol-level `sly_data` compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or `to_upstream`/`from_downstream` allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools."*

---

## 5. Frontend contract

*(Strict separation for Step 1.5 `/frontend-taste`: this section defines ONLY pages, routes, semantic morph states, data flows, user actions, conformance hooks, and `frontend-data` `Provides:` contracts. All visual layout, color palette, typography, spacing, motion, and component styling belong strictly to Step 1.5.)*

### 5.1 Pages & Routes

1. **Primary Landing + Embedded Live Console (`/` — `sites/dispatch/index.html`):**
   - Full product landing experience (designed by Step 1.5 to its chosen seesaw reference) **plus** the live interactive Microgrid Monitor / Adaptive Negotiation Arena and `#agent-app` WWAW runtime mounted in **light DOM** directly on `/`.
   - **Stage 1 Invariant:** Because `conformance/check_site.mjs` visits `/` and **never follows links to other pages**, `/` MUST mount `#agent-app` (containing `#ns-key`, `#ns-apply`, `#ns-input`, `#ns-send` with `data-agent-check` attributes) and the primary non-chatbot trigger (`data-agent-check="start"`) directly in light DOM on `/`, without any login wall, paywall, or closed shadow DOM.
   - Includes a direct navigation CTA to `/console.html`.
2. **Dedicated Full Workbench App (`/console.html` — `sites/dispatch/console.html`):**
   - Dedicated full-viewport adaptive Microgrid Monitor ↔ Sealed-Bid Negotiation Arena sharing the exact same `sites/dispatch/data/index.js` controller, `#agent-app` runtime, and Step 1.5 `sites/shared/tokens.css`.
3. **Companion Peer Status Pages (`/` on `solar-coop`, `ev-fleet`, `arbiter`):**
   - Minimal coherent status & live capability pages loading `tokens.css` + mounting `#agent-app` in light DOM so each peer origin is human-legible to judges AND independently passes `conformance/check_site.mjs`.

### 5.2 Semantic Morph States (`data-wwaw-mode`)

1. **`monitor` (Initial Keyless Load):**
   - Displays selected city (`Austin, TX` default), telemetry source badge (`live-open-meteo` or `offline-fixture`), current temperature (`°C`), solar irradiance (`W/m²`), 24-hour hourly load/solar/deficit series, and interactive hour selector.
   - Displays private utility ceiling control (`max_clearing_cents_kwh`, default `24¢/kWh`, tagged as `sly_data` local-only).
   - Displays primary non-chatbot action button (`data-agent-check="start"`, safe label `"Analyze Peak Window"`).
2. **`negotiate` (Auto-Morphed on Implied Context):**
   - Triggered automatically when the visitor clicks a peak hour (e.g., `17:00`), drags `deficitKw > 0`, toggles `Zero Diesel`, changes objective weights (`costWeight` / `carbonWeight` / `fairnessWeight`), or clicks `"Analyze Peak Window"`.
   - Displays:
     - **3 Federated Peer Status & Offer Cards** (`Suncrest Solar Co-op`, `Metro EV Fleet Depot`, `ClearGrid Arbiter`) showing origin URL, available `kW`, sealed commitment digest, and live bridge/MCP status.
     - **CRUSE SVG Pareto Frontier Chart** (bar/line comparison of candidate Solar/V2G/Diesel splits by `¢/kWh` and `kg CO₂` avoided; visitor can inspect/select Pareto alternatives).
     - **`sly_data` Privacy Audit Drawer** displaying per-origin audit entries (`0 private fields leaked`, blocked private field badges, allowed fields list, and the verbatim Honest Disclosure statement from §4.4).
     - **`Settle Peak Dispatch` Trigger** calling `requestSettlement()` (routes through the real browser `onActionConfirm` modal).
3. **`settled` (Post-Confirmation Receipt View):**
   - Displays confirmed dispatch summary (`clearedKw`, `solarKw`, `v2gKw`, `dieselKw`, `clearingCentsKwh`, `totalCostUsd`, `co2AvoidedKg`), cryptographic receipt fields (`receiptId`, `payloadHashSha256`, `keyFingerprint`, `signatureBase64Url` truncated preview), **`Verify Signature`** action (calls `verifyCurrentReceipt()` and shows live cryptographic result), and **`Reset to Monitor`** action (`resetArena()`).

### 5.3 Mandatory Modal & Conformance Hook Contracts

- **Stage 1 Light-DOM Marks (required on `/` and `/console.html`, never closed shadow DOM):**
  - `#agent-app` containing `data-ns-slot="header"`, `data-ns-slot="chat"`, `data-ns-slot="agents"`, `data-ns-slot="settings"`.
  - `#ns-key` (`data-agent-check="key"`), `#ns-apply` (`data-agent-check="key-save"`), `#ns-input` (`data-agent-check="input"`), `#ns-send` (`data-agent-check="send"`).
  - Non-chatbot trigger button with `data-agent-check="start"` using neutral verb (`"Analyze Peak Window"` — NEVER `sign in`, `log in`, `connect with`, `pay`, `buy`, `checkout`, `delete`, or `remove`).
- **Irreversible Action Confirmation Modal (`onActionConfirm` — `P4`):**
  - Triggered whenever `commit_dispatch_settlement` runs (either from keyless workbench `requestSettlement()` or live LLM agent tool call).
  - Displays proposed `kW` split, clearing price (`¢/kWh`), `kg CO₂` avoided, and irreversible-action warning.
  - Exposes **`Confirm Dispatch Settlement`** (`resolve(true)`) and **`Decline`** (`resolve(false)`); pressing **`Escape`** or backdrop close resolves `false` with zero state mutation.
- **Peer Consent Card (`onConsent` — `P5`):**
  - Triggered before contacting any partner origin (`suncrest_solar_coop`, `metro_ev_fleet`, `cleargrid_arbiter`).
  - Displays peer origin URL, truncated request preview (`≤ 140` chars, zero PII), and 3 choices: **`Allow Once`** (`"allow"`), **`Always Allow`** (`"always"`), **`Decline`** (`"decline"`).

### 5.4 Exact `frontend-data` `Provides:` Contract (Consumed Verbatim by Step 1.5)

Exported from `sites/dispatch/data/index.js`:
- `createWattMeshController(options?: { origins?: OriginConfig, fetchImpl?: typeof fetch, cryptoImpl?: Crypto }) -> WattMeshController`
- `WattMeshController` methods:
  - `getState() -> WattMeshState`
  - `subscribe(listener: (state: WattMeshState) => void) -> () => void`
  - `loadTelemetry(cityId?: string) -> Promise<TelemetrySnapshot>`
  - `selectCity(cityId: string) -> Promise<TelemetrySnapshot>`
  - `selectPeakHour(hour: number) -> ParetoClearingResult`
  - `setDeficitKw(kw: number) -> ParetoClearingResult`
  - `toggleZeroDiesel(enabled?: boolean) -> ParetoClearingResult`
  - `setObjectiveWeights(weights: ObjectiveWeights) -> ParetoClearingResult`
  - `setPrivateCeiling(centsPerKwh: number) -> ParetoClearingResult`
  - `runKeylessParetoPreview() -> ParetoClearingResult`
  - `requestSettlement(confirmHandler: (summary: SettlementProposal) => Promise<boolean>) -> Promise<SettlementOutcome>`
  - `verifyCurrentReceipt() -> Promise<ReceiptVerification>`
  - `resetArena() -> void`
  - `bootAgentRuntime(rootSelector: string, hooks: { onActionConfirm: (items: unknown[]) => Promise<boolean>, onConsent: (req: ConsentRequest) => Promise<"allow" | "always" | "decline"> }) -> Promise<BootedRuntimeHandle>`
  - `getAuditLog() -> AuditEntry[]`
  - `bindMorphRoot(element: HTMLElement) -> () => void`
- `PRIVACY_DISCLOSURE_TEXT: string` (verbatim honest `sly_data` compartment statement)
- `CITY_PRESETS: readonly CityPreset[]`

---

## 6. Error Handling & Security Invariants

1. **Zero Secrets Committed or Leaked (`F1`, `P6`):** No API keys, tokens, `.env` values, or private keys exist anywhere in git, manifests, networks, or page HTML/JS. BYOK keys remain strictly in Cognizant's origin-scoped `localStorage` and go solely to the visitor's chosen LLM router.
2. **Offline / Timeout Resilience:**
   - Open-Meteo `fetch` times out at `4000 ms` and transparently falls back to verified deterministic fixtures with explicit `source: "offline-fixture"` provenance.
   - `/mcp` Worker failure on `ClearGrid Arbiter` transparently falls back to in-browser `clearSealedBids()` with `arbiterMode: "local-fallback"`.
3. **Refusal Without Throwing (`site-actions.js`):** Out-of-range inputs (e.g., negative `deficitKw`, unknown `cityId`, missing required field) return `{ ok: false, reason, field }` so Cognizant's runner reports clean validation feedback instead of `{ status: "unknown" }`.
4. **Honest Cancellation (`P4`, `P5`):** Declining `onConsent` returns `"decline"` and emits zero outbound peer requests; declining `onActionConfirm` (or pressing `Escape`) returns `false`, executes nothing, and leaves `state.receipt === null` and `state.mode !== "settled"`.

---

## 7. Testing, Type-Checking & Stage 1 Conformance Strategy

- **Static Type Safety:** `npx tsc --noEmit` (using local `typescript` devDependency with `strict: true`, `checkJs: true`, `allowJs: true`) verifies all JS modules and `packages/wwaw-adaptive-arbiter/index.d.ts` with zero `as any` casts.
- **Unit & Integration Suites (`node --test` on Node `v22.23.4`):**
  - `tests/oss-toolkit.test.mjs`: `wwaw-morph.js` transitions, CRUSE sanitization/clamping, `wwaw-sealed-arbiter.js` Pareto non-dominance, sealed ceiling/reserve bounds, `auditBoundary()` leak detection (positive & negative cases), Web Crypto ECDSA P-256 sign/verify + tamper detection.
  - `tests/mcp-worker.test.mjs`: CORS preflight (`OPTIONS`), `GET /health`, `initialize`, `tools/list`, `tools/call` for all 3 MCP tools, invalid method JSON-RPC errors still carrying `Access-Control-Allow-Origin: *`.
  - `tests/agentic-sites.test.mjs`: Open-Meteo live-parse + timeout fallback, `assemble-sites.mjs` URL injection (including env override & absent `tokens.css` fallback), manifest/network static conformance assertions (`R1` ASCII names, `N4` no `${ENV}`/local paths, `N11` zero `sly_data: true/"*"`, instruction/budget lengths, `actions.agentTools` matching `site-actions.js`, `_headers` CORS & worker CSP).
  - `tests/frontend-data.test.mjs`: `createWattMeshController` full flow (`monitor` → `negotiate` → declined confirmation leaves state untouched → accepted confirmation creates & verifies ECDSA P-256 receipt → `resetArena()`), `sly_data` audit log records `leakCount === 0`, verbatim `PRIVACY_DISCLOSURE_TEXT`.
- **Early Windows `conformance/check_site.mjs` Spike + Linux CI Fallback (Guardrail #2):**
  - `scripts/serve-mesh.mjs` serves all 4 assembled origins on distinct local origins (`127.0.0.1:4101`, `localhost:4102`, `[::1]:4103`, `127.0.0.1:4104`) plus a local `/mcp` server (`127.0.0.1:4105/mcp`) with full `_headers` CORS/CSP rules.
  - `scripts/run-conformance.mjs` downloads/caches Cognizant's `conformance/` suite (pinned to `2775370b561495317472a1edaf879d1dbf28f353` under git-ignored `.cache/conformance/`) and executes `node .cache/conformance/check_site.mjs` against local or remote URLs.
  - An early local task probes `--files-only` and `--local-site` directly on Windows Node `v22.23.4`; `.github/workflows/conformance.yml` provides an automated Ubuntu Linux + Chromium Stage-1 conformance workflow if Chrome CDP pipe cleanup misbehaves on Windows.

---

## 8. README Schemas & Human-Gated Deployment Inventory

### Locked README Schemas (`readme-schemas.md`)
- **Root `README.md`:** **`R1-web-app v1`** (no event overlay required; omits optional `## Contract addresses`).
  - Concrete heading sequence: `# WattMesh`, `## Demo`, `## What it does`, `## Quickstart`, `## Built at Open Agentic Web Challenge`, `## How it works`, `## Tech stack`, `## Run locally`, `## Roadmap`, `## License`.
  - Carries `TBD-post-build:` lines for primary URL, 3 companion peer URLs, live `/mcp` Worker URL, YouTube `< 2:00` demo video URL, and public repository URL.
- **Package `packages/wwaw-adaptive-arbiter/README.md`:** **`R8-minimal v1`**.
  - Concrete heading sequence: `# wwaw-adaptive-arbiter`, `## Demo`, `## What it does`, `## Quickstart`, `## Built at Open Agentic Web Challenge`, `## How it works`, `## License`.

### Explicit `human_gate: true` Tasks (`model_tier: top`)
1. **`conformance-and-deploy:6`** — Deploy stateless `/mcp` Cloudflare Worker via `npx wrangler deploy` (`gate_profile: "deploy"`).
2. **`conformance-and-deploy:7`** — Deploy 4 Cloudflare Pages origins (`dispatch`, `solar-coop`, `ev-fleet`, `arbiter`) via `npx wrangler pages deploy` and reconcile `config/origins.json` if any subdomain changed (`gate_profile: "deploy"`).
3. **`conformance-and-deploy:8`** — Run live Stage-1 `conformance/check_site.mjs` with a real `CONFORMANCE_OTARI_API_KEY` (or BYOK key) against all 4 deployed HTTPS origins confirming 28/28 PASS (`gate_profile: "secret"`).
4. **`conformance-and-deploy:9`** — Flip `Dotman-Bei/wattmesh` repository visibility to public for Apache-2.0 OSS community toolkit verification (`gate_profile: "account"`).
5. **`conformance-and-deploy:10`** — Finalize `docs/gates/submission-draft.md` (including Otari email + 1–2 sentence feedback if Otari used), submit Devpost entry, and optionally open community directory PR to `cognizant-ai-labs/agentic-web` `docs/agentic_websites.md` (`gate_profile: "submission"`).
