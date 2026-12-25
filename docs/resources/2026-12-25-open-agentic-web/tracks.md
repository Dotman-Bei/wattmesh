# Tracks, Prize Structure & Strategic Focus Areas — Open Agentic Web Challenge

- **Source URLs:**
  - https://cognizant-agenticweb.devpost.com/
  - https://cognizant-agenticweb.devpost.com/rules
  - https://cognizant-agenticweb.devpost.com/resources
  - https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md#7-extensions-and-community-opportunities
- **Fetch Date:** 2026-12-25

---

## 1. Official Prize Tracks (No Separate Sponsor Bounties)

Unlike multi-sponsor bounty hackathons, the **Open Agentic Web Challenge** has **NO separate sponsor side-tracks or stackable bounties**. Every non-employee submission competes in ONE unified main competition:

| Track / Prize Tier | Sponsor | Prize Pool | Winners | Minimum Qualifying Bar | Required Tech |
|---|---|---|---|---|---|
| **Overall Main Competition (1st / 2nd / 3rd Place)** | Cognizant (+ Mozilla Otari credits & Aston Martin F1 SWAG) | **1st:** `$5,000` cash + `$1,500` Otari credits + F1 helmet/cap/pullover<br>**2nd:** `$3,000` cash + `$750` Otari credits + F1 cap/pullover<br>**3rd:** `$2,000` cash + `$500` Otari credits + F1 cap | 3 (1 per place) | 1. **Pass Stage 1** automated conformance (`node conformance/check_site.mjs <URL>` -> `PASS`).<br>2. Live public HTTPS open agentic website (Jan 11–18+).<br>3. Browser demo video (`< 2:00` on YouTube), screenshots, English description. | Standard open web (HTML/CSS/JS/JSON), **WWAW MVP Profile 0.2/0.3** (`agent-manifest.json`, `.network.json`, browser JS runtime, CORS `*`, grounded capability, irreversible confirmation, BYOK/default router). |
| **Employee Prize** *(ineligible for non-employees)* | Cognizant / Partners | `$250` Otari credits + SWAG + social promotion | 1 | Same Stage 1 + Stage 2 bar; restricted exclusively to Sponsor/Partner/affiliate employees. | Same as above. |

> **Stacking rule (Official Rules §8):** *"A submission is eligible to receive up to one (1) prize."*

---

## 2. Official Problem Verticals & Inspiration Categories (from Devpost Resources & Spec §7)

Because there are no separate tracks, winning **1st Place Overall** means maximizing all four **25% equally weighted Stage 2 criteria** (`Technological Implementation`, `Design`, `Potential Impact`, `Quality of the Idea`) while earning an effortless **Stage 1 PASS** across every check (`S1–P6`).

The Devpost Overview, Resources page, and MVP Spec §7 explicitly highlight these high-value categories:

| Category | Official Prompt / Inspiration (Verbatim / Spec §7) | Judge Panel Resonance | Competition Density (from 316-site directory) |
|---|---|---|---|
| **A. Multi-Site Agentic Commerce, Booking, Negotiation & Arbitration** | *"An agentic website that books, compares or negotiates on your behalf by talking to other agentic websites or agents"* · Spec §7: *"Transactions negotiation and arbitration: Policy-bound mandates, sealed bids, deterministic negotiation, settlement controls, and auditable receipts through a trusted arbiter."* | **Babak Hodjat** (Cognizant CAIO — literally authored `babakatwork/agent-commerce-demo` arbiter system!) | Medium (`~65` commerce/local sites, but very few with true deterministic negotiation/arbitration across live multi-origin sites) |
| **B. Real-World Agentified Websites & Cross-Site Workflows** | *"Agentify a website"* — real domain sites that expose grounded `website_*` tools, CRUSE generative UI, `sly_data` private context, and live cross-origin peer calls via `bridge/bridge-actions.js` | **All 5 judges** (especially `Design` + `Potential Impact` + `Quality of the Idea`) | High overall, but most entries are thin demos or single-origin; true multi-origin peer ecosystems with cohesive UX stand out |
| **C. Discovery, Registries & Verifiable Trust / Identity** | *"A directory or discovery agent that lets agents find each other across platforms"* · *"A trust or identity component that lets agents verify who they're talking to"* | **Ramesh Raskar** (MIT Media Lab / Project NANDA Founder) | **Very Crowded (`145` security/trust/audit sites + `55` directories)** — hard to stand out unless uniquely novel |
| **D. Reusable Open-Source Infrastructure / Libraries / Converters / CRUSE** | *"A reusable JavaScript library that turns any web page into an agent other agents can talk to"* · *"Entrants who build additional tools or services while creating their Project and share them with the community may describe and link them in their Submission. These may be considered under the Potential Impact criterion."* | **Toto Bille** (Mozilla.ai), **Risto Miikkulainen** (UT Austin), **Madisen Taylor** (AI Commons) | **Crowded (`164` dev tools/builders/checkers)** — best used as a **companion OSS deliverable** accompanying a flagship real-world agentic product rather than a bare dev-only tool |
| **E. Non-Chatbot / Adaptive UI & Pluggable Local/Keyless Inference** | Spec §7: *"while examples of agentic sites linked from this spec tend to take the shape of chatbots, they need not necessarily be invoked in this manner. For example, one can conceive of agents auto redesigning a web page as it is being used, through analysis of implied context and user behavior."* + Local/WebGPU or publisher-funded zero-friction default inference + BYOK. | **Risto Miikkulainen** (AI/evolutionary systems) + **Design** & **Quality of the Idea** criteria | **Low (`37` keyless/local sites; very few non-chatbot / generative-UI-first products)** — high whitespace! |

