# Guide Runsheet — Open Agentic Web Challenge (`WattMesh`)

- **Event / Project:** Open Agentic Web Challenge (Cognizant AI Labs) — **Project: `WattMesh`**
- **Primary URLs:**
  - Portal: https://cognizant-agenticweb.devpost.com/
  - Official Rules: https://cognizant-agenticweb.devpost.com/rules
  - Host Repo: https://github.com/cognizant-ai-labs/agentic-web
  - MVP Spec: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md
- **Canonical Repo (`owner/name`):** **`Dotman-Bei/wattmesh`** *(private)*
- **Local Clone Path:** `c:\Users\bamig\Documents\VIBE CODE\Heisbei Builds\open-agentic-web-2026`
- **Deadline / Calendar:** **Jan 11, 2027 @ 5:00 pm GMT+1** (`8:00 am PT` / `16:00 UTC`) *(~16 days, 6.5 hours remaining from 2026-12-26 10:24 GMT+1)*
- **Mandatory Live Uptime Window:** **Jan 11 – Jan 18, 2027 (5:00 pm PT)** minimum
- **User Goal:** Win 1st place overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/cap/pullover)
- **Guide Seat Active Model:** `Gemini Helium (High)`

## Routing Profile

- **Active & Verified Profile:** `gemini` *(re-verified in Step `2` boot commit `e69d100`; zero retries across 24 completed tasks).*

## Tollgate Report & Verdicts

- **Report Path:** `docs/tollgate/2026-12-25-tollgate.md` (updated `e69d100`)
- **Windows Chrome + Cognizant `check_site.mjs` Verified:** Works out of the box on Windows (`Chrome/159.0.8154.113`); `solar-coop` (`14s`), `ev-fleet` (`8s`), and `arbiter` (`9s`) all returned **`Result: PASS` (`exitCode: 0, FAILS: []`)**.

## Step Status

| Step | Skill | Active Model | Status | Baton Path / Commit |
|---|---|---|---|---|
| `0a` | `resource-extractor` | `Gemini Neon (High)` | **DONE** | `0c9dc66`, `89a4806` |
| `0` | `idea-forge` | `top` / `max` | **DONE** | `f8fb5bd` (renamed → `Dotman-Bei/wattmesh`) |
| `1` | `architect` | `top` / `xhigh` | **DONE** | `ed8cae3`, `9078a2b` |
| `1.5` | `frontend-taste` | `top` / `high` | **DONE** | `9ff6f69` (Spade, 33 tasks) |
| `2` | `orchestrator` | `Gemini Neon (High)` | **PAUSED — `plan-bug` (`24/28` automated DONE, `0` retries)** | `e69d100..2541308` (`oss-toolkit`, `mcp-worker`, `agentic-sites`, `frontend-data`, `frontend-ui` + `conformance-and-deploy:1` all GREEN + 8 PNGs in `docs/design/build/`) |
| `1` *(fix)* | `architect` | Pending (`top` / `high`) | **NEXT (surgical 1-bug replan)** | Add `conformance-and-deploy:1.5`, update `:2` & `:5`, re-validate `manifest.json` |
| `2` *(resume)* | `orchestrator` | Pending (`top` / `high`) | Pending *(5 remaining automated tasks: `1.5, 2, 3, 4, 5`)* | Pause cleanly on `conformance-and-deploy:6..10` |
| `3` *(deploys `:6–:8`)* | `gate-concierge` | Pending (`top` / `high`) | Pending | Cloudflare Worker + 4× Pages + live BYOK/Otari `check_site.mjs` |
| `2.5` | `demo-studio` | Pending (`standard` / `high`) | Pending *(after `:6–:8`, before `:10`)* | `< 2:00` YouTube demo URL |
| `3` *(closing `:9–:10`)* | `gate-concierge` | Pending (`top` / `high`) | Pending | Repo-public flip (`:9`) + Devpost submit (`:10`) |

## Active Blocker (Mastermind `replan` — Not an Executor Failure)

1. **Plan Bug A (Critical Stage-1 fix on `dispatch`):** Removing `data-agent-check="start"` from `#btn-analyze-peak` stops Cognizant's `page_driver.mjs` from switching to `"marks"` mode and ensures `dispatch` runs in `"reference"` mode (`#ns-key`/`#ns-apply`/`#ns-input`/`#ns-send`) just like the 3 passing peers.
2. **Plan Bug B (`conformance-and-deploy:2` & `:5`):** `check_site.mjs --files-only` intentionally exits `1` (`page.not_run: "files-only"`) even when all 22 file checks pass → expose `filesPassed`; support `scriptedOnly: true` (`--scripted-only`); spawn `check_site.mjs` asynchronously (`spawn` Promise) so in-process `startLocalMesh` stays responsive.
3. **Visual polish (`dispatch-negotiate-desktop.png`):** Scope negotiate-mode dark-ink/light-ink overrides so `.wm-nav .wm-btn-secondary` and `.wm-origin-card` stay legible `#090F05` on white/sage surfaces.

## Single Next Action

Run the surgical `/architect` fix (`top` / `high`) to add `conformance-and-deploy:1.5`, update `:2` and `:5`, and regenerate `docs/build/manifest.json` — then resume `/orchestrator` to knock out the last 5 automated tasks!
