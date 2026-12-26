# Hackathon Submission Draft — WattMesh

- **Event:** Open Agentic Web Challenge (Cognizant AI Labs)
- **Portal:** https://cognizant-agenticweb.devpost.com/
- **Submission Deadline:** Monday, January 11, 2027 @ `8:00 am PT` (`16:00 UTC` / `5:00 pm GMT+1`)
- **Mandatory Live Uptime Window:** January 11 – January 18, 2027 (`5:00 pm PT` minimum)
- **Target Prize:** Unified Main Competition — **1st Place Overall** (\$5,000 cash + \$1,500 Mozilla Otari credits + replica F1 helmet + Alonso & Stroll signed Aston Martin F1 cap & team pullover)
- **Status:** Pre-filled at Step 1 (`architect`); `TBD-post-build:` markers resolved during Step 2.5 (`demo-studio`) and Step 3 (`gate-concierge` closing pass).

---

## Required Devpost Fields

### 1. Project Name
**WattMesh**

### 2. Tagline (≤ 140 chars)
4-origin Open Agentic Web microgrid & V2G peak-shaving sealed-bid Pareto clearinghouse with Spec §7 adaptive UI and `wwaw-adaptive-arbiter`.

### 3. URL To Your (Public) Open Agentic Web Site *(Primary Field — Discussion `46232`)*
- **Primary Origin (`WattMesh Dispatch`):** `TBD-post-build:dispatch-pages-url`

### 4. Companion Federated Origins, Live MCP Endpoint & Reusable OSS Toolkit *(Include in Project Description)*
- **Companion Peer 1 (`Suncrest Solar Co-op`):** `TBD-post-build:solar-coop-pages-url`
- **Companion Peer 2 (`Metro EV Fleet Depot`):** `TBD-post-build:ev-fleet-pages-url`
- **Companion Peer 3 (`ClearGrid Trusted Arbiter`):** `TBD-post-build:arbiter-pages-url`
- **Live CORS JSON-RPC 2.0 MCP Worker (`/mcp`):** `TBD-post-build:mcp-worker-url`
- **Public Repository:** `TBD-post-build:public-repo-url`
- **Reusable Apache-2.0 OSS Community Toolkit (`packages/wwaw-adaptive-arbiter`):** `TBD-post-build:oss-toolkit-url`

### 5. Demo Video (YouTube, Public, Strictly `< 2:00`, Real Browser Footage)
- **YouTube URL:** https://youtu.be/9WWlDtJlJVM (`https://www.youtube.com/watch?v=9WWlDtJlJVM`)
- *(Note: Must show real browser footage of WattMesh running live; no AI-generated video imagery; English captions and clear narration permitted per Official Rules §4 & Dec 17 FAQ `48335`.)*

### 6. Screenshots (≥ 1 Required)
- `TBD-post-build:screenshot-monitor-mode` — Keyless Austin Open-Meteo monitor load state
- `TBD-post-build:screenshot-negotiate-arena` — Spec §7 morphed 4-origin Sealed-Bid Arena + CRUSE SVG Pareto chart + `sly_data` Audit Drawer (`0 leaked`)
- `TBD-post-build:screenshot-settled-receipt` — Browser confirmation modal (`effect: "irreversible"`) & verified Web Crypto ECDSA P-256 settlement receipt

### 7. Stage 1 Conformance Evidence (`node conformance/check_site.mjs`)
- **Primary & Companion Origins Report:** `TBD-post-build:stage1-conformance-summary` (source: `docs/gates/stage1-conformance-report.json`)

### 8. Mozilla Otari Usage Disclosure *(Required by Devpost Overview IF Otari Was Used)*
- **Otari Account Email:** `TBD-post-build:otari-account-email` *(or mark "Otari OAuth PKCE / BYOK supported natively; tested with `<provider>`" if no paid Otari account was billed)*
- **Constructive Otari Feedback (1–2 sentences):** `TBD-post-build:otari-constructive-feedback`

---

## Full English Project Description (Devpost Story)

### Inspiration & Problem
During afternoon heatwaves and evening demand spikes, neighborhood electric grids fire dirty diesel peaker plants or trigger rolling blackouts because independent community rooftop solar-battery cooperatives and bidirectional V2G electric-vehicle fleets cannot negotiate real-time peak-shaving dispatch across separate websites without exposing private cost ceilings, member reserve floors, and vehicle route schedules. At the same time, nearly every open agentic website still bolts a static chat sidebar onto a fixed webpage instead of letting agents adapt the interface itself as implied user context evolves (WWAW Spec §7).

