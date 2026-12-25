# Guide Runsheet — Open Agentic Web Challenge (`WattMesh`)

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs) — **Project: `WattMesh`**
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Official Rules: https://cognizant-agenticweb.devpost.com/rules
  - Host Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** **`Dotman-Bei/wattmesh`** *(private; renamed from `Dotman-Bei/open-agentic-web-2026` at Step 0; `origin` verified at `https://github.com/Dotman-Bei/wattmesh.git`)*
- **Local Clone Path:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026` *(local folder kept original event name; git remote is `Dotman-Bei/wattmesh`)*
- **Deadline / Calendar:** **Jan 11, 2027 @ 5:00 pm GMT+1** (`8:00 am PT` / `16:00 UTC`) *(~16 days, 19 hours remaining from 2026-12-25 22:00 GMT+1)*
- **Mandatory Live Uptime Window:** **Jan 11 – Jan 18, 2027 (5:00 pm PT)** minimum *(no login walls, paywalls, or bot challenges)*
- **User Goal:** Win 1st place overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/cap/pullover)
- **User Skills:** TypeScript/React, Python, Solidity/Foundry, etc. *(WattMesh uses pure open-web HTTPS/JSON/ES modules + Node v22.23.4 + Cloudflare Pages/Workers; zero blockchain needed)*
- **Guide Seat Active Model:** `Gemini Helium (High)` *(note: `.agents/routing.json` `gemini` profile targets `Gemini Carbon (High)` for `standard/high`, with `Gemini Helium (High)` as fallback)*

## Routing Profile

- **Active & Verified Profile:** `gemini` *(verified in Step `0a` Row 18 probe on 2026-12-25 — `Gemini Neon (Low)`, `Gemini Carbon (Low)`, and `Gemini Helium (Low)` all returned `OK` with zero quota errors; Claude 5.5 partner models are not exposed in this environment's `invoke_subagent` enum).*
- **Fallback:** `ROUTING: profile=free` if Neon/Carbon hit quota limits mid-campaign.

## Tollgate Report & Verdicts

- **Report Path:** `docs/tollgate/2026-12-25-tollgate.md` (committed `0c9dc66`)
- **Verdicts (2026-12-25):**
  - `0a`: **CLEAR** · `0`: **CLEAR** · `1`: **CLEAR** · `1.5`: **CLEAR** · `2`: **CLEAR** · `2.5`: **CLEAR** · `3`: **CLEAR**
  - Row 20 (Recorder Chromium + Playwright ffmpeg): `N-A (deferred)` until Step `2.5` scaffolds `demo/`.
  - Session-scoped rows (`5–8, 12–13, 17–18`): stamped `2026-12-25` (`c6c86fb1`); re-probe at boot in fresh sessions that depend on them.
- **Architect Stage 4 Duty:** Append `Stack requirements` (e.g., `wrangler`, Node v22, `conformance/check_site.mjs` Windows check) to `docs/tollgate/2026-12-25-tollgate.md`.

## Goal & Strategy Decisions

- **Winning Brief Locked:** `WattMesh` (`docs/idea-forge/2026-12-25-wattmesh-brief.md`, commit `f8fb5bd`)
  - 4-origin WWAW MVP 0.3 community microgrid & V2G peak-shaving clearinghouse (`WattMesh Dispatch`, `Suncrest Solar Co-op`, `Metro EV Fleet Depot`, `ClearGrid Arbiter` + stateless CORS `/mcp` Worker).
  - Live `api.open-meteo.com` telemetry (Austin, TX default + deterministic offline fixture fallback).
  - Spec §7 non-chatbot self-morphing interface + deterministic sealed-bid Pareto arbiter + `sly_data` non-leak audit drawer + browser-confirmed `effect: "irreversible"` settlement + Web Crypto SHA-256 / ECDSA P-256 receipt.
  - Companion Apache-2.0 OSS toolkit: `packages/wwaw-adaptive-arbiter` (`wwaw-morph.js` + `wwaw-sealed-arbiter.js`).
- **Calendar-Fit Verdict (Checked 2026-12-25):** **GREEN — COMFORTABLE FIT**
  - ~16.8 days remaining vs. ~6–9 days expected end-to-end (`1` ~0.5d, `1.5` ~0.5d, `2` ~3–5d, live `check_site.mjs` ~0.5–1d, `2.5` ~1d, `3` ~0.5–1d), leaving **~8–10 days of buffer**. No scope trim needed.
- **Pipeline Steps Planned:** `0a (DONE) → 0 (DONE) → 1 → 1.5 (REQUIRED — UI) → 2 → 2.5 → 3 (preflight parallel after 1 + closing after 2.5)`
  - **Step `1.5` (`/frontend-taste`):** **CONFIRMED ON** — WattMesh's signature demo moment is a calm microgrid monitor visibly morphing into a Sealed-Bid Negotiation Arena. Step `1` (`architect`) must emit `## Frontend contract` + `frontend-data` plan ONLY and leave visual decisions + `frontend-ui` plan to Step `1.5`.
