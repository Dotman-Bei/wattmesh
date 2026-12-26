# Guide Runsheet — Open Agentic Web Challenge (`WattMesh`)

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs) — **Project: `WattMesh`**
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Official Rules: https://cognizant-agenticweb.devpost.com/rules
  - Host Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** **`Dotman-Bei/wattmesh`** *(private; renamed from `Dotman-Bei/open-agentic-web-2026` at Step 0)*
- **Local Clone Path:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026`
- **Deadline / Calendar:** **Jan 11, 2027 @ 5:00 pm GMT+1** (`8:00 am PT` / `16:00 UTC`) *(~16 days, 8 hours remaining from 2026-12-26 08:55 GMT+1)*
- **Mandatory Live Uptime Window:** **Jan 11 – Jan 18, 2027 (5:00 pm PT)** minimum *(no login walls, paywalls, or bot challenges)*
- **User Goal:** Win 1st place overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/cap/pullover)
- **Guide Seat Active Model:** `Gemini Helium (High)`

## Routing Profile

- **Active & Verified Profile:** `gemini` *(verified in Step `0a` Row 18 probe on 2026-12-25; Claude 5.5 models not exposed in this environment's `invoke_subagent` enum; re-probe Row 18 at Step `2` boot).*
- **Fallback:** `ROUTING: profile=free` if Neon/Carbon hit quota limits mid-campaign.

## Tollgate Report & Verdicts

- **Report Path:** `docs/tollgate/2026-12-25-tollgate.md` (with `Stack requirements` from Step 1)
- **Verdicts:** `0a`: **CLEAR** · `0`: **CLEAR** · `1`: **CLEAR** · `1.5`: **CLEAR** · `2`: **CLEAR** · `2.5`: **CLEAR** · `3`: **CLEAR**
- **Stack Ready for Step 2:** `node v22.23.4`, `npm 10.9.9`, `gh` (`Dotman-Bei`), Google Chrome present; local `tsc`/`@types/node`/`wrangler` installed by `oss-toolkit:1`; Windows `check_site.mjs` probed by `conformance-and-deploy:2`.

## Locked Artifacts & Design

- **Spec:** `docs/build/specs/2026-12-25-wattmesh-design.md` (`ed8cae3`)
- **Design Reference (Step `1.5`):** **Spade** (`https://www.seesaw.website/websites/spade`) — *framed botanical-grid telemetry & inverted forest-slab landing* (`docs/design/frontend-reference.md` + screenshots in `docs/design/ref/`, logged in `~/.gemini/config/references/frontend-history.md`, commit `9ff6f69`).
- **Manifest:** `docs/build/manifest.json` (`9ff6f69`) — **33 tasks, 0 warnings** (`validate-manifest.mjs` independently re-verified by `guide`; 28 automated tasks + 5 `human_gate: true` tasks `conformance-and-deploy:6–10`). `conformance-and-deploy:5` depends on `frontend-ui:6`.
- **Orchestrator Review Mode Recommendation:** `autonomous` *(all 6 plans passed adversarial `plan-reviewer` review; pauses automatically at `conformance-and-deploy:6` human gate)*.
- **Post-Build Sequencing:** After Step `2` completes the 28 automated tasks and pauses at `:6`, execute live deploys & conformance (`:6–:8`) via `/gate-concierge`, then run **Step `2.5` (`/demo-studio`)** to capture & upload the `< 2:00` YouTube demo URL, and **then** run **Step `3` closing (`:9` public flip + `:10` Devpost submit)**.

## Step Status

| Step | Skill | Active Model | Status | Baton Path / Commit |
|---|---|---|---|---|
| `0a` | `resource-extractor` | `Gemini Neon (High)` (`top`/`high`) | **DONE** | `docs/resources/2026-12-25-open-agentic-web/` (`89a4806`) + `docs/tollgate/2026-12-25-tollgate.md` (`0c9dc66`) |
| `0` | `idea-forge` | `top` / `max` | **DONE** | `docs/idea-forge/2026-12-25-wattmesh-brief.md` (`f8fb5bd`), repo renamed → `Dotman-Bei/wattmesh` |
| `1` | `architect` | `top` / `xhigh` | **DONE** | `docs/build/{specs,plans,manifest.json}` (`ed8cae3`, `9078a2b`), `submission-draft.md` |
| `1.5` | `frontend-taste` | `top` / `high` | **DONE** | `docs/design/frontend-reference.md` + `docs/design/ref/` + `2026-12-25-frontend-ui.md` + 33-task `manifest.json` (`9ff6f69`) |
| `2` | `orchestrator` | Pending (`top` / `high`) | **NEXT** | 28 automated scoped task commits + local `check_site.mjs` + `docs/design/build/*.png` |
| `3` *(preflight)* | `gate-concierge` | Pending (`standard` / `high`) | Optional parallel | Cloudflare auth, subdomain check, BYOK/Otari key check |
| `2.5` | `demo-studio` | Pending (`standard` / `high`) | Pending *(after `:6–:8`, before `:10`)* | `docs/demo/*-demo-script.md` + `demo/` + `< 2:00` YouTube URL |
| `3` *(closing)* | `gate-concierge` | Pending (`top` / `high`) | Pending *(after 2.5)* | Repo-public flip (`:9`) + Devpost submission (`:10`) |

## Single Next Action

Open a **fresh Antigravity session** at **Tier `top` · Effort `high`** (`Gemini Neon (High)`, or `Gemini Helium (Extra)` on Free/Plus) and paste the **Step `2` (`/orchestrator`)** kickoff prompt targeting `Dotman-Bei/wattmesh` (`33` tasks, `28` automated + `5` human-gated).

## Open Blockers

- None. *(All tollgate verdicts CLEAR; calendar fit GREEN with ~16.3 days remaining.)*
