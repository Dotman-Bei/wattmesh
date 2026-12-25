# Project Brief — WattMesh

- **Date:** 2026-12-25
- **Event:** Open Agentic Web Challenge (Cognizant AI Labs) — https://cognizant-agenticweb.devpost.com/
- **Project Slug:** `wattmesh`
- **Canonical Repo:** `Dotman-Bei/wattmesh` *(upgraded from `Dotman-Bei/open-agentic-web-2026`)*
- **Resource Pack:** `docs/resources/2026-12-25-open-agentic-web/`
- **Risk Appetite:** `novel-wow`
- **Submission Deadline:** Monday, January 11, 2027 @ `8:00 am PT` (`16:00 UTC` / `5:00 pm GMT+1`)
- **Mandatory Live Uptime Window:** January 11 – January 18, 2027 (`5:00 pm PT` minimum)

---

## Problem

When heatwaves or evening peaks strain a neighborhood electric grid, utilities fire dirty diesel peaker plants or trigger rolling blackouts because independent community solar-battery co-ops and bidirectional V2G electric-vehicle fleets cannot negotiate real-time peak-shaving dispatch across separate websites without exposing private cost ceilings, member reserve prices, and vehicle route schedules. Meanwhile, almost all existing open agentic websites still bolt a static chat sidebar onto a fixed webpage instead of letting agents adapt the interface itself as conditions change.

## Solution

**WattMesh** is a 4-origin Open Agentic Web community microgrid and V2G peak-shaving clearinghouse whose non-chatbot webpage physically morphs from a live Open-Meteo solar/grid monitor into an active sealed-bid Pareto negotiation arena—matching independent Solar Co-op and EV Fleet peer origins through a deterministic Trusted Arbiter and live CORS MCP server with strict `sly_data` privacy boundaries, verifiable Web Crypto receipts, and a reusable Apache-2.0 open-source toolkit (`wwaw-morph` + `wwaw-sealed-arbiter`) for the community.

---

## Must-Have Demo Features

1. **Spec §7 Non-Chatbot Self-Adapting Microgrid Console (Keyless Live Workbench + Full Multi-Provider BYOK):**
   - Loads immediately with zero login wall and zero required API key into a calm, high-whitespace municipal microgrid monitor powered by live, zero-key CORS weather & solar irradiance data (`api.open-meteo.com`, defaulting to Austin, TX with selectable cities and a deterministic offline fixture fallback).
   - Observes implied user context and grid state (clicking a peak forecast hour, dragging the heatwave deficit slider, toggling "Zero Diesel Priority" or cost-vs-carbon weighting) to **autonomously reshape the webpage layout, active controls, and CRUSE generative UI cards** (`render_cruse` charts, tables, info cards, forms) without requiring a chat conversation.
   - Runs Cognizant's patched `agentify-website` browser runtime (`runtime/index.js`) with a clean integrated Agent Console / Settings bar exposing standard `#ns-key`/`#ns-apply`/`#ns-input`/`#ns-send` and `data-agent-check` hooks (`key`, `key-save`, `input`, `send`, `start`) for effortless **Stage 1 (`conformance/check_site.mjs`) 28/28 PASS** and zero-copy BYOK (`Connect with Otari` US/EU OAuth PKCE, OpenRouter, OpenAI, Anthropic, Gemini), plus an optional rate-limited free-tier Cloudflare Workers AI `publisher_funded` default router (gracefully falling back to BYOK).

