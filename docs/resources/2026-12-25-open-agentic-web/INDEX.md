# Resource Pack Index — Open Agentic Web Challenge (2026-12-25)

- **Event:** Open Agentic Web Challenge (Cognizant AI Labs)
- **Canonical Project Repo:** `Dotman-Bei/open-agentic-web-2026`
- **Tollgate Report:** [`docs/tollgate/2026-12-25-tollgate.md`](../../tollgate/2026-12-25-tollgate.md)
- **Extraction Date:** 2026-12-25
- **Submission Deadline:** **January 11, 2027 @ 8:00 am PT (`16:00 UTC` / `5:00 pm GMT+1`)**
- **Site Live Requirement:** At least **January 11 – January 18, 2027 (5:00 pm PT)**

---

## Table of Contents

| File | Contents |
|---|---|
| [`event.md`](./event.md) | Verbatim deadlines/timezones, eligibility, **Stage One pass/fail conformance gate (`conformance/check_site.mjs`) + Stage Two 4×25% equal judging criteria & tie-breakers**, judges list, `$10,000` cash + `$3,000` Otari credits + Aston Martin F1 signed SWAG prize table, submission checklist, and cross-page discrepancies + manager clarifications. |
| [`tracks.md`](./tracks.md) | Confirmed unified prize structure (1st/2nd/3rd overall + Employee Prize; **no separate sponsor side-tracks**; max 1 prize per entry), official theme/Spec §7 inspiration verticals, partner alignment, and shortlist recommendation for `/guide`. |
| [`sponsors/cognizant-agentic-web.md`](./sponsors/cognizant-agentic-web.md) | Deep host protocol reference: WWAW MVP Profile 0.3 tenets, exact `agent-manifest.json` & `.network.json` schemas, `registerActions` & `bridge/bridge-actions.js` signatures, `sly_data` rules, CRUSE generative UI protocol, all **28 Stage 1 checks (`S1–P6`)**, `data-agent-check` markup, CORS/CSP/Trusted Types hosting headers, and 4 verified live host peers. |
| [`sponsors/mozilla-otari.md`](./sponsors/mozilla-otari.md) | Mozilla Otari endpoints (`api.otari.ai/api/v1`, `eu.api.otari.ai/api/v1`), `otk_` / `otk_v1_eu_` prefixes, OAuth PKCE `Connect with Otari`, `alibaba/qwen3.8-flash` default & `max_tokens` gotcha, self-hosted Docker+Ollama setup, SDKs, Devpost Otari email/feedback rule, and CORS-compatible alternative providers (`OpenRouter`, `OpenAI`, `Anthropic`, `Gemini`, `LiteLLM`, publisher-funded proxy). |
| [`sponsors/mit-nanda-and-partners.md`](./sponsors/mit-nanda-and-partners.md) | MIT Media Lab Project NANDA / NandaIndex (`AgentFacts`, Quilt architecture), AWS, UT Austin School of Computing, and AI Commons partner roles and judge alignments. |
| [`prior-art.md`](./prior-art.md) | Official Marrow Point triad, Judge Babak Hodjat's `agent-commerce-demo` arbiter prototype, quantitative breakdown of all **316 live community entries** in `docs/agentic_websites.md`, hosting distribution, and 12 standout shipped competitors to benchmark against. |

---

## Provenance Table

