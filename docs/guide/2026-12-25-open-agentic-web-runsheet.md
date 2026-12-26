# Guide Runsheet — Open Agentic Web Challenge (`WattMesh`)

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs) — **Project: `WattMesh`**
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Official Rules: https://cognizant-agenticweb.devpost.com/rules
  - Host Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** **`Dotman-Bei/wattmesh`** *(private until Task `:9`)*
- **Local Clone Path:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026`
- **Deadline / Calendar:** **Jan 11, 2027 @ 5:00 pm GMT+1** (`8:00 am PT` / `16:00 UTC`) *(~16 days, 3.5 hours remaining from 2026-12-26 13:37 GMT+1)*
- **Mandatory Live Uptime Window:** **Jan 11 – Jan 18, 2027 (5:00 pm PT)** minimum
- **User Goal:** Win 1st place overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/cap/pullover)
- **Guide Seat Active Model:** `Gemini Helium (High)`

## Live Production URLs (Deployed & Verified 2026-12-26)

- **Primary (`dispatch`):** `https://wattmesh.pages.dev` *(Stage-1 `--scripted-only` HTTPS Chrome: **PASS**; **Live Gemini `models/gemini-3.1-flash-lite` 3-turn 4-origin rehearsal: 23/23 HTTP 200 PASS**!)*
- **Peer 1 (`solarCoop`):** `https://wattmesh-solar.pages.dev` *(PASS + live cross-origin executed)*
- **Peer 2 (`evFleet`):** `https://wattmesh-evfleet.pages.dev` *(PASS + live cross-origin executed)*
- **Peer 3 (`arbiter`):** `https://wattmesh-arbiter.pages.dev` *(PASS + live cross-origin executed)*
- **Stateless CORS `/mcp` Worker:** `https://wattmesh-mcp.wattmesh.workers.dev/mcp` *(`/health` 200 ACAO `*`, `tools/list` 3 tools)*

## Step Status

| Step | Skill | Active Model | Status | Baton Path / Commit |
|---|---|---|---|---|
| `0a` | `resource-extractor` | `Gemini Neon (High)` | **DONE** | `0c9dc66`, `89a4806` |
| `0` | `idea-forge` | `top` / `max` | **DONE** | `f8fb5bd` (renamed → `Dotman-Bei/wattmesh`) |
| `1` | `architect` | `top` / `xhigh` | **DONE** | `ed8cae3`, `9078a2b`, fix `ae0dedf` |
| `1.5` | `frontend-taste` | `top` / `high` | **DONE** | `9ff6f69` (Spade visual system) |
| `2` | `orchestrator` | `Gemini Neon (High)` | **DONE (`29 / 29` automated, `0` retries)** | `e69d100..d37b89b` |
| `3A` *(Gates 1–3)* | `gate-concierge` | `top` / `high` | **DONE (live deploy)** | `36c5b33`, `5a519f2`, `1672910`, `4b76d60` |
| `3A` *(Live Real-Model Dress Rehearsal)* | `gate-concierge` | `top` / `high` | **PASS (`018ddc5`)** | `models/gemini-3.1-flash-lite` **23/23 HTTP 200**, 3 peers contacted, 3 P5 consents, `0` leaks, P4 Decline (`receiptAfterDecline: false`) + Confirm (`WM-00CDAD6FCE73`, ECDSA P-256 verified!) |
| `3A` *(Optional Otari CLI Gate 5)* | `gate-concierge` | `top` / `high` | Deferred (`$0` Otari balance; Cognizant uses own funded key for official Stage 1) | `d8e88d0` (4/4 HTTPS `--scripted-only` PASS) |
| `Polish` *(Optional 2-min fix)* | `orchestrator` / `gate-concierge` | Pending | Optional *(recommended)* | Fix `onConsent` field aliases in `sites/dispatch/ui/modals.js` (`peerOrigin`, `peerLabel`, `requestText`) + re-deploy `wattmesh.pages.dev` |
| `2.5` | `demo-studio` | Pending (`standard` / `high`) | **NEXT** | Live HTTPS `< 2:00` **public** YouTube demo video + watch gate |
| `3B` *(Gates 6–8)* | `gate-concierge` | Pending (`top` / `high`) | Pending *(after `2.5`)* | Flip repo public (`:9`), resolve `TBD-post-build:`, submit Devpost (`:10`) |

## Security Reminders

- Revoke the old temporary Otari test key in `otari.ai/dashboard` (do not fund it).
- Rotate or remove `GEMINI_API_KEY` from local `.env` once rehearsals are done (never committed; `.env` is git-ignored).

## Single Next Action

1. **(Recommended — 2 min)** Apply the 3-line `onConsent` field-alias fix in `sites/dispatch/ui/modals.js` (`peerOrigin` / `peerLabel` / `requestText`) and re-deploy `wattmesh.pages.dev` so live P5 consent modals display exact peer names & URLs instead of `unknown-peer` / `peer_network`.
2. Run **Step `2.5` (`/demo-studio`)** against live `https://wattmesh.pages.dev/` (strictly **`< 2:00`**, **public** YouTube URL, Kokoro narration + English captions).