2. **4-Origin Federated Sealed-Bid Negotiation, Strict `sly_data` Privacy Firewall & Live CORS MCP/A2A Interop:**
   - Four genuinely independent public HTTPS origins (each a standalone conforming WWAW MVP Profile 0.3 site with `Access-Control-Allow-Origin: *` and `bridge/action-bridge.html` + `bridge/bridge-actions.js`):
     1. **Primary — `WattMesh Dispatch` (`wattmesh.pages.dev`):** Municipal Microgrid Dispatcher running a multi-agent Neuro SAN `.network.json` (`grid_coordinator`, `forecast_analyst`, `mandate_negotiator`, `settlement_officer`). Keeps the utility's maximum emergency buy ceiling (`max_clearing_cents_kwh`) and critical feeder priority strictly inside browser-local `sly_data`.
     2. **Peer 1 — `Suncrest Solar Co-op` (`wattmesh-solar.pages.dev`):** Community rooftop solar & stationary battery storage cooperative computing live discharge availability from Open-Meteo `shortwave_radiation`, keeping member reserve-price floor sealed.
     3. **Peer 2 — `Metro EV Fleet Depot` (`wattmesh-evfleet.pages.dev`):** Bidirectional V2G electric bus & delivery fleet operator exposing available discharge windows (`kW`, window hours) while sealing private vehicle route schedules and minimum state-of-charge floors.
     4. **Peer 3 + Live MCP — `ClearGrid Arbiter` (`wattmesh-arbiter.pages.dev` + stateless Cloudflare Worker `/mcp`):** Deterministic Trusted Arbiter (Spec §7 / `agent-commerce-demo` architecture) computing Pareto-optimal multi-objective clearing (`¢/kWh`, kW shortfall closed, `kg CO₂` avoided vs. diesel peaker, battery fairness) without leaking buyer ceilings to sellers or seller reserve floors to the buyer, issuing a verifiable Web Crypto SHA-256 + ECDSA P-256 signed dispatch receipt, and publishing a real CORS-enabled MCP endpoint (`/mcp`) plus `/.well-known/agent-card.json` (A2A) and NANDA-compatible `AgentFacts` metadata.
   - Displays live visitor consent cards before contacting peers (`onConsent` / `P5`), a real-time **`sly_data` Non-Leak Audit Drawer** proving zero private fields crossed origin boundaries (`N11`), an interactive CRUSE SVG Pareto frontier chart, and an honest browser confirmation modal (`effect: "irreversible"`, `P4`) before committing `commit_dispatch_settlement` (executing nothing if declined).

3. **Reusable Apache-2.0 Open-Source Community Toolkit (`packages/wwaw-adaptive-arbiter`):**
   - Directly targets the Stage 2 `Potential Impact` community-tools criterion by extracting, testing, and documenting two zero-dependency browser ES modules built for WattMesh and reusable by any Open Agentic Web site:
     - **`wwaw-morph.js`:** Lightweight Spec §7 adaptive UI controller translating implied user behavior + `render_cruse` payloads into Trusted-Types-safe live DOM layout morphs.
     - **`wwaw-sealed-arbiter.js`:** Deterministic policy-bound sealed-bid Pareto clearing engine, `sly_data` allow-list leak auditor, and Web Crypto SHA-256 / ECDSA P-256 verifiable receipt signer/verifier.

---

## Target Track(s) / Bounties

- **Unified Main Competition — 1st Place Overall** (`$5,000` cash + `$1,500` Mozilla Otari credits + replica F1 helmet + Alonso & Stroll signed Aston Martin F1 cap and team pullover + social promotion).
- *(Confirmed from `tracks.md` and Official Rules §8: there are no separate sponsor side-tracks; maximum 1 prize per submission; Employee Prize excluded.)*
- **Non-Mandatory Partner Alignment Inside the Unified Entry:**
  - **Cognizant AI Labs (`agentic-web` / WWAW MVP 0.3):** Deep multi-agent HOCON/JSON, `bridge/bridge-actions.js`, `sly_data`, CRUSE generative UI, Spec §7 non-chatbot adaptive UI + deterministic trusted arbiter, 100% Stage 1 `check_site.mjs` PASS.
  - **Mozilla Otari (`otari.ai`):** Native `Connect with Otari (US/EU)` OAuth PKCE + `alibaba/qwen3.8-flash` default BYOK router (plus OpenRouter, OpenAI, Anthropic, Gemini). *(Remember Devpost rule if using Otari: include Otari account email + 1–2 sentences of constructive Otari feedback.)*
  - **MIT Media Lab NANDA:** Clean optional `/.well-known/agent-card.json` and `AgentFacts` discovery metadata (non-blocking, zero bloat).

