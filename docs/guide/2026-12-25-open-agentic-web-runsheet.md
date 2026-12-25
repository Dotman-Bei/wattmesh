# Guide Runsheet — Open Agentic Web Challenge (`WattMesh`)

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs) — **Project: `WattMesh`**
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Official Rules: https://cognizant-agenticweb.devpost.com/rules
  - Host Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** **`Dotman-Bei/wattmesh`** *(private; renamed from `Dotman-Bei/open-agentic-web-2026` at Step 0)*
- **Local Clone Path:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026`
- **Deadline / Calendar:** **Jan 11, 2027 @ 5:00 pm GMT+1** (`8:00 am PT` / `16:00 UTC`) *(~16 days, 18 hours remaining from 2026-12-25 23:05 GMT+1)*
- **Mandatory Live Uptime Window:** **Jan 11 – Jan 18, 2027 (5:00 pm PT)** minimum *(no login walls, paywalls, or bot challenges)*
- **User Goal:** Win 1st place overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/cap/pullover)
- **Guide Seat Active Model:** `Gemini Helium (High)`

## Routing Profile

- **Active & Verified Profile:** `gemini` *(verified in Step `0a` Row 18 probe on 2026-12-25 — `Gemini Neon (Low)`, `Gemini Carbon (Low)`, `Gemini Helium (Low)` all returned `OK` with zero quota errors; Claude 5.5 models not exposed in this environment's `invoke_subagent` enum).*
- **Fallback:** `ROUTING: profile=free` if Neon/Carbon hit quota limits mid-campaign.

## Tollgate Report & Verdicts

- **Report Path:** `docs/tollgate/2026-12-25-tollgate.md` (updated with `Stack requirements` in `9078a2b`)
- **Verdicts (2026-12-25):** `0a`: **CLEAR** · `0`: **CLEAR** · `1`: **CLEAR** · `1.5`: **CLEAR** · `2`: **CLEAR** · `2.5`: **CLEAR** · `3`: **CLEAR**
- **Stack Probe Notes:**
  - `node` `v22.23.4` PASS · `npm` `10.9.9` PASS · `gh` (`Dotman-Bei`) PASS
  - Google Chrome confirmed present at `C:\Program Files\Google\Chrome\Application\chrome.exe`
  - Local `devDependencies` (`typescript`, `@types/node`, `wrangler`) installed by `oss-toolkit:1` (`npm install`)
  - Cognizant `conformance/check_site.mjs` Windows probe covered early by `conformance-and-deploy:2` (+ `.github/workflows/conformance.yml` Ubuntu Chromium CI fallback)
  - Row 20 deferred until Step `2.5` scaffolds `demo/`

## Architectural Decisions Locked (Step 1)

- **Spec:** `docs/build/specs/2026-12-25-wattmesh-design.md` (`ed8cae3`)
- **Manifest:** `docs/build/manifest.json` (`9078a2b`) — **27 tasks, 0 warnings** (`validate-manifest.mjs` independently re-verified by `guide`)
- **Key Locked Choices:**
  - Pure static BYOK + keyless live deterministic workbench (zero-risk on Stage 1 `P1`/`P2`/`P6`; zero Workers AI 429 cap risk during Jan 11–18 judging)
  - Pure browser ES modules + static HTML/CSS across all 4 origins (zero bundler; `tsc --noEmit --checkJs`; `node:test`; deterministic `scripts/assemble-sites.mjs`)
  - Honest protocol-enforced `sly_data` compartment disclosure (not claimed as TEE/MPC secrecy from DevTools)
  - `clearSealedBids` & MCP `clear_sealed_pareto_bids` operate on public sealed offer envelopes without private `sly_data`
  - 5 `human_gate: true` (`model_tier: top`) tasks: `conformance-and-deploy:6` (MCP Worker deploy), `:7` (4× Pages deploys), `:8` (live 4-origin Stage-1 `check_site.mjs` with real BYOK/Otari key), `:9` (repo-public flip), `:10` (Devpost submit)
- **Sequencing Reminder (Post-Build):** Run **Step `2.5` (`/demo-studio`)** AFTER `conformance-and-deploy:6–8` (live deploys green) and **BEFORE** `conformance-and-deploy:10` (closing Devpost submit) so the public `< 2:00` YouTube demo URL resolves cleanly before finalizing `submission-draft.md` and `README.md`.

## Step Status

| Step | Skill | Active Model | Status | Baton Path / Commit |
|---|---|---|---|---|
| `0a` | `resource-extractor` | `Gemini Neon (High)` (`top`/`high`) | **DONE** | `docs/resources/2026-12-25-open-agentic-web/` (`89a4806`) + `docs/tollgate/2026-12-25-tollgate.md` (`0c9dc66`) |
| `0` | `idea-forge` | `top` / `max` | **DONE** | `docs/idea-forge/2026-12-25-wattmesh-brief.md` (`f8fb5bd`), repo renamed → `Dotman-Bei/wattmesh` |
| `1` | `architect` | `top` / `xhigh` | **DONE** | `docs/build/{specs,plans,manifest.json}` (27 tasks, 0 warnings), `submission-draft.md`, stack rows (`ed8cae3`, `9078a2b`) |
| `1.5` | `frontend-taste` | Pending (`top` / `high`) | **NEXT (REQUIRED)** | `docs/design/frontend-reference.md` + `docs/design/ref/` + `*-frontend-ui.md` + updated `manifest.json` |
| `3` *(preflight)* | `gate-concierge` | Pending (`standard` / `high`) | **OPTIONAL PARALLEL NOW** | `docs/gates/*-gate-ledger.md` (Cloudflare/Wrangler auth, BYOK/Otari key check) |
| `2` | `orchestrator` | Pending (`top` / `high`) | Pending *(after 1.5)* | Verified scoped task commits + local/live `check_site.mjs` PASS |
| `2.5` | `demo-studio` | Pending (`standard` / `high`) | Pending *(after live deploy :6–:8, before :10)* | `docs/demo/*-demo-script.md` + `demo/` + `< 2:00` YouTube URL |
| `3` *(closing)* | `gate-concierge` | Pending (`top` / `high`) | Pending *(after 2.5)* | Repo-public flip (`:9`) + Devpost submission (`:10`) |

## Single Next Action

1. **Required Next:** Open a **fresh Antigravity session** at **Tier `top` · Effort `high`** (`Gemini Neon (High)`) and paste the **Step `1.5` (`/frontend-taste`)** kickoff prompt.
2. **Optional Parallel:** Open another fresh session at **Tier `standard` · Effort `high`** (`Gemini Carbon (High)`) and paste **Step `3` (`MODE: preflight`, `/gate-concierge`)** to prepare Cloudflare auth / subdomains / BYOK key while Step `1.5` runs.

## Open Blockers

- None. *(All tollgate verdicts CLEAR; calendar fit GREEN.)*
