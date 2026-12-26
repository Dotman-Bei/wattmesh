<!-- demo-script-schema: v2 -->
# WattMesh — demo script

## 0 — Production card

| field | value |
|---|---|
| Project | WattMesh |
| Event | Open Agentic Web Challenge (Cognizant AI Labs) |
| Target length | 1:44 |
| Resolution / fps | 1920×1080 @ 30 |
| Voice | Kokoro |
| Music | off |
| Wallet on camera | none |
| Upload target | public YouTube — user signed-in YouTube channel (verified on post-watch consent) |
| Layout | framed · 1440×810 |
| Assembly | compose |
| Schema | v2 |

## 1 — Story & time budget

Prove: A four-origin Open Agentic Web microgrid clearinghouse loads keyless with live Austin Open-Meteo telemetry, physically morphs without a chatbox into a sealed-bid Pareto negotiation arena with zero private sly_data leaks across three live peer origins, and stamps a browser-confirmed Web Crypto ECDSA P-256 settlement receipt.
Money shot: scenes S2–S5.

| criterion | weight | seconds |
|---|---|---|
| Technological Implementation | 25% | 26 |
| Design | 25% | 26 |
| Potential Impact | 25% | 26 |
| Quality of the Idea | 25% | 26 |

## 2 — Pre-flight — set up before recording

| # | item | how to verify | ✓ |
|---|---|---|---|
| 1 | App running — deployed 4-origin Cloudflare Pages mesh + stateless CORS MCP Worker | https://wattmesh.pages.dev/ plus peers https://wattmesh-solar.pages.dev/, https://wattmesh-evfleet.pages.dev/, https://wattmesh-arbiter.pages.dev/ and https://wattmesh-mcp.wattmesh.workers.dev/health respond 200 | |
| 2 | Demo data — live Open-Meteo Austin telemetry (`api.open-meteo.com`) with verified deterministic offline fallback and 3 peer sealed-bid envelopes | Toolbar badge shows `live-open-meteo · Austin, TX` (or `offline-fixture · Austin, TX`), 24h feeder SVG bars, and `24 c/kWh` browser-local `sly_data` ceiling | |
| 3 | Wallet state — N/A (pure Open Agentic Web browser protocol; zero blockchain or wallet interactions) | Confirm `WALLET-ON-CAMERA: none` and zero wallet extensions loaded in fresh headless Chromium | |
| 4 | Browser hygiene — fresh history-free headless Chromium at recorder viewport `1440×810` per Layout; keyless public site needs no login session file | Confirm `capture.mjs` launches clean `chromium.launch` + `newContext` with zero persisted cookies or localStorage | |
| 5 | Desktop hygiene — headless Playwright capture never records desktop windows; zero `.env` files, terminals, or API keys opened or reachable on screen | Confirm all scenes use `driver: recorder` against public HTTPS pages and `.env` is untouched | |
| 6 | Capture toolchain — Step 2.5 session tollgate card green (Rows 5, 9, 11, 16, 19 PASS; Row 20 verified via `node browser.mjs --check` in `demo/`) | Cite `docs/tollgate/2026-12-25-tollgate.md` (`session e383237c`) | |
| 7 | Assets — `cards.mjs` title card (`WattMesh`) and outro QR card (`https://github.com/Dotman-Bei/wattmesh` + `https://wattmesh.pages.dev`); music off | Verify `S0` and `S7` render self-contained HTML cards via `showCard` on `about:blank` | |

## 3 — Shot list