---

## Published Judging Criteria & Weights (Verbatim — Official Rules §6)

### Stage One — Automated Pass/Fail Gate (Mandatory)
> *"The first stage will determine via pass/fail whether the Project is a conforming open agentic website as described in Submission Requirements."*

- Executed verbatim via `node conformance/check_site.mjs https://your-site.example/` across all 28 checks (`S1–P6`).

### Stage Two — Four Equally Weighted Criteria (`25%` each, Sequential Tie-Break Order)
> *"All Submissions that pass Stage One will be evaluated in Stage Two based on the following equally weighted criteria (the 'Judging Criteria'), and according to the sole and absolute discretion of the judges:"*

1. **Technological Implementation (`25%`, 1st Tie-Breaker):** *"How well is the project built, and how effectively does it use the open agentic web specification?"*
2. **Design (`25%`, 2nd Tie-Breaker):** *"Does the project deliver a complete, coherent product experience not just a technical proof of concept?"*
3. **Potential Impact (`25%`, 3rd Tie-Breaker):** *"Does the project make a credible, specific case for solving a real problem for a real audience and does the solution actually address it based on what's demonstrated? Does the project include any tools or services the Entrant built and shared with the community while creating the Project?"*
4. **Quality of the Idea (`25%`, 4th Tie-Breaker):** *"Is this a creative, non-obvious use of an open agentic website and does the team show genuine understanding of the problem space?"*

- **Tie-Breaking Rule:** Criterion 1 (`Technological Implementation`) → Criterion 2 (`Design`) → Criterion 3 (`Potential Impact`) → Criterion 4 (`Quality of the Idea`) → panel vote.

---

## Why It Wins

### Verified White-Space Gap (Live Audit of 321 Directory Sites in `docs/agentic_websites.md`)
A live keyword audit of all **321** published community sites (2026-12-25) confirmed **two simultaneous zero-competitor holes**:
- **0 of 321** sites implement a **community microgrid / V2G EV-fleet peak-shaving demand-response clearinghouse** (`microgrid`: 0, `demand response`: 0, `v2g`: 0, `ev fleet`: 0, `curtailment`: 0, `peak`: 0). Existing energy entries (`SolarSense Desk`, `HelioDesk`, `TariffLedger`) are single-home rooftop ROI calculators, and `GridShift Desk` is an AI GPU FinOps planner.
- **0 of 321** sites implement **Spec §7's headline non-chatbot self-redesigning web interface** (`non-chatbot`: 0, `redesign`: 0, `implied context`: 0, `behavior`: 0) — nearly every competitor is a static `"*-Desk"` form plus chat sidebar.
- Completely avoids the saturated categories flagged in `prior-art.md`: bare dev tools/linters (`52%`), bare security auditors/guards (`46%`), and bare directories (`17%`).

### Evidence-Bound Head-to-Head Edge vs. Strongest Shipped Competitors
- **vs. `Open Handoff` (3-origin KYB privacy mesh):** Matches and exceeds its 3-origin `sly_data` + SHA-256 receipt rigor by upgrading to **4 independent origins + real live Open-Meteo physical telemetry + live CORS MCP server + multi-objective Pareto deterministic arbitration + Spec §7 non-chatbot self-morphing UX + two reusable OSS libraries**.
- **vs. `Open Docent` (3-origin open museum federation):** Matches its real live open-data grounding (`api.open-meteo.com` verified `200 OK`, `ACAO: *`), while going far beyond read-only browsing into **multi-party sealed-bid negotiation, `sly_data` privacy firewalls, irreversible confirmed settlements, and adaptive UI**.
- **vs. `AegisWeave` / `ColdRelay Desk` / `Mandate Desk` (sealed-bid & Pareto desks):** Moves beyond synthetic procurement/cold-chain "Desk" chat dashboards into **live physical weather-driven grid physics**, **Spec §7 self-redesigning non-chatbot UX**, **live CORS MCP + A2A interoperability**, and a **drop-in Spec §7 adaptive-UI OSS runtime (`wwaw-morph.js`)**.