### What WattMesh Does
**WattMesh** is a **4-origin Open Agentic Web (WWAW MVP Profile 0.3)** community microgrid and V2G peak-shaving sealed-bid Pareto clearinghouse:
1. **Keyless Live Open-Meteo Telemetry & Spec §7 Adaptive UI:** Opens with zero login wall and zero API key into an Austin, TX microgrid monitor fetching live CORS solar irradiance (`W/m²`) and temperature (`°C`) from `api.open-meteo.com` (with verified offline fixtures and selectable cities). Clicking the `17:00` peak bar and toggling **`Zero Diesel`** automatically morphs the webpage from a calm feeder monitor into a **4-origin Sealed-Bid Negotiation Arena** without needing a chat prompt.
2. **4 Independent Public WWAW MVP 0.3 Origins + Live CORS MCP Worker:**
   - **Primary — `WattMesh Dispatch`** (`TBD-post-build:dispatch-pages-url`): 4-agent Neuro SAN `.network.json` (`grid_coordinator`, `forecast_analyst`, `mandate_negotiator`, `settlement_officer`), CRUSE v1 generative UI, visitor consent cards (`onConsent`), and browser-confirmed `commit_dispatch_settlement` (`effect: "irreversible"`).
   - **Peer 1 — `Suncrest Solar Co-op`** (`TBD-post-build:solar-coop-pages-url`): Community PV + stationary battery co-op exposing read-only cross-origin bridge action `get_solar_supply_offer`.
   - **Peer 2 — `Metro EV Fleet Depot`** (`TBD-post-build:ev-fleet-pages-url`): Bidirectional V2G electric bus & delivery depot exposing `get_v2g_discharge_offer`.
   - **Peer 3 — `ClearGrid Trusted Arbiter`** (`TBD-post-build:arbiter-pages-url` + live CORS `/mcp` Worker `TBD-post-build:mcp-worker-url`): Deterministic multi-objective Pareto clearinghouse (`¢/kWh`, `kg CO₂` avoided vs. `0.625 kg/kWh` diesel peaker, asset fairness) and Web Crypto ECDSA P-256 + SHA-256 receipt verifier (with transparent local browser fallback).
3. **Strict Protocol-Enforced `sly_data` Privacy Compartments (Honest Scope):**
   > Privacy scope: Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (`max_clearing_cents_kwh`, `critical_feeder_id`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`) are enforced as protocol-level `sly_data` compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or `to_upstream`/`from_downstream` allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools.
4. **Full Multi-Provider BYOK:** Native `Connect with Otari` (US/EU OAuth PKCE, default `alibaba/qwen3.8-flash`), OpenRouter, OpenAI, Anthropic, and Google AI Studio Gemini — zero visitor keys ever touch a WattMesh server.

### Reusable Open-Source Community Toolkit (`Potential Impact`)
Built during the challenge and shared under **Apache-2.0** at **`packages/wwaw-adaptive-arbiter`** (`TBD-post-build:oss-toolkit-url`):
- **`wwaw-morph.js`:** Zero-dependency browser ES module implementing WWAW Spec §7 adaptive UI mode inference, Trusted-Types-safe DOM attribute morphing, and CRUSE v1 payload validation/sanitization.
- **`wwaw-sealed-arbiter.js`:** Zero-dependency deterministic multi-objective Pareto clearing engine, `sly_data` boundary leak auditor (`auditBoundary()`), and Web Crypto SHA-256 + ECDSA P-256 receipt signer/verifier.

### Built During the Event
All four WWAW MVP 0.3 origins, multi-agent `.network.json` graphs, `site-actions.js` and `bridge/bridge-actions.js` modules, the stateless CORS MCP Worker, live Open-Meteo integration, `packages/wwaw-adaptive-arbiter`, adaptive UI design, and Stage-1 conformance harness were designed and built from scratch during the Open Agentic Web Challenge. (Cognizant's patched `skills/agentify-website/runtime/` is vendored verbatim under Apache-2.0 as required by the specification.)

---

## Optional Ecosystem Discoverability Checklist (Post-Submit)
- [ ] Open optional PR adding WattMesh to `cognizant-ai-labs/agentic-web` `docs/agentic_websites.md`.
- [ ] Verify all 4 Cloudflare Pages origins + `/mcp` Worker remain live through at least **January 18, 2027 @ 5:00 pm PT**.
