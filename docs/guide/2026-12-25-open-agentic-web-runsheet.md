# Guide Runsheet — Open Agentic Web Challenge (`WattMesh`)

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs) — **Project: `WattMesh`**
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Official Rules: https://cognizant-agenticweb.devpost.com/rules
  - Host Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** **`Dotman-Bei/wattmesh`** *(private until Task `:9`)*
- **Local Clone Path:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026`
- **Deadline / Calendar:** **Jan 11, 2027 @ 5:00 pm GMT+1** (`8:00 am PT` / `16:00 UTC`) *(~16 days, 6 hours remaining from 2026-12-26 11:00 GMT+1)*
- **Mandatory Live Uptime Window:** **Jan 11 – Jan 18, 2027 (5:00 pm PT)** minimum
- **User Goal:** Win 1st place overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/cap/pullover)
- **Guide Seat Active Model:** `Gemini Helium (High)`

## Routing Profile

- **Active & Verified Profile:** `gemini` *(zero retries, zero escalations, zero drift across all 29 automated tasks).*

## Step Status

| Step | Skill | Active Model | Status | Baton Path / Commit |
|---|---|---|---|---|
| `0a` | `resource-extractor` | `Gemini Neon (High)` | **DONE** | `0c9dc66`, `89a4806` |
| `0` | `idea-forge` | `top` / `max` | **DONE** | `f8fb5bd` (renamed → `Dotman-Bei/wattmesh`) |
| `1` | `architect` | `top` / `xhigh` | **DONE** | `ed8cae3`, `9078a2b` |
| `1.5` | `frontend-taste` | `top` / `high` | **DONE** | `9ff6f69` (Spade visual system) |
| `2` | `orchestrator` | `Gemini Neon (High)` | **DONE (`29 / 29` automated, `0` retries)** | `e69d100..d37b89b` (all 4 origins pass `check_site.mjs` `--files-only` + `--local-site --scripted-only` on Windows; refreshed Spade monitor + negotiate screenshots verified visually by `guide`) |
| `1` *(fix)* | `architect` | `top` / `high` | **DONE** | `ae0dedf` (`conformance-and-deploy:1.5`, `:2`, `:5` surgical fix) |
| `3A` *(deploys `:6–:8`)* | `gate-concierge` | Pending (`top` / `high`) | **NEXT** | Cloudflare `/mcp` Worker (`:6`), 4× Pages origins (`:7`), live HTTPS BYOK `check_site.mjs` (`:8`) |
| `2.5` | `demo-studio` | Pending (`standard` / `high`) | Pending *(after `:6–:8`, before `:10`)* | Live HTTPS `< 2:00` **public** YouTube demo video + watch gate |
| `3B` *(closing `:9–:10`)* | `gate-concierge` | Pending (`top` / `high`) | Pending *(after `2.5`)* | Flip repo public (`:9`), resolve `TBD-post-build:`, submit Devpost (`:10`) |

## Human-Gated Tail (`conformance-and-deploy:6..10`)

- `:6` (`deploy`, `human_gate: true`) — Deploy stateless `/mcp` Cloudflare Worker & record `production.mcp` in `config/origins.json`
- `:7` (`deploy`, `human_gate: true`) — Assemble production & deploy 4 Cloudflare Pages origins (`dispatch`, `solar-coop`, `ev-fleet`, `arbiter`), reconcile `config/origins.json`
- `:8` (`secret`, `human_gate: true`) — Run live HTTPS Stage-1 `conformance/check_site.mjs` with real BYOK/Otari key across all 4 origins → `docs/gates/stage1-conformance-report.json`
- `:9` (`account`, `human_gate: true`) — Flip `Dotman-Bei/wattmesh` repository visibility to `PUBLIC` *(run in Pass 3B after demo)*
- `:10` (`submission`, `human_gate: true`) — Resolve all `TBD-post-build:` markers (including YouTube URL from Step `2.5` + Otari email/feedback if used) & submit on Devpost *(run in Pass 3B)*

## Critical Demo Reminder (from `event.md`)

- **Length:** Strictly **`< 2:00`** (under 2 minutes; target `1:40–1:55`!).
- **Visibility:** **Public** YouTube URL (NOT unlisted — Official Rules / Overview require publicly visible for judges!).
- **Content:** Real browser footage of WattMesh running live (no AI-generated site imagery); Kokoro TTS voiceover & English captions ARE permitted.

## Single Next Action

Open a **fresh Antigravity session** at **Tier `top` · Effort `high`** (`Gemini Neon (High)`) and run **Step `3A` (`/gate-concierge`)** to inventory and execute deploy + live conformance gates `:6, :7, :8` one explicit consent at a time — pausing before `:9` and `:10` so Step `2.5` (`/demo-studio`) can record the real live HTTPS URLs!