### 5-of-5 Judge Panel Alignment
1. **Babak Hodjat (Cognizant CAIO):** Directly brings his Spec §7 deterministic trusted-arbiter sealed-bid mandate pattern (`agent-commerce-demo`) AND Spec §7's non-chatbot self-redesigning web vision into a live browser-native 4-origin mesh.
2. **Risto Miikkulainen (UT Austin):** Multi-objective Pareto optimization + live adaptive interface reacting to user behavior—defaulting to live Austin, TX solar/temperature grid conditions.
3. **Ramesh Raskar (MIT / NANDA):** Decentralized multi-origin agent federation, cryptographic settlement provenance, strict `sly_data` data-minimization firewall, and A2A / `AgentFacts` discovery metadata.
4. **Toto Bille (Mozilla.ai / Otari):** Pure open-web browser JS, zero-copy `Connect with Otari` OAuth PKCE, multi-provider BYOK freedom, and zero-dependency Apache-2.0 reusable JS modules.
5. **Madisen Taylor (AI Commons):** Tangible `Social Good` climate impact—preventing fossil peaker emissions and blackouts via open community energy coordination rather than proprietary utility silos.

---

## Demo Money Shot (~15 Seconds)

The visitor opens **WattMesh** to a calm, sunlit Austin microgrid monitor pulling live Open-Meteo solar irradiance (`W/m²`) and temperature (`°C`)—no chatbox in sight. They click the `5:00 PM Peak` bar and toggle **`Zero Diesel`**; instantaneously, **the entire webpage physically morphs** into an active Sealed-Bid Negotiation Arena, pops transparent consent cards to query independent **Suncrest Solar Co-op** and **Metro EV Fleet Depot** origins, clears a Pareto-optimal split through **ClearGrid Arbiter** via live CRUSE SVG charts while the **`sly_data` Privacy Proof** flashes `0 private fields leaked (max_clearing_cents_kwh & fleet_routes sealed)`, and pauses on a clean browser confirmation modal before stamping a verifiable ECDSA/SHA-256 settlement receipt (`142 kW peak shaved · 89 kg CO₂ avoided`).

---

## Out of Scope (Explicit)

