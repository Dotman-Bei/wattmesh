<!-- readme-schema: R1-web-app v1 -->
# WattMesh

4-origin Open Agentic Web community microgrid and V2G peak-shaving sealed-bid Pareto clearinghouse with Spec §7 adaptive UI and `wwaw-adaptive-arbiter`.

## Demo

- **Demo Video (< 2:00 browser footage):** https://youtu.be/9WWlDtJlJVM
- **Primary Open Agentic Website (`WattMesh Dispatch`):** https://wattmesh.pages.dev
- **Companion Peer 1 (`Suncrest Solar Co-op`):** https://wattmesh-solar.pages.dev
- **Companion Peer 2 (`Metro EV Fleet Depot`):** https://wattmesh-evfleet.pages.dev
- **Companion Peer 3 (`ClearGrid Trusted Arbiter`):** https://wattmesh-arbiter.pages.dev
- **Live CORS MCP Endpoint (`/mcp` Worker):** https://wattmesh-mcp.wattmesh.workers.dev/mcp
- **Public Repository & Reusable OSS Toolkit:** https://github.com/Dotman-Bei/wattmesh ([`packages/wwaw-adaptive-arbiter`](https://github.com/Dotman-Bei/wattmesh/tree/main/packages/wwaw-adaptive-arbiter))
- **Live Verification:** 4/4 live HTTPS origins PASS `conformance/check_site.mjs --scripted-only` (`28` checks each, `0 fail`, `0 review`) + live Google AI Studio `models/gemini-3.1-flash-lite` `23/23` HTTP `200` 4-origin proof (`3` peers, `3` P5 consent cards, `0` `sly_data` leaks, P4 Decline zero-mutation + P4 Confirm verified ECDSA P-256 receipt `WM-00CDAD6FCE73`).

![Keyless Austin Open-Meteo monitor mode](./docs/gates/screenshots/01-monitor-mode.png)
![Spec §7 morphed 4-origin Sealed-Bid Arena, CRUSE Pareto chart & sly_data Audit Drawer](./docs/gates/screenshots/02-negotiate-arena.png)
![Browser-confirmed settlement & verified Web Crypto ECDSA P-256 receipt](./docs/gates/screenshots/03-settled-receipt.png)

## What it does

During heatwaves and evening demand peaks, municipal grids fire dirty diesel peaker generators because community rooftop solar-battery cooperatives and bidirectional V2G electric-vehicle fleets cannot negotiate peak-shaving dispatch across separate websites without exposing private cost ceilings, member reserve prices, and fleet route schedules. **WattMesh** solves this across four independent WWAW MVP Profile 0.3 origins. It opens keyless into a live Open-Meteo Austin microgrid monitor, physically morphs on peak-hour + `Zero Diesel` selection into a sealed-bid Pareto negotiation arena with visitor consent cards (`onConsent`), CRUSE SVG Pareto charts, a real-time `sly_data` non-leak audit drawer, and a browser-confirmed (`effect: "irreversible"`) ECDSA P-256 + SHA-256 settlement receipt.

## Quickstart

```powershell
npm install
npm run typecheck
npm test
npm run assemble:local
npm run serve:mesh
```

Open the printed `dispatch` URL (`http://127.0.0.1:4101/`), click the **`17:00` peak hour**, toggle **`Zero Diesel`**, inspect the morphed Sealed-Bid Negotiation Arena and `sly_data` Audit Drawer, and confirm settlement to mint and verify a Web Crypto ECDSA P-256 receipt. Enter any BYOK key (`Connect with Otari` US/EU PKCE, OpenRouter, OpenAI, Anthropic, or Gemini) to run live 4-origin multi-agent browser orchestration.

## Built at Open Agentic Web Challenge

- **Event:** Open Agentic Web Challenge (Cognizant AI Labs, November 2026 – January 2027)
- **Competition Target:** Unified Main Competition — 1st Place Overall (Stage 1 `conformance/check_site.mjs` PASS + Stage 2 `Technological Implementation`, `Design`, `Potential Impact`, `Quality of the Idea`)
- **Community OSS Deliverable:** [`packages/wwaw-adaptive-arbiter`](./packages/wwaw-adaptive-arbiter/README.md) — zero-dependency Apache-2.0 browser ES modules (`wwaw-morph.js` + `wwaw-sealed-arbiter.js`) built from scratch during the challenge for any Open Agentic Web site.
- **Built during the event:** All four WWAW MVP 0.3 origins, multi-agent `.network.json` graphs, stateless CORS MCP Worker, live Open-Meteo integration, Spec §7 adaptive UI controller, deterministic Pareto clearing engine, Web Crypto receipts, and Stage-1 conformance harness were designed and built during the event.

## How it works

