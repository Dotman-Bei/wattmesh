# Guide Runsheet — Open Agentic Web Challenge (`WattMesh`)

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs) — **Project: `WattMesh`**
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Official Rules: https://cognizant-agenticweb.devpost.com/rules
  - Host Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** **`Dotman-Bei/wattmesh`** *(private until Task `:9`)*
- **Local Clone Path:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026`
- **Deadline / Calendar:** **Jan 11, 2027 @ 5:00 pm GMT+1** (`8:00 am PT` / `16:00 UTC`) *(~16 days, 4.5 hours remaining from 2026-12-26 12:31 GMT+1)*
- **Mandatory Live Uptime Window:** **Jan 11 – Jan 18, 2027 (5:00 pm PT)** minimum
- **User Goal:** Win 1st place overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/cap/pullover)
- **Guide Seat Active Model:** `Gemini Helium (High)`

## Live Production URLs (Deployed & Verified 2026-12-26)

- **Primary (`dispatch`):** `https://wattmesh.pages.dev` *(Stage-1 `--scripted-only` HTTPS Chrome: **PASS**, 28 checks, 0 fail, 0 review)*
- **Peer 1 (`solarCoop`):** `https://wattmesh-solar.pages.dev` *(PASS, 28 checks, 0 fail, 0 review)*
- **Peer 2 (`evFleet`):** `https://wattmesh-evfleet.pages.dev` *(PASS, 28 checks, 0 fail, 0 review)*
- **Peer 3 (`arbiter`):** `https://wattmesh-arbiter.pages.dev` *(PASS, 28 checks, 0 fail, 0 review; non-blocking `runtime.reference: warn`)*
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
| `3A` *(Gates 4–5)* | `gate-concierge` | `top` / `high` | **PAUSED (`d8e88d0`) — Otari `$0.00` (4/4 scripted HTTPS PASS)** | Optional: revoke old key, generate new key & fund Otari (Tier C) — OR defer & proceed at `$0` (official Stage 1 uses Cognizant's funded Otari key) |
| `2.5` | `demo-studio` | Pending (`standard` / `high`) | **NEXT (can run now at `$0`!)** | Live HTTPS `< 2:00` **public** YouTube demo video + watch gate |
| `3B` *(Gates 6–8)* | `gate-concierge` | Pending (`top` / `high`) | Pending *(after `2.5`)* | Flip repo public (`:9`), resolve `TBD-post-build:`, submit Devpost (`:10`) |

## Open Items & Security Note

- **Rotate Otari test key** in `otari.ai/dashboard` (was accidentally echoed in tool output during `.env` formatting check — **do not fund the old key**; delete/revoke it!).
- **Otari Devpost §8 feedback note (ready to refine):** *"Adding a dedicated 'Copy key only' button alongside 'Copy command' on the first-call onboarding screen would make pasting into BYOK sites and `.env` files much smoother."*
- **Demo Video Requirements (`event.md`):** Strictly **`< 2:00`** (aim `1:35–1:50`), **public** YouTube URL (judges must access logged-out), real browser footage of live `https://wattmesh.pages.dev` (Kokoro TTS narration + English captions allowed).

## Single Next Action

Either:
1. **(Recommended `$0` fast path)** Open a fresh Antigravity session at **Tier `standard` · Effort `high`** (`Gemini Carbon (High)`) and run **Step `2.5` (`/demo-studio`)** against live `https://wattmesh.pages.dev` (all demo features work keyless!).
2. **(Optional real-model dress rehearsal)** Revoke the old Otari key first, create + fund a fresh Otari key (Tier C), save to git-ignored `.env`, and re-run Gate 5 in `/gate-concierge`.
