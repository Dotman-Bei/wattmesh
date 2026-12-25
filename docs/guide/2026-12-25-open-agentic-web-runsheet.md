# Guide Runsheet — Open Agentic Web Challenge

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs)
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Official Rules: https://cognizant-agenticweb.devpost.com/rules
  - Host Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** `Dotman-Bei/open-agentic-web-2026` *(private; pipeline-created event-named repo — **rename to `<project-slug>` at Step 0 `idea-forge`**)*
- **Local Clone:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026`
- **Deadline / Calendar:** **Jan 11, 2027 @ 5:00 pm GMT+1** (`8:00 am PT` / `16:00 UTC`) *(~16 days, 19 hours remaining from 2026-12-25 21:20 GMT+1)*
- **Mandatory Live Uptime Window:** **Jan 11 – Jan 18, 2027 (5:00 pm PT)** minimum *(no login walls, paywalls, or bot challenges)*
- **User Goal:** Win 1st place overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/cap/pullover)
- **User Skills:** TypeScript/React, Python, Solidity/Foundry, etc. *(note: challenge is pure open-web HTTPS + JSON + JS + optional MCP/A2A — no blockchain required unless naturally justified)*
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
- **Flagged Gap for Step 2:** `conformance/README.md` notes *"Windows is untested"* for `node conformance/check_site.mjs` — verify early in Step `2` (or via WSL/CI).

## Goal & Strategy Decisions

- **Pipeline Steps Planned:** `0a (DONE) → 0 → 1 → 1.5 (expected if UI / Frontend contract) → 2 → 2.5 → 3 (preflight + closing)`
- **Confirmed Track Shortlist (Locked from `tracks.md`):**
  - **No separate sponsor side-tracks exist** (max 1 prize per submission; Employee Prize excluded).
  1. **Unified Overall Main Competition — 1st Place Target** (`$5,000` cash + `$1,500` Otari credits + signed F1 swag).
     - **Stage 1 (Pass/Fail):** `node conformance/check_site.mjs https://your-site.example/` — non-negotiable green `PASS` across all 28 checks (`S1–P6`).
     - **Stage 2 (4 × 25% equal weight, sequential tie-break):**
       1. `Technological Implementation` (1st tie-breaker)
       2. `Design` (2nd tie-breaker)
       3. `Potential Impact` (3rd tie-breaker — explicitly rewards reusable OSS tools/services shared with the community)
       4. `Quality of the Idea` (4th tie-breaker)
  - **Partner Alignment (non-mandatory leverage inside the unified entry):** Deep WWAW MVP 0.3 / CRUSE / `sly_data` / `bridge/bridge-actions.js` mastery; BYOK support for **Mozilla Otari** (`api.otari.ai/api/v1` + `eu.api.otari.ai/api/v1`, noting Devpost requires Otari email + 1–2 sentences of feedback if used) alongside OpenRouter/OpenAI/Anthropic; optional NANDA `AgentFacts` / A2A card only if natural.
- **Ecosystem Differentiation Mandate (from 316 live sites in `prior-art.md`):**
  - Avoid bare security auditors/guards (`46%`, 145 sites), bare dev tools/linters (`52%`, 164 sites), and bare directories (`17%`, 55 sites).
  - Multi-origin peer calls are table stakes (`88%` are peer-linked).
  - High-value whitespace: **keyless/publisher-funded or local-model immediate UX** (`12%`, 37 sites) + **real MCP/A2A interop** (`11%`, 36 sites) + **non-chatbot/adaptive/CRUSE-first workspace UX** + **companion reusable OSS deliverable** backing a real-world flagship product.
- **Risk Appetite Recommendation:** **`novel-wow`** *(confirmed default unless user overrides to `safe-feasible`)* — ~16.8 days remaining + winner-take-most unified competition favors a bold, complete, non-obvious product over a safe template clone.
- **Calendar Fit:** Generous (~16.8 days remaining). Re-verify after Step `0` commits the brief's must-haves, multi-origin deployment topology, companion OSS scope, and `< 2:00` browser demo video plan.
- **Demo Video Constraints (verified from `event.md` + manager clarifications):**
  - Strictly **under 2 minutes** on public YouTube.
  - Real browser footage of the running site (NOT AI-generated website imagery).
  - AI/TTS voiceover (Kokoro default in `demo-studio`) and English captions **ARE permitted**.
  - Free `$10` Otari vouchers are exhausted; Otari is optional.

## Step Status

| Step | Skill | Active Model | Status | Baton Path / Commit |
|---|---|---|---|---|
| `0a` | `resource-extractor` | `Gemini Neon (High)` (`top`/`high`) | **DONE** | `docs/resources/2026-12-25-open-agentic-web/` (`89a4806`) + `docs/tollgate/2026-12-25-tollgate.md` (`0c9dc66`) |
| `0` | `idea-forge` | Pending (`top` / `max`) | **NEXT** | `docs/idea-forge/*-brief.md` |
| `1` | `architect` | Pending (`top` / `xhigh`) | Pending | `docs/build/{specs,plans,manifest.json}` + `docs/gates/submission-draft.md` |
| `1.5` | `frontend-taste` | Pending (`top` / `high`) | Conditional (expected if UI) | `docs/design/frontend-reference.md` + `*-frontend-ui.md` |
| `2` | `orchestrator` | Pending (`top` / `high`) | Pending | Verified scoped task commits + `check_site.mjs` PASS |
| `2.5` | `demo-studio` | Pending (`standard` / `high`) | Pending | `docs/demo/*-demo-script.md` + `demo/` + `< 2:00` YouTube URL |
| `3` | `gate-concierge` | Pending (`standard` preflight / `top` closing) | Pending | `docs/gates/*-gate-ledger.md` + Devpost submission |

## Single Next Action

Open a **fresh Antigravity session** set to **Tier `top` · Effort `max`** (`Gemini Neon (Extra)`, or `Gemini Helium (Extra)` on Free/Plus) and paste the Step `0` (`/idea-forge`) kickoff prompt. Note: `idea-forge` must rename `Dotman-Bei/open-agentic-web-2026` to `<project-slug>` after committing the winning brief.

## Open Blockers

- None. *(All tollgate verdicts CLEAR; confirm `novel-wow` vs `safe-feasible` before pasting Step `0` if you want to override.)*