| Source | URL | Fetch Date | Tool | Confidence / Gaps |
|---|---|---|---|---|
| Devpost Overview, Prizes, Judges, Criteria, Sponsors | https://cognizant-agenticweb.devpost.com/ | 2026-12-25 | `browser` (`flash`) | **High (verbatim)**. Cross-checked against Official Rules. |
| Devpost Official Rules | https://cognizant-agenticweb.devpost.com/rules | 2026-12-25 | `browser` (`flash`) | **High (verbatim)**. Authoritative for Stage 1/2 judging, 25% equal weights, tie-breaking, eligibility, IP, prizes. |
| Devpost Schedule / Dates | https://cognizant-agenticweb.devpost.com/details/dates | 2026-12-25 | `browser` (`flash`) | **High (verbatim)**. |
| Devpost Resources & FAQ | https://cognizant-agenticweb.devpost.com/resources | 2026-12-25 | `browser` (`flash`) | **High (verbatim)**. Older Slack invite superseded by Update `48319`. |
| Devpost Updates (all 12 announcements) | https://cognizant-agenticweb.devpost.com/updates | 2026-12-25 | `browser` (`flash`) | **High (verbatim)**. Includes Update `48336` (Stage 1 script), `48335` (Dec 17 FAQ), `48254` (F1 SWAG), `47965` (Nov 24 Q&A). |
| Devpost Discussions (all 27 topics) | https://cognizant-agenticweb.devpost.com/forum_topics | 2026-12-25 | `browser` (`flash`) | **High (verbatim)**. Official manager clarifications on TTS voiceover, no-repo rule, browser extensions, BYOK proxy, multi-site entries. |
| Devpost Participants | https://cognizant-agenticweb.devpost.com/participants | 2026-12-25 | `browser` (`flash`) | **High**. `9,223` participants (`6,385` solo, `1,380` team, `803` looking). |
| Devpost Project Gallery | https://cognizant-agenticweb.devpost.com/project-gallery | 2026-12-25 | `browser` (`flash`) | **Gap (unpublished)**: Managers have not published the gallery yet. |
| Host Repo Meta, Tree, Releases, PRs | https://github.com/cognizant-ai-labs/agentic-web | 2026-12-25 | `gh api` (read-only) | **High (verbatim)**. Release `0.2.3`, active daily merges (`pushed_at` 2026-12-25). |
| Host `README.md`, `quickstart.md`, `mvp_spec.md` | https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md | 2026-12-25 | raw HTTPS GET | **High (verbatim)**. MVP Profile 0.3 (18 Nov 2026). |
| Host Conformance Suite (`judging.md`, `README.md`, `how_it_works.md`, `criteria.mjs`) | https://github.com/cognizant-ai-labs/agentic-web/tree/main/conformance | 2026-12-25 | raw HTTPS GET | **High (verbatim)**. All 28 check IDs (`S1–P6`) & exact page-driver rules. |
| Host `agentify-website` Skill, References, Runtime README & Templates | https://github.com/cognizant-ai-labs/agentic-web/tree/main/skills/agentify-website | 2026-12-25 | raw HTTPS GET | **High (verbatim)**. Exact action, bridge, HOCON, manifest & runtime specs. |
| Host Providers Docs (`otari.md`, `providers.md`) | https://github.com/cognizant-ai-labs/agentic-web/tree/main/docs/providers | 2026-12-25 | raw HTTPS GET | **High (verbatim)**. Exact Otari/OpenRouter/OpenAI/Anthropic/LiteLLM/Ollama configs & gotchas. |
| Community Directory (`docs/agentic_websites.md`) | https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/agentic_websites.md | 2026-12-25 | raw HTTPS GET | **High (verbatim)**. 316 live websites analyzed. |
| Live Host Reference Peers (`*.wwaw.org` & `worldwideagenticweb.org`) | https://pizza.wwaw.org/agent-manifest.json (and `guesthouse`, `harbor`, `worldwideagenticweb.org`) | 2026-12-25 | HTTP GET | **High**. All 4 verified `200 OK` with `Access-Control-Allow-Origin: *`. |
| Upstream `nsdeploy` (`docs/cruse.md`, `docs/actions.md`) | https://github.com/cognizant-ai-lab/nsdeploy | 2026-12-25 | `gh api` + raw GET | **High (verbatim)**. Exact CRUSE & action bridge protocols. |
| Judge Prototype (`babakatwork/agent-commerce-demo`) & `neuro-san` / `otari` repo metadata | https://github.com/babakatwork/agent-commerce-demo · https://github.com/mozilla-ai/otari | 2026-12-25 | `gh api` | **High**. |
| Mozilla Otari SDKs, MIT NANDA Index, WWAW Initiative & Cognizant Blog | https://worldwideagenticweb.org/ · https://nandaindex.org/ · https://otari.ai/ | 2026-12-25 | `search_web` | **Medium-High**. Summarized from official domains & GitHub repos; see Gaps below for auth-gated portals. |

---

## Documented Gaps (Honest Non-Extractions)

1. **Devpost `Project gallery`:** Publicly accessible, currently unpublished (`"The hackathon managers haven't published this gallery yet, but hang tight!"`). Compensated via the live 316-site directory in `docs/agentic_websites.md`.
2. **Devpost `My projects` / Submission Form & `Join hackathon`:** Intentionally not visited/clicked per strict read-only rules (no login, registration, or form interaction). Exact required Devpost submission fields are documented from Overview + Official Rules §4; exact form UI will be verified by Step 3 `gate-concierge` during consented submission.
3. **Otari Dashboard & Free Vouchers (`otari.ai/dashboard`):** Auth-gated; official Dec 17 FAQ & Discussions confirm all `$10` free registrant vouchers are exhausted.
4. **NANDA Index Programmatic API (`my.nandaindex.org`):** Interactive registration requires auth/email verification; no unauthenticated static OpenAPI spec was found. Optional for Stage 1.
5. **Devpost Discussion `46336` ("Is there a maximum team size limit?"):** Posted ~3 hours before extraction with 0 replies; Official Rules §3 place no maximum limit on team size.
6. **GitHub Discussions GraphQL query in `cognizant-ai-labs/agentic-web`:** PowerShell CLI escaping errored on `-ai` flag parsing during one query; Devpost Discussions (all 27 topics) + Updates (all 12 posts) + repo Issues/PRs/Docs provided full official clarifications.
7. **Windows `conformance/check_site.mjs` compatibility note:** `conformance/README.md` states *"Windows is untested"* for `check_site.mjs` (even though `check_site.mjs` includes Windows Chrome profile-cleanup retry logic). Step 2 / `orchestrator` should test `conformance/check_site.mjs` early on this Windows machine (or via WSL/CI) before final submission.

---

## Handoff

- **Next Step:** Hand off back to **`/guide`** to review this committed resource pack, lock the strategy (unified 1st-place target + reusable OSS companion deliverable, `novel-wow` vs `safe-feasible`, routing profile `gemini`), and generate the filled Step `0` (`/idea-forge`) kickoff prompt.
- **Canonical Repo:** `Dotman-Bei/open-agentic-web-2026`
- **Resource Pack Path:** `docs/resources/2026-12-25-open-agentic-web/`
- **Tollgate Path:** `docs/tollgate/2026-12-25-tollgate.md`
