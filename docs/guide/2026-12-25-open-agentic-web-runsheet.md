# Guide Runsheet — Open Agentic Web Challenge (`WattMesh`)

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs) — **Project: `WattMesh`**
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Official Rules: https://cognizant-agenticweb.devpost.com/rules
  - Host Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** **`Dotman-Bei/wattmesh`** *(private until Pass 3B Gate 6 / Task `:9`)*
- **Local Clone Path:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026`
- **Deadline / Calendar:** **Jan 11, 2027 @ 5:00 pm GMT+1** (`8:00 am PT` / `16:00 UTC`) *(~14 days, 20 hours remaining from 2026-12-27 20:45 GMT+1)*
- **Mandatory Live Uptime Window:** **Jan 11 – Jan 18, 2027 (5:00 pm PT)** minimum
- **User Goal:** Win 1st place overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/cap/pullover)
- **Guide Seat Active Model:** `Gemini Helium (High)`

## Live Production Assets

- **Primary (`dispatch`):** `https://wattmesh.pages.dev` *(updated with `a0db34c` P5 modal polish `4358a043`)*
- **Peer 1 (`solarCoop`):** `https://wattmesh-solar.pages.dev`
- **Peer 2 (`evFleet`):** `https://wattmesh-evfleet.pages.dev`
- **Peer 3 (`arbiter`):** `https://wattmesh-arbiter.pages.dev`
- **Stateless CORS `/mcp` Worker:** `https://wattmesh-mcp.wattmesh.workers.dev/mcp`
- **Public YouTube Demo (`1:42.9`, `-14.6 LUFS`, logged-out verified):** `https://youtu.be/9WWlDtJlJVM`

## Step Status

| Step | Skill | Active Model | Status | Baton Path / Commit |
|---|---|---|---|---|
| `0a` | `resource-extractor` | `Gemini Neon (High)` | **DONE** | `0c9dc66`, `89a4806` |
| `0` | `idea-forge` | `top` / `max` | **DONE** | `f8fb5bd` (renamed → `Dotman-Bei/wattmesh`) |
| `1` | `architect` | `top` / `xhigh` | **DONE** | `ed8cae3`, `9078a2b`, fix `ae0dedf` |
| `1.5` | `frontend-taste` | `top` / `high` | **DONE** | `9ff6f69` (Spade visual system) |
| `2` | `orchestrator` | `Gemini Neon (High)` | **DONE (`29 / 29` automated, `0` retries)** | `e69d100..d37b89b` |
| `3A` *(Gates 1–3)* | `gate-concierge` | `top` / `high` | **DONE (5 live URLs + P5 polish)** | `36c5b33`, `5a519f2`, `1672910`, `4b76d60`, `a0db34c` |
| `3A` *(Live Gemini Rehearsal)* | `gate-concierge` | `top` / `high` | **PASS (`018ddc5`)** | `models/gemini-3.1-flash-lite` 23/23 HTTP 200, 3 peers, 3 P5, 0 leaks, P4 Decline+Confirm (`WM-00CDAD6FCE73`) |
| `2.5` | `demo-studio` | `Gemini Carbon (High)` | **DONE (`96653ab`)** | `https://youtu.be/9WWlDtJlJVM` (`1:42.9`, `-14.6 LUFS`, public, logged-out verified, `storage-state*.json` clean) |
| `3B` *(Gates 6–8)* | `gate-concierge` | Pending (`top` / `high`) | **NEXT (FINAL STEP)** | Gate 6 (`:9` flip repo public), Gate 7 (resolve ALL `TBD-post-build:` incl. line 8 + fill Devpost draft w/ 3 screenshots), Gate 8 (`:10` final Devpost submit + optional PR to `docs/agentic_websites.md`) |

## Flags Passed to Pass 3B (`/gate-concierge`)

1. **`submission-draft.md` line 8** literally contains the string `` `TBD-post-build:` `` — remove/reword it too so the `/TBD-post-build:/i` gate passes!
2. **Screenshots:** Upload 3 crisp PNGs (`monitor`, `negotiate`, `settled` — from `docs/design/build/` or fresh live `https://wattmesh.pages.dev/` captures) to Devpost.
3. **Honest Stage-1 + Otari notes:** Report 4/4 live HTTPS `--scripted-only` PASS + 23/23 live Gemini `models/gemini-3.1-flash-lite` multi-origin PASS (and note Otari key balance was `$0.00` — official Stage 1 uses Cognizant's funded key). Include Otari account email (user-supplied) + 1–2 sentences onboarding feedback if listing Otari usage.
4. **Before flipping `PUBLIC` (Gate 6):** Double-check `git ls-files` and recent commits contain zero secrets / `.env` / API keys.
5. **Security cleanup reminder:** Revoke old Otari test key in `otari.ai/dashboard` and remove `GEMINI_API_KEY` from local `.env`.

## Single Next Action

Open a **fresh Antigravity session** (or resume your existing `/gate-concierge` session) at **Tier `top` · Effort `high`** (`Gemini Neon (High)`) to execute **Pass 3B**: Gate 6 (`:9` repo-public flip), Gate 7 (resolve markers + fill Devpost draft with 3 screenshots), and Gate 8 (`:10` final Devpost Submit) — each on its own separate explicit consent!