- No real utility SCADA, IEEE 2030.5, OCPP charger hardware control, or live ISO/ERCOT market settlement.
- No blockchain smart contracts, wallets, tokens, real payments, or custody of funds.
- No user accounts, login walls, OAuth sign-in gates, or persistent server-side databases.
- No paid API tiers, paid hosting, or server-side agent execution (all agent graphs MUST execute in the visitor's browser per Spec §3 and Stage 1 `P1`).
- No browser extensions or native desktop/mobile apps (Stage 1 runs in fresh Chrome with extensions disabled).
- No AI-generated fake website screenshots or video footage (demo video must be `< 2:00` of real browser footage per Official Rules §4 & Dec 17 FAQ).

---

## Feasibility Notes for the Architect

### 1. Host Protocol & Stage 1 Conformance (`sponsors/cognizant-agentic-web.md`)
- **Normative Target:** WWAW **MVP Profile 0.3** (`cognizant-ai-labs/agentic-web` release `0.2.3`).
- **Stage 1 Gate Command (must pass 28/28 checks `S1–P6` with zero FAILs on every deployed origin, especially primary):**
  ```shell
  node conformance/check_site.mjs http://127.0.0.1:8080/ --local-site --show-browser
  CONFORMANCE_OTARI_API_KEY=<key> node conformance/check_site.mjs https://wattmesh.pages.dev/
  ```
  *(Note from tollgate/INDEX.md: `conformance/README.md` marks Windows as untested—verify `check_site.mjs` early in Step 2 on Windows Node `v22.23.4`, with WSL/GitHub Actions Linux fallback if needed.)*
- **Browser Runtime Base:** Vendor Cognizant's patched reference runtime from `skills/agentify-website/runtime/` (NOT upstream `nsdeploy`, which lacks `website_*` tools, `sly_data`, `publisher_funded`, and `Connect with Otari`). Boot via:
  ```js
  import { boot } from "./runtime/index.js";
  const booted = await boot("#agent-app", {
    originUrl: siteBase,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
  });
  booted.engine.onActionConfirm = async (items) => { /* browser modal -> true | false */ };
  booted.engine.onConsent = async (req) => { /* consent card -> "allow" | "always" | "decline" */ };
  ```
- **Required Public Artifacts & Exact `_headers` per Origin:**
  - `/agent-manifest.json`, `/<network>.network.json`, `/links.json`, `/agent-mcp.json`, `/.well-known/nsdeploy.json`, `/.well-known/nsdeploy-agent.json`, `/.well-known/agent-card.json` — ALL served with `Access-Control-Allow-Origin: *`.
  - `/runtime/sandbox-worker.js` — served with `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`.
  - `/bridge/action-bridge.html` & `/bridge/agent-manifest.json` & `/bridge/bridge-actions.js` — NO `X-Frame-Options` or restrictive `frame-ancestors` on `/bridge/action-bridge.html`.
  - Include `<link rel="agent-manifest" href="/agent-manifest.json">` in every page `<head>`.
- **Network & Schema Hard Constraints:**
  - `networks[].name`: ASCII `[a-zA-Z0-9._-]+` only (`R1`).
  - Data-only resolved `.network.json` (`< 5 MB`), zero `${ENV}`, zero local `include` or local paths (`N4`).
  - Expanded per-agent instructions `< 5,000` chars; total system prompt + tool schemas `< 16,000` chars (`CALL_BUDGET`). Use `"request"` parameter name on internal/peer delegation. Avoid AAOSA.
  - **`sly_data` Rule (`N11`):** Every `allow.to_downstream`, `allow.to_upstream`, `allow.from_downstream` `sly_data` entry MUST be `false`, an explicit array of field names (e.g., `["max_clearing_cents_kwh", "critical_feeder_id"]`), or a mapping object. **`true` and `"*"` FAIL Stage 1.**
  - **Local Actions (`site-actions.js`):** Register via `actions.register({ name, description, effect, inputSchema, slyData, execute })`. Allowed JSON Schema keywords ONLY: `type`, `properties`, `required`, `additionalProperties` (`false` only), `items`, `enum`, `minimum`, `maximum`, `minLength`, `maxLength`, `minItems`, `maxItems`, `format` (`"date"` or `"email"` only — NO `"pattern"`), `title`, `description`, `default`, `x-*`. Max depth `8`; max return `64 KB`; never return `undefined`; return `{ ok: false, reason, field }` for validation refusals (never throw for validation).
  - **Irreversible Action Rule (`P4`):** `commit_dispatch_settlement` MUST declare `effect: "irreversible"` and open a real browser/runtime confirmation modal via `onActionConfirm` (never an LLM chat text confirmation), executing NOTHING on decline/`Escape`.
  - **Bridge Actions (`bridge/bridge-actions.js`):** `effect: "read"`, `availability: "bridge"`, `callerOrigins: ["*"]` for public reads on peer origins; exact origin list `["https://wattmesh.pages.dev"]` for any bridge write (never `"*"` on writes). Remember linking budget: max **4** partner calls per turn (WattMesh uses 3 peers, cleanly within budget), max **1** call per partner network, **90 s** turn deadline, consent card truncates request preview at **140 chars** (never put PII in peer request text).
  - **CRUSE Generative UI (`render_cruse`):** Supported `kind` values: `form`, `choice`, `table`, `chart` (`bar`/`line`, max 8 series, 120 labels), `info`, `report`, `html` (sanitized), `confirm`/`action`.
  - **Stage 1 Custom UI Discovery (`data-agent-check`):** Mount `#ns-key` (`data-agent-check="key"`), `#ns-apply` (`data-agent-check="key-save"`), `#ns-input` (`data-agent-check="input"`), `#ns-send` (`data-agent-check="send"`), and primary adaptive trigger (`data-agent-check="start"`) in light DOM (never closed shadow DOM; never label checker-clickable controls with `sign in`, `log in`, `connect with`, `pay`, `buy`, `checkout`, `delete`, or `remove`).

### 2. Pluggable Inference & Mozilla Otari (`sponsors/mozilla-otari.md`)
- **Primary BYOK Router:** `https://api.otari.ai/api/v1` (US, key prefix `otk_`) and `https://eu.api.otari.ai/api/v1` (EU, key prefix `otk_v1_eu_`), with built-in zero-copy OAuth PKCE (`Connect with Otari`) + multi-provider support (`OpenRouter`, `OpenAI`, `Anthropic`, `Google AI Studio Gemini`).
- **Default Model:** `alibaba/qwen3.8-flash` (avoids the Otari `max_tokens` HTTP 400 bug present on `alibaba/qwen3-14b` and `alibaba/qwen3-30b-a3b`). Always keep the `/api/v1` suffix on Otari URLs (plain `/v1` returns 404/CORS error).
- **Zero-Friction Keyless Experience:** Core adaptive grid monitor, live Open-Meteo forecast, and deterministic Pareto clearing preview work immediately on page load with zero API key. Optional Cloudflare Workers AI `publisher_funded: true` proxy may be added ONLY if `base_url` and `byok_router` are strictly distinct URLs and the proxy never receives/forwards visitor keys (per Spec §4 & `P2`/`P6`); static BYOK mode remains 100% self-contained at `$0` if no worker quota is desired.
- **Devpost Note (if Otari used):** Record user's Otari email + 1–2 sentences of constructive Otari feedback in `docs/gates/submission-draft.md`.

### 3. Verified Live External Data & `$0` Multi-Origin Deployment Topology
- **Live Open-Meteo API (Verified 2026-12-25: `HTTP 200`, `Access-Control-Allow-Origin: *`, ~1 KB compact JSON, zero API key):**
  - Endpoint: `https://api.open-meteo.com/v1/forecast?latitude=30.27&longitude=-97.74&hourly=temperature_2m,shortwave_radiation&forecast_days=1` (supports Austin, TX default + selectable global presets).
  - Always bundle a verified deterministic fallback snapshot in `site-actions.js` / `bridge-actions.js` so offline tests and Stage 1 headless runs never flake if Open-Meteo experiences transient latency.
- **Hosting (`$0` Budget, Live Jan 11–18+):**
  - 4 independent **Cloudflare Pages** static deployments (`wattmesh.pages.dev`, `wattmesh-solar.pages.dev`, `wattmesh-evfleet.pages.dev`, `wattmesh-arbiter.pages.dev`) serving `_headers` CORS `*` with zero cold starts and zero bot challenges.
  - 1 free-tier stateless **Cloudflare Worker** (`wattmesh-mcp.<subdomain>.workers.dev/mcp`, 100k req/day free) serving the CORS-enabled read/clear JSON-RPC MCP endpoint (`tools/list`, `tools/call`) referenced by `ClearGrid Arbiter`'s `.network.json` and `agent-mcp.json`.
  - Local multi-origin testing note: serve local origins on distinct hostnames (`127.0.0.1`, `localhost`, `[::1]`) or distinct ports with isolated localStorage/cookie checks per `cognizant-agentic-web.md` §6.
- **Multi-Site Submission Format (`event.md` §5, Discussion `46232`):** Primary URL in Devpost field = `https://wattmesh.pages.dev/`; companion 3 peer URLs + live MCP endpoint + Apache-2.0 OSS toolkit (`packages/wwaw-adaptive-arbiter`) linked in project description and `README.md`.
- **Day-1 External Dependency:** None blocking build/tests! Zero paid keys or approvals required to build, test locally, pass Stage 1 locally (with user's/CI's BYOK key), and deploy to free-tier Cloudflare Pages/Workers.
