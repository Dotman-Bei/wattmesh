# Guide Runsheet — Open Agentic Web Challenge

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs)
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** `Dotman-Bei/open-agentic-web-2026` *(private; pipeline-created event-named repo — rename to `<project-slug>` at Step 0 `idea-forge`)*
- **Local Clone:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026`
- **Deadline / Calendar:** Jan 11, 2027 @ 5:00pm GMT+1 *(~16 days, 20 hours remaining from 2026-12-25 21:02 GMT+1)*
- **User Goal:** Win 1st place overall and host/sponsor challenge(s)
- **User Skills:** TypeScript/React, Python, Solidity/Foundry, etc.
- **Guide Seat Active Model:** `Gemini Helium (High)` *(note: `.agents/routing.json` `gemini` profile targets `Gemini Carbon (High)` for `standard/high`, with `Gemini Helium (High)` as automatic fallback)*

## Routing Profile

- **Recommended Profile:** `gemini` *(default — matches live `invoke_subagent` enum in this environment: `Gemini Neon`, `Gemini Carbon`, `Gemini Helium`, `Gemini Hydrogen`, `pro`, `flash`, `flash_lite`; Claude 5.5 partner models are not exposed in this session's tool schema).*
- **Fallback note:** If Neon/Carbon are quota-limited on your plan, switch to `ROUTING: profile=free` (`Gemini Helium (XHigh)` for `top`, `Gemini Helium (High)` for `standard`).

## Tollgate Report & Verdicts

- **Report Path:** *Pending Step `0a` (`docs/tollgate/2026-12-25-tollgate.md` will be created by `resource-extractor` Stage 0).*
- **Quick Boot Pre-Checks Observed by Guide (2026-12-25):**
  - Row 1 (`git` + identity): PASS (`git version 2.54.0.windows.1`, `Dotman-Bei <bamigboyeemmanuel401@gmail.com>`)
  - Row 2 (`gh` auth): PASS (`Dotman-Bei`, keyring, https, repo scopes)
  - Row 3 (Kit installed): PASS (all 11 skills present in `~/.gemini/config/skills/` + `build-executor.md` in `~/.gemini/config/agents/`)
  - Row 4 (Canonical project repo): PASS (`Dotman-Bei/open-agentic-web-2026` created private & cloned)
  - Row 5 (`browser` subagent): PASS (listed in session subagents)
  - Row 9 (Node >= 20 / 22): PASS (`v22.23.4`, `npm 10.9.9`)
  - Row 11 (Python 3.10–3.13): PASS (`3.12`)
  - Row 16 (Disk >= 2 GB): PASS (`~53.5 GB` free on `C:`)
  - Row 17 (Custom agents active): PASS (`build-executor`, `build-executor-pro`, `plan-reviewer`, `mastermind-judge`, `pipeline-step-runner`)
  - Rows 6, 8, 10, 12, 13, 14, 15, 18, 19, 20: To be formally probed and stamped in Step `0a` Stage 0 tollgate.

## Goal & Strategy Decisions

- **Pipeline Steps Planned:** `0a, 0, 1, 1.5 (conditional on UI / Frontend contract), 2, 2.5, 3` *(all steps)*
  - `0a` (`resource-extractor`): **RUN** — Essential to extract verbatim Devpost judging criteria/weights, tracks, rules, sponsor/host APIs, and the full `cognizant-ai-labs/agentic-web` repo + `worldwide_agentic_web_mvp_spec.md`.
  - `0` (`idea-forge`): **RUN** — Fresh start, no idea chosen yet; needed to diverge ≥20 candidates + bolder-pass and converge on a 1st-place rubric-winning brief.
  - `1` (`architect`): **RUN** — Produces spec, TDD plans, `manifest.json`, `submission-draft.md`, and stack tollgate rows.
  - `1.5` (`frontend-taste`): **RUN (expected — confirm after Step 1)** — Likely needed because winning hackathon demos in Agentic Web challenges benefit heavily from a strong visual UI/app (`## Frontend contract` in spec). Skip only if Step 1 spec has no `## Frontend contract`.
  - `2` (`orchestrator`): **RUN** — Autonomous TDD build via fresh executor subagents.
  - `2.5` (`demo-studio`): **RUN** — Devpost submissions almost always require/strongly reward a demo video; must complete BEFORE Step 3 closing pass.
  - `3` (`gate-concierge`): **RUN (2 passes)** — `preflight` (can start parallel after Step 1) for keys/deploys/repos + `closing` after Step 2.5 for public flip & Devpost submission.