| id | title | seconds | visual (route/action/window) | narration cue | driver | wallet verbs | gate assertion | retakes | take |
|---|---|---|---|---|---|---|---|---|---|
| S0 | WattMesh — 4-Origin Open Agentic Web | 5 | `showCard title` (`WattMesh` + 4-origin non-chatbot microgrid claim) | S0 "WattMesh clears neighborhood…" | recorder | — | Title card heading `WattMesh` visible | 1 | |
| S1 | Calm Keyless Austin Microgrid Monitor | 15 | `https://wattmesh.pages.dev/` — Spade pale-sage (`#F4FAED`) monitor, Open-Meteo Austin KPIs, 24h feeder shortfall SVG, local `max_clearing_cents_kwh` `sly_data` slider; zero login wall or chatbox | S1 "During afternoon heatwaves…" | recorder | — | `body[data-wwaw-mode="monitor"]`, `#wm-mode-pill` reads `MODE: MONITOR`, 24h SVG chart visible | 3 | |
| S2 | Spec §7 Non-Chatbot Physical Morph | 15 | `/` — pointer glides to click `17:00` peak bar (`[data-wm-hour="17"]`) then clicks `Zero Diesel Priority` (`[data-wm-action="zero-diesel"]`); full container morphs into chamfered deep forest-green (`#18280E`) Sealed-Bid Negotiation Arena | S2 "Watch what happens…" | recorder | — | `body[data-wwaw-mode="negotiate"]`, `#wm-mode-pill` reads `MODE: NEGOTIATE`, `[data-wm-action="zero-diesel"][aria-pressed="true"]` | 3 | |
| S3 | 3 Live Peers, CRUSE Pareto & sly_data Audit | 19 | `/` — scroll arena to frame 3 peer cards (`Suncrest Solar Co-op`, `Metro EV Fleet Depot`, `ClearGrid Trusted Arbiter`), click alternate bar on CRUSE SVG Pareto frontier chart, highlight `#090F05` `sly_data` Privacy Audit Drawer (`0 PRIVATE FIELDS LEAKED` + honest protocol scope) | S3 "Three independent peer…" | recorder | — | `.wm-peer-strip` has 3 `.wm-offer-card` nodes, Pareto SVG visible, `.wm-audit-badge` contains `0 PRIVATE FIELDS LEAKED` | 3 | |
| S4 | Real P4 Browser Confirmation Modal | 12 | `/` — pointer clicks `Settle Peak Dispatch` (`[data-wm-action="settle"]`), pauses on real P4 confirmation dialog (`[IRREVERSIBLE ACTION · P4 CONFIRMATION]`), then clicks `Confirm Dispatch Settlement` (`[data-wm-confirm="accept"]`) | S4 "Clicking Settle Peak…" | recorder | — | P4 dialog opened then resolved to `body[data-wwaw-mode="settled"]` and `.wm-receipt-card` visible | 3 | |
| S5 | Web Crypto ECDSA P-256 Receipt Verified | 12 | `/` — frame `#333109` olive-brass Settled Dispatch Receipt card (cleared kW, Solar/V2G split, CO2 avoided, SHA-256 hash, key fingerprint), pointer clicks `Verify Signature` (`[data-wm-action="verify-receipt"]`) | S5 "WattMesh mints a…" | recorder | — | `.wm-receipt-card` header contains `VERIFIED` and live verification status notice visible | 3 | |
| S6 | Full Console, BYOK Dock & Apache-2.0 Toolkit | 17 | Navigate via `Open Full Console` to `/console.html` — show full-viewport adaptive arena beside light-DOM `#agent-app` WWAW 0.3 runtime dock (`Connect with Otari`, OpenRouter, BYOK) and scroll `/` `#mesh` + footer toolkit links (`packages/wwaw-adaptive-arbiter`) | S6 "The full-screen console…" | recorder | — | `/console.html` `#agent-app` mounted in light DOM with WWAW runtime controls visible, zero secrets shown | 3 | |
| S7 | Try WattMesh Live on the Open Web | 5 | `showCard outro` (QR + `https://github.com/Dotman-Bei/wattmesh` + `Live: https://wattmesh.pages.dev · Open Agentic Web Challenge`) | S7 "Try WattMesh live…" | recorder | — | Outro card QR SVG and live URL line visible | 1 | |

## 4 — Narration script

**S0** · words: 11 · planned: 4.6s @ ~2.4 w/s · tone: crisp, confident opener · gloss: WattMesh → Watt-Mesh
1. WattMesh clears neighborhood grid peaks across four independent origins without diesel.

**S1** · words: 38 · planned: 15.8s @ ~2.4 w/s · tone: calm civic clarity · gloss: Open-Meteo → Open-Meteo
1. During afternoon heatwaves, utilities burn diesel peakers because local energy sites cannot coordinate privately.
2. WattMesh opens with zero login wall, zero chatbox, and zero API key.
3. Live Open-Meteo telemetry streams Austin temperature, irradiance, and a browser-local price ceiling.

**S2** · words: 38 · planned: 15.8s @ ~2.4 w/s · tone: energetic reveal · gloss: Spec Section 7 → Spec Section Seven
1. Watch what happens when we click the 5 PM peak bar and Zero Diesel.
2. Without any chat prompt, Spec Section 7 adaptive morphing reshapes the entire page.
3. The calm monitor transforms live into a four-origin Sealed-Bid Negotiation Arena.

**S3** · words: 50 · planned: 20.8s @ ~2.4 w/s · tone: authoritative technical proof · gloss: CRUSE → cruise; Pareto → puh-RAY-toh; sly-data → sly data
1. Three independent peer origins join: Suncrest Solar Co-op, Metro EV Fleet, and ClearGrid Arbiter.
2. The interactive CRUSE Pareto chart balances clearing price against diesel carbon avoided.
3. Beside it, the sly-data Audit Drawer proves zero private fields leaked across origins.
4. Ceilings, reserves, and routes stay isolated inside honest protocol-enforced browser compartments.