### 4-Origin Federated Topology
1. **`WattMesh Dispatch` (Primary, 4 agents):** `grid_coordinator`, `forecast_analyst`, `mandate_negotiator`, `settlement_officer` orchestrating live Open-Meteo telemetry, CRUSE charts, cross-origin peer calls (`≤ 3` peers per turn), and browser-confirmed `commit_dispatch_settlement` (`effect: "irreversible"`). The UI binds to `createWattMeshController` (`sites/dispatch/data/index.js`) for keyless live previews and WWAW runtime hooks.
2. **`Suncrest Solar Co-op` (Peer 1, 2 agents):** Computes available rooftop PV + stationary battery kW from live Open-Meteo `shortwave_radiation`, exposing read-only bridge action `get_solar_supply_offer` (`callerOrigins: ["*"]`).
3. **`Metro EV Fleet Depot` (Peer 2, 2 agents):** Computes bidirectional V2G depot headroom via bridge action `get_v2g_discharge_offer`, keeping vehicle route IDs and minimum SoC floors inside protocol `sly_data` compartments.
4. **`ClearGrid Trusted Arbiter` (Peer 3, 2 agents + Live CORS `/mcp` Worker):** Computes the deterministic multi-objective Pareto frontier (`¢/kWh`, `kg CO₂` avoided vs. `0.625 kg/kWh` diesel peaker, asset fairness) and cryptographically verifies ECDSA P-256 receipts via JSON-RPC 2.0 MCP (with transparent browser fallback).

### Honest `sly_data` Privacy Scope
> Privacy scope: Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (`max_clearing_cents_kwh`, `critical_feeder_id`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`) are enforced as protocol-level `sly_data` compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or `to_upstream`/`from_downstream` allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools.

## Tech stack

- **Protocol & Browser Runtime:** WWAW MVP Profile 0.3 (`cognizant-ai-labs/agentic-web` patched `skills/agentify-website/runtime/` pinned to commit `2775370b`), CRUSE v1 generative UI, A2A `/.well-known/agent-card.json` + NANDA `agentFacts`.
- **Core Language & Tooling:** Pure browser ES modules (zero bundler), Node.js `v22.23.4` (`node:test`), local `typescript ^5.7.3` (`tsc --noEmit` with `strict` + `checkJs`), Web Crypto API (`SHA-256` + `ECDSA P-256`).
- **Live Data & Hosting ($0):** Open-Meteo Forecast API (`api.open-meteo.com`, zero key, `ACAO: *`) + verified offline fixtures; Cloudflare Pages (4 static origins with `_headers` CORS `*` & strict sandbox worker CSP) + Cloudflare Workers (`wrangler ^4.0.0`, stateless `/mcp` JSON-RPC 2.0 endpoint).
- **BYOK Inference:** Mozilla Otari (`https://api.otari.ai/api/v1`, `Connect with Otari` US/EU PKCE, default `alibaba/qwen3.8-flash`), OpenRouter, OpenAI, Anthropic, and Google AI Studio Gemini.

## Run locally

### Commands
```powershell
npm install
npm run typecheck
npm test
npm run assemble:local
npm run serve:mesh
```

### Configurable Origin & Conformance Environment Variables (Names Only — Never Commit Values)

| Variable | Purpose |
|---|---|
| `WATTMESH_DISPATCH_URL` | Override primary `WattMesh Dispatch` origin URL at assembly time |
| `WATTMESH_SOLAR_URL` | Override `Suncrest Solar Co-op` peer origin URL at assembly time |
| `WATTMESH_EVFLEET_URL` | Override `Metro EV Fleet Depot` peer origin URL at assembly time |
| `WATTMESH_ARBITER_URL` | Override `ClearGrid Trusted Arbiter` peer origin URL at assembly time |
| `WATTMESH_MCP_URL` | Override ClearGrid stateless `/mcp` Worker endpoint URL at assembly time |
| `CONFORMANCE_OTARI_API_KEY` | Optional BYOK key used ONLY when running Stage-1 `conformance/check_site.mjs` live model checks |

## Roadmap

- **Known Limitations:** Live weather-derived feeder load is a transparent open-data model (not live utility SCADA/IEEE 2030.5 control), and browser-executed WWAW peer networks rely on protocol-level `sly_data` compartments rather than server-side TEE enclaves.
- **Next Steps:** Add optional IEEE 2030.5 / OpenADR 3.0 read-only tariff adapters, publish `wwaw-adaptive-arbiter` to npm, and register all four origins with MIT Project NANDA's `NandaIndex`.

## License

Apache License 2.0 — see [`packages/wwaw-adaptive-arbiter/LICENSE`](./packages/wwaw-adaptive-arbiter/LICENSE). Vendored Cognizant WWAW browser runtime files retain their upstream Apache-2.0 license (`vendor/wwaw-runtime/LICENSE.txt`).