- **Calendar Fit (Preliminary):** ~16.8 days remaining is generous for the full pipeline (`0a` → `0` → `1` → `1.5` → `2` → `2.5` → `3`), with buffer for iteration, live deployment, polished UI, and demo video. Final calendar-fit call will be re-checked after Step `0` commits the brief.
- **Track Shortlist (≤3 — Provisional, to lock after Step `0a` commits `tracks.md`):**
  1. **Overall First Place / Main Track** — Primary target per user goal.
  2. **Cognizant AI Labs / Host Agentic Web Challenge** — Directly tied to `worldwide_agentic_web_mvp_spec.md`; deep spec mastery yields maximum double-dip leverage.
  3. **Top Partner/Sponsor Track (TBD from `tracks.md`)** — Will pick the single best-fitting sponsor prize with strong TypeScript/React or Python overlap (only pull in Solidity/Foundry if a real track/spec requirement demands on-chain verification).
- **Risk Appetite Recommendation:** **`novel-wow` (recommended)** — With ~16.8 days on the clock and a goal of winning 1st place + host challenge, a bold, technically distinctive MVP deeply compliant with Cognizant's Worldwide Agentic Web spec beats a safe generic agent demo. Final choice belongs to the user.
- **Sponsor Extraction Depth:** **Deep on host (`cognizant-ai-labs/agentic-web` + MVP spec + any linked SDKs/repos/endpoints/schemas) + broad-to-deep on top prize tracks** — Extract verbatim protocol schemas, message formats, registry/discovery contracts, SDK APIs, auth/identity rules, and example flows from the host repo, plus verbatim sponsor track requirements and SDK signatures from Devpost.

## Step Status

| Step | Skill | Active Model | Status | Baton Path |
|---|---|---|---|---|
| `0a` | `resource-extractor` | Pending (`top` / `high`) | **NEXT** | `docs/resources/2026-12-25-open-agentic-web/` + `docs/tollgate/2026-12-25-tollgate.md` |
| `0` | `idea-forge` | Pending (`top` / `max`) | Pending | `docs/idea-forge/*-brief.md` |
| `1` | `architect` | Pending (`top` / `xhigh`) | Pending | `docs/build/{specs,plans,manifest.json}` + `docs/gates/submission-draft.md` |
| `1.5` | `frontend-taste` | Pending (`top` / `high`) | Conditional (if UI) | `docs/design/frontend-reference.md` + `*-frontend-ui.md` |
| `2` | `orchestrator` | Pending (`top` / `high`) | Pending | Verified scoped task commits |
| `2.5` | `demo-studio` | Pending (`standard` / `high`) | Pending | `docs/demo/*-demo-script.md` + `demo/` + video URL |
| `3` | `gate-concierge` | Pending (`standard` preflight / `top` closing) | Pending | `docs/gates/*-gate-ledger.md` |

## Single Next Action

Open a **fresh Antigravity session** with **Tier `top` · Effort `high`** (`Gemini Neon (High)`, or `Gemini Helium (Extra)` on Free/Plus) and paste the Step `0a` (`/resource-extractor`) kickoff prompt targeting `Dotman-Bei/open-agentic-web-2026`.

## Open Blockers

- None. *(Confirm routing profile preference `gemini` vs `free`, and `novel-wow` vs `safe-feasible` before or at Step `0`.)*