**S4** · words: 26 · planned: 10.8s @ ~2.4 w/s · tone: deliberate safety emphasis · gloss: P4 → P-four; V2G → V-two-G
1. Clicking Settle Peak Dispatch triggers a real P4 browser confirmation modal for irreversible actions.
2. Declining mutates nothing, while confirming locks the clean Solar and V2G schedule.

**S5** · words: 25 · planned: 10.4s @ ~2.4 w/s · tone: crisp cryptographic proof · gloss: SHA-256 → shah two-fifty-six; ECDSA P-256 → E-C-D-S-A P-two-fifty-six
1. WattMesh mints a SHA-256 settlement digest signed in-browser with Web Crypto ECDSA P-256.
2. Clicking Verify Signature cryptographically validates the key fingerprint and peak-shaving receipt live.

**S6** · words: 42 · planned: 17.5s @ ~2.4 w/s · tone: builder ecosystem impact · gloss: Otari → oh-TAH-ree; BYOK → B-Y-O-K
1. The full-screen console pairs the arena with the light-DOM runtime for Otari, OpenRouter, and BYOK.
2. We open-sourced our Apache 2.0 adaptive-arbiter toolkit with morph and sealed-arbiter modules.
3. All four origins pass Stage 1 checks, with twenty-three of twenty-three live Gemini calls verified.

**S7** · words: 11 · planned: 4.6s @ ~2.4 w/s · tone: warm closing invitation · gloss: WattMesh → Watt-Mesh
1. Try WattMesh live and build self-adapting pages on the Open Web.

## 5 — Assembly plan

Order: S0 (title card) → S1 → S2 → S3 → S4 → S5 → S6 → S7 (outro card) (cards are `showCard` rows in §3). Transitions: hard cuts.
Captions: on, sentence-timed (`compose`), framed bottom margin (31pt white Arial on `#0B0D12` outer frame, clear of `1600×900` product canvas). Music: off. Finish: `finish.py`, −14 LUFS.
Export: 1080p h264 + 48 kHz AAC, `exports/demo-final.mp4`. Mechanics: `references/demo-stack.md`.

## 6 — QC record

| check | scene(s) | pass/fail | note |
|---|---|---|---|
| money shot visible | | | |
| text legible at 1080p | | | |
| captions present + synced | | | |
| no capture yellow border | N/A | PASS | N/A — all scenes use headless Playwright `recorder` (zero `gfxcapture` scenes) |
| no secret / no address that shouldn't be on screen | | | |
| per-scene duration within budget | | | |
| total duration within ±10% | | | |
| audio present, loudness sane | | | |
| pointer visible at every click | | | |
| title and captions clear of the product | | | |
| narration matches the recorded result | | | |
| page errors reviewed (each listed with a verdict) | | | |

## 7 — Publish block

| field | value |
|---|---|
| Upload target + account | YouTube Studio — user signed-in YouTube channel (verified at Stage 8) |
| Title | WattMesh — 4-Origin Open Agentic Web Microgrid & Sealed-Bid Pareto Arena |
| Description | WattMesh is a 4-origin Open Agentic Web (WWAW MVP Profile 0.3) community microgrid and V2G peak-shaving clearinghouse built for the Cognizant Open Agentic Web Challenge. Live primary site: https://wattmesh.pages.dev/ · Companion peers: https://wattmesh-solar.pages.dev/ , https://wattmesh-evfleet.pages.dev/ , https://wattmesh-arbiter.pages.dev/ · Stateless CORS MCP Worker: https://wattmesh-mcp.wattmesh.workers.dev/mcp · Reusable Apache-2.0 OSS toolkit (`packages/wwaw-adaptive-arbiter`: `wwaw-morph.js` + `wwaw-sealed-arbiter.js`): https://github.com/Dotman-Bei/wattmesh . Disclosures: Live Open-Meteo Austin forecast data with deterministic offline fixture fallback and modeled feeder/peer envelopes; synthetic voice: Kokoro ONNX (`af_heart`); sped-up footage: none; music attribution: none (music off). |
| Tags | OpenAgenticWeb, WattMesh, Microgrid, V2G, MultiAgent, Pareto, WebCrypto, MCP |
| Disclosures | Live Open-Meteo Austin weather data with deterministic feeder/peer offer envelopes; synthetic voice: Kokoro ONNX (af_heart); sped-up footage: none; real headless Chromium browser footage only |
| Visibility | public |
| URL | TBD |
| Verified logged-out | TBD |
| Resolves | submission-draft demo video URL |

## 8 — Status ledger

| date | event | by |
|---|---|---|
| 2026-12-26 | scripted | demo-studio |
