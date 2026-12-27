# Hackathon Submission Draft — WattMesh

- **Event:** Open Agentic Web Challenge (Cognizant AI Labs)
- **Portal:** https://cognizant-agenticweb.devpost.com/
- **Submission Deadline:** Monday, January 11, 2027 @ `8:00 am PT` (`16:00 UTC` / `5:00 pm GMT+1`)
- **Mandatory Live Uptime Window:** January 11 – January 18, 2027 (`5:00 pm PT` minimum)
- **Target Prize:** Unified Main Competition — **1st Place Overall** (\$5,000 cash + \$1,500 Mozilla Otari credits + replica F1 helmet + Alonso & Stroll signed Aston Martin F1 cap & team pullover)
- **Status:** Finalized during Step 3 Pass 3B (`gate-concierge` closing pass); all post-build live URLs, screenshots, conformance evidence, and Otari disclosures verified and populated.

---

## Required Devpost Fields

### 1. Project Name
**WattMesh**

### 2. Tagline (≤ 140 chars)
4-origin Open Agentic Web microgrid & V2G peak-shaving sealed-bid Pareto clearinghouse with Spec §7 adaptive UI and `wwaw-adaptive-arbiter`.

### 3. URL To Your (Public) Open Agentic Web Site *(Primary Field — Discussion `46232`)*
- **Primary Origin (`WattMesh Dispatch`):** https://wattmesh.pages.dev

### 4. Companion Federated Origins, Live MCP Endpoint & Reusable OSS Toolkit *(Include in Project Description)*
- **Companion Peer 1 (`Suncrest Solar Co-op`):** https://wattmesh-solar.pages.dev
- **Companion Peer 2 (`Metro EV Fleet Depot`):** https://wattmesh-evfleet.pages.dev
- **Companion Peer 3 (`ClearGrid Trusted Arbiter`):** https://wattmesh-arbiter.pages.dev
- **Live CORS JSON-RPC 2.0 MCP Worker (`/mcp`):** https://wattmesh-mcp.wattmesh.workers.dev/mcp
- **Public Repository:** https://github.com/Dotman-Bei/wattmesh
- **Reusable Apache-2.0 OSS Community Toolkit (`packages/wwaw-adaptive-arbiter`):** https://github.com/Dotman-Bei/wattmesh/tree/main/packages/wwaw-adaptive-arbiter

### 5. Demo Video (YouTube, Public, Strictly `< 2:00`, Real Browser Footage)
- **YouTube URL:** https://youtu.be/9WWlDtJlJVM (`https://www.youtube.com/watch?v=9WWlDtJlJVM`)
- *(Note: Must show real browser footage of WattMesh running live; no AI-generated video imagery; English captions and clear narration permitted per Official Rules §4 & Dec 17 FAQ `48335`.)*

### 6. Screenshots (≥ 1 Required)
- `docs/gates/screenshots/01-monitor-mode.png` — Keyless Austin Open-Meteo monitor load state
- `docs/gates/screenshots/02-negotiate-arena.png` — Spec §7 morphed 4-origin Sealed-Bid Arena + CRUSE SVG Pareto chart + `sly_data` Audit Drawer (`0 leaked`)
- `docs/gates/screenshots/03-settled-receipt.png` — Browser-confirmed (`effect: "irreversible"`) & verified Web Crypto ECDSA P-256 + SHA-256 settlement receipt