---

## 3. Partner Ecosystem Alignment (Non-Mandatory Optional Value-Add)

None of the partner tools below are mandatory for Stage 1, but strategic integration can strengthen **Technological Implementation** and **Potential Impact**:

1. **Cognizant AI Lab (`agentic-web` / Neuro SAN / nsDeploy / CRUSE):** **Mandatory spec target** (`MVP Profile 0.3`). Deep mastery of `conformance/check_site.mjs`, multi-agent HOCON delegation, CRUSE generative UI, `sly_data` privacy boundaries, and `bridge/bridge-actions.js` cross-site actions directly wins Criterion 1 (`Technological Implementation`, 1st tie-breaker!).
2. **Mozilla Otari (`otari.ai`):** Official default BYOK router in the host templates (`https://api.otari.ai/api/v1` / `https://eu.api.otari.ai/api/v1`, `Connect with Otari` OAuth PKCE, `alibaba/qwen3.8-flash`). **Note:** If used, Devpost asks for your Otari account email + 1–2 sentences of constructive Otari feedback; Toto Bille (Mozilla.ai) sits on the judging panel. Free `$10` vouchers are exhausted, so BYOK compatibility with Otari + OpenRouter + OpenAI + Anthropic (plus optional publisher-funded zero-key default) ensures every judge can test effortlessly regardless of which key they hold.
3. **MIT Media Lab NANDA (`nandaindex.org`):** Optional agent registration / `AgentFacts` / `/.well-known/agent-card.json` discovery metadata. High alignment with Judge Ramesh Raskar if it fits naturally (do not force it if it adds bloat).
4. **AWS / Static Hosting:** Any public HTTPS host with CORS `*` works (Cloudflare Pages/Workers, Vercel, GitHub Pages, AWS CloudFront/S3). Note that `conformance/check_site.mjs` flags hosts that sleep, return bot challenges, or omit `Access-Control-Allow-Origin: *` on redirects/files.

---

## 4. Recommended Track Focus for `/guide` Shortlist

Since there is **1 unified competition**, the optimal campaign strategy for `/guide` is:
- **Primary Target:** **1st Place Overall (`$5,000` cash + `$1,500` Otari credits + signed F1 helmet/swag)**
- **Dual-Leverage Angle:** Build a **flagship, complete, non-obvious real-world agentic web product** (winning `Design` + `Quality of the Idea` + `Technological Implementation`) **AND** publish a **clean reusable open-source component/tool** extracted from the build (explicitly triggering the bonus language in `Potential Impact`: *"Does the project include any tools or services the Entrant built and shared with the community while creating the Project?"*), while supporting **Otari + OpenRouter + OpenAI BYOK** (and optionally a rate-limited publisher-funded keyless mode) and scoring **100% green (`PASS` with zero warnings)** on `node conformance/check_site.mjs`.