- **Track Shortlist (Unified Main Competition):**
  1. **1st Place Overall** (`$5,000` cash + `$1,500` Otari credits + signed F1 swag; max 1 prize per entry; Employee Prize excluded).
  - Stage 1 (Pass/Fail): `node conformance/check_site.mjs` green on all 4 deployed origins (especially primary).
  - Stage 2 (4 × 25% equal, sequential tie-break): `Technological Implementation` → `Design` → `Potential Impact` → `Quality of the Idea`.
- **Risk Appetite:** `novel-wow` (locked in brief).
- **Flags Passed Forward to Step `1` (`architect`):**
  1. Make deployed origin URLs configurable (in case `wattmesh*.pages.dev` subdomains are already taken on Cloudflare Pages).
  2. Keep `conformance/check_site.mjs` Windows untested warning covered with an early spike / Linux CI fallback.
  3. Keep any optional `publisher_funded` Workers AI proxy strictly distinct from `byok_router` (or omit for pure static `$0` reliability — workbench + Pareto preview already run keyless).
  4. Verify `human_gate: true` on Cloudflare deploys, Worker deploys, Otari key checks, repo-public flip, and Devpost submission.
  5. Note `docs/gates/submission-draft.md` must capture Otari email + 1–2 sentences feedback *if Otari is used*, companion 3 peer URLs + `/mcp` URL, and OSS toolkit URL (`packages/wwaw-adaptive-arbiter`).

## Step Status

| Step | Skill | Active Model | Status | Baton Path / Commit |
|---|---|---|---|---|
| `0a` | `resource-extractor` | `Gemini Neon (High)` (`top`/`high`) | **DONE** | `docs/resources/2026-12-25-open-agentic-web/` (`89a4806`) + `docs/tollgate/2026-12-25-tollgate.md` (`0c9dc66`) |
| `0` | `idea-forge` | `top` / `max` | **DONE** | `docs/idea-forge/2026-12-25-wattmesh-brief.md` (`f8fb5bd`), repo renamed → `Dotman-Bei/wattmesh` |
| `1` | `architect` | Pending (`top` / `xhigh`) | **NEXT** | `docs/build/{specs,plans,manifest.json}` + `docs/gates/submission-draft.md` + tollgate stack rows |
| `1.5` | `frontend-taste` | Pending (`top` / `high`) | Pending *(ON)* | `docs/design/frontend-reference.md` + `docs/design/ref/` + `*-frontend-ui.md` |
| `2` | `orchestrator` | Pending (`top` / `high`) | Pending | Verified scoped task commits + `check_site.mjs` PASS |
| `2.5` | `demo-studio` | Pending (`standard` / `high`) | Pending | `docs/demo/*-demo-script.md` + `demo/` + `< 2:00` YouTube URL |
| `3` | `gate-concierge` | Pending (`standard` preflight / `top` closing) | Pending *(preflight can start parallel after 1)* | `docs/gates/*-gate-ledger.md` + Devpost submission |

## Single Next Action

Open a **fresh Antigravity session** set to **Tier `top` · Effort `xhigh`** (`Gemini Neon (Extra)`, or `Gemini Helium (Extra)` on Free/Plus) and paste the Step `1` (`/architect`) kickoff prompt targeting `Dotman-Bei/wattmesh`.

## Open Blockers

- None. *(All tollgate verdicts CLEAR; calendar fit GREEN.)*