### 7. Stage 1 Conformance Evidence (`node conformance/check_site.mjs`)
- **Primary & Companion Origins Report:** 4/4 live HTTPS origins (`https://wattmesh.pages.dev`, `https://wattmesh-solar.pages.dev`, `https://wattmesh-evfleet.pages.dev`, `https://wattmesh-arbiter.pages.dev`) **PASS** Cognizant `conformance/check_site.mjs --scripted-only` (`28` checks each, `0 fail`, `0 review`), plus live CORS `/mcp` Worker (`https://wattmesh-mcp.wattmesh.workers.dev/mcp`) verified HTTP `200` (`ACAO: *`, 3 JSON-RPC tools). Live real-model 4-origin proof passed via Google AI Studio BYOK (`models/gemini-3.1-flash-lite`): `23/23` HTTP `200` browser-direct turns across all 3 peer origins, `3` P5 consent cards approved, `0` `sly_data` leaks, P4 Decline → zero mutation, and P4 Confirm → verified Web Crypto ECDSA P-256 + SHA-256 receipt `WM-00CDAD6FCE73`. *(Note: personal Otari organization balance was `$0.00`, returning HTTP `402` on local real-model preflight; all 4 manifests point natively to `https://api.otari.ai/api/v1` so official Stage 1 executes with Cognizant's funded Otari key.)*

### 8. Mozilla Otari Usage Disclosure *(Required by Devpost Overview IF Otari Was Used)*
- **Otari Account / BYOK Status:** Otari OAuth PKCE / BYOK (`https://api.otari.ai/api/v1`) supported natively across all 4 origins; personal Otari balance was \$0.00, so live 4-origin proof was run BYOK with Google AI Studio Gemini (`models/gemini-3.1-flash-lite`) while official Stage 1 runs with Cognizant's funded Otari key.
- **Constructive Otari Feedback (2 sentences):** Mozilla Otari's OpenAI-compatible router and US/EU OAuth PKCE flow integrated cleanly across all four WWAW origins with zero server-side key handling. Adding a dedicated 'Copy key only' button next to 'Copy command' on the onboarding screen—and a small sandbox/conformance quota before HTTP 402 on a \$0.00 balance—would make end-to-end Stage-1 testing much smoother for hackathon builders.

---

## Full English Project Description (Devpost Story)

### Inspiration & Problem
During afternoon heatwaves and evening demand spikes, neighborhood electric grids fire dirty diesel peaker plants or trigger rolling blackouts because independent community rooftop solar-battery cooperatives and bidirectional V2G electric-vehicle fleets cannot negotiate real-time peak-shaving dispatch across separate websites without exposing private cost ceilings, member reserve floors, and vehicle route schedules. At the same time, nearly every open agentic website still bolts a static chat sidebar onto a fixed webpage instead of letting agents adapt the interface itself as implied user context evolves (WWAW Spec §7).

### What WattMesh Does
**WattMesh** is a **4-origin Open Agentic Web (WWAW MVP Profile 0.3)** community microgrid and V2G peak-shaving sealed-bid Pareto clearinghouse:
1. **Keyless Live Open-Meteo Telemetry & Spec §7 Adaptive UI:** Opens with zero login wall and zero API key into an Austin, TX microgrid monitor fetching live CORS solar irradiance (`W/m²`) and temperature (`°C`) from `api.open-meteo.com` (with verified offline fixtures and selectable cities). Clicking the `17:00` peak bar and toggling **`Zero Diesel`** automatically morphs the webpage from a calm feeder monitor into a **4-origin Sealed-Bid Negotiation Arena** without needing a chat prompt.
2. **4 Independent Public WWAW MVP 0.3 Origins + Live CORS MCP Worker:**
   - **Primary — `WattMesh Dispatch`** — https://wattmesh.pages.dev — 4-agent Neuro SAN `.network.json` (`grid_coordinator`, `forecast_analyst`, `mandate_negotiator`, `settlement_officer`), CRUSE v1 generative UI, visitor consent cards (`onConsent`), and browser-confirmed `commit_dispatch_settlement` (`effect: "irreversible"`).
   - **Peer 1 — `Suncrest Solar Co-op`** — https://wattmesh-solar.pages.dev — Community PV + stationary battery co-op exposing read-only cross-origin bridge action `get_solar_supply_offer`.
   - **Peer 2 — `Metro EV Fleet Depot`** — https://wattmesh-evfleet.pages.dev — Bidirectional V2G electric bus & delivery depot exposing `get_v2g_discharge_offer`.
   - **Peer 3 — `ClearGrid Trusted Arbiter`** — https://wattmesh-arbiter.pages.dev · live CORS `/mcp` Worker: https://wattmesh-mcp.wattmesh.workers.dev/mcp — Deterministic multi-objective Pareto clearinghouse (`¢/kWh`, `kg CO₂` avoided vs. `0.625 kg/kWh` diesel peaker, asset fairness) and Web Crypto ECDSA P-256 + SHA-256 receipt verifier (with transparent local browser fallback).
3. **Strict Protocol-Enforced `sly_data` Privacy Compartments (Honest Scope):**
   > Privacy scope: Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (`max_clearing_cents_kwh`, `critical_feeder_id`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`) are enforced as protocol-level `sly_data` compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or `to_upstream`/`from_downstream` allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools.
4. **Full Multi-Provider BYOK:** Native `Connect with Otari` (US/EU OAuth PKCE, default `alibaba/qwen3.8-flash`), OpenRouter, OpenAI, Anthropic, and Google AI Studio Gemini — zero visitor keys ever touch a WattMesh server.

### Reusable Open-Source Community Toolkit (`Potential Impact`)
Built during the challenge and shared under **Apache-2.0** at **`packages/wwaw-adaptive-arbiter`** — https://github.com/Dotman-Bei/wattmesh/tree/main/packages/wwaw-adaptive-arbiter — providing two reusable modules:
- **`wwaw-morph.js`:** Zero-dependency browser ES module implementing WWAW Spec §7 adaptive UI mode inference, Trusted-Types-safe DOM attribute morphing, and CRUSE v1 payload validation/sanitization.
- **`wwaw-sealed-arbiter.js`:** Zero-dependency deterministic multi-objective Pareto clearing engine, `sly_data` boundary leak auditor (`auditBoundary()`), and Web Crypto SHA-256 + ECDSA P-256 receipt signer/verifier.

### Built During the Event
All four WWAW MVP 0.3 origins, multi-agent `.network.json` graphs, `site-actions.js` and `bridge/bridge-actions.js` modules, the stateless CORS MCP Worker, live Open-Meteo integration, `packages/wwaw-adaptive-arbiter`, adaptive UI design, and Stage-1 conformance harness were designed and built from scratch during the Open Agentic Web Challenge. (Cognizant's patched `skills/agentify-website/runtime/` is vendored verbatim under Apache-2.0 as required by the specification.)

---

## Optional Ecosystem Discoverability Checklist (Post-Submit)
- [ ] Open optional PR adding WattMesh to `cognizant-ai-labs/agentic-web` `docs/agentic_websites.md`.
- [ ] Verify all 4 Cloudflare Pages origins + `/mcp` Worker remain live through at least **January 18, 2027 @ 5:00 pm PT**.
