# Event Rules, Schedule, Judging & Prizes — Open Agentic Web Challenge

- **Event Name:** Open Agentic Web Challenge
- **Subtitle (verbatim):** *"Join the global initiative to help build the infrastructure and first pages of the open agentic web"*
- **Host / Sponsor & Administrator:** Cognizant Technology Solutions Corporation (`300 Frank W. Burr Blvd., Teaneck, NJ 07666`)
- **Primary Event Portal:** https://cognizant-agenticweb.devpost.com/
- **Official Rules:** https://cognizant-agenticweb.devpost.com/rules
- **Schedule:** https://cognizant-agenticweb.devpost.com/details/dates
- **Official Initiative Site:** https://worldwideagenticweb.org/
- **Canonical Host Repository:** https://github.com/cognizant-ai-labs/agentic-web
- **Format / Visibility:** Online · Public (`9,223` registered participants as of 2026-12-25)
- **Themes (Devpost):** `Machine Learning/AI`, `Web`, `Social Good`
- **Contact:** `info@worldwideagenticweb.org` · Slack (`https://join.slack.com/t/openagenticwe-llj6028/shared_invite/zt-4krq9h2rb-WGGziejcEKUpmXC_sMg8bw`) · GitHub Discussions (`https://github.com/cognizant-ai-labs/agentic-web/discussions`) · Devpost Forum (`https://cognizant-agenticweb.devpost.com/forum_topics`) *(Dec 17 FAQ confirms there is NO official Discord server; sidebar Discord link points to generic Devpost Discord).*
- **Fetch Date:** 2026-12-25 (verified via Antigravity `browser` subagent)

---

## 1. Deadlines & Schedule (Verbatim & Cross-Checked)

| Milestone | Official Rules (`Pacific Time`) | Overview / UTC | Devpost Schedule (`GMT+1`) |
|---|---|---|---|
| **Submission Period Opens** | Wednesday, November 11, 2026 (`8:00 pm Pacific Time`) | — | November 12, 2026 (`5:15 am GMT+1`) *(minor 15-min display variance vs Rules 8:00 pm PT = 5:00 am GMT+1)* |
| **Submission Deadline** | **Monday, January 11, 2027 (`8:00 am Pacific Time`)** | **January 11, 2027 at `16:00 UTC`** | **January 11, 2027 @ `5:00 pm GMT+1`** |
| **Judging Period** | Monday, January 11, 2027 (`10:00 am PT`) – Monday, January 18, 2027 (`5:00 pm PT`) | `18:00 UTC` Jan 11 – `01:00 UTC` Jan 19 | January 11 (`7:00 pm GMT+1`) – January 19 (`2:00 am GMT+1`) |
| **Winners Announced** | On or around Tuesday, January 19, 2027 (`8:00 am PT`) | Around Jan 19–20, 2027 *(expected around Davos — Nov 24 & Dec 17 Office Hours)* | January 19, 2027 (`5:00 pm GMT+1`) |

- **Mandatory Site Uptime Window (Official Rules §4 & Dec 17 Office Hour FAQ):**
  - *"The Entrant must make the Project available free of charge and without any restriction, for testing, evaluation and use by the Sponsor, Administrator and Judges until the Judging Period ends."*
  - **Minimum live window:** **January 11, 2027 through at least January 18, 2027 at 5:00 pm PT** (earliest date non-winners may take sites down; winners may be asked to keep sites live longer for the Davos announcement).

---

## 2. Eligibility (Verbatim — Official Rules §3)

- **Eligible Entrants:**
  - Individuals at least the **age of majority** where they reside at time of entry (*no parental consent form for minors — Discussion `46192`*).
  - **Teams** of Eligible Individuals *(no maximum team size limit stated in Official Rules)*.
  - **Organizations** (corporations, nonprofits, LLCs, partnerships, legal entities) existing at time of entry.
  - **Employee Entrants:** Employees of Sponsor, Partners, and their affiliates are eligible for the **Employee Prize ONLY** (any Team/Organization containing ≥1 Employee Entrant is restricted to the Employee Prize only).
- **Multiple Submissions:** Allowed — *"each Submission must be unique and substantially different from each of the Entrant’s other Submissions, as determined by the Sponsor and Devpost in their sole discretion."*
- **Excluded Jurisdictions & Parties:**
  - Residents/organizations of **Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea**, and any other U.S. OFAC comprehensively sanctioned country/territory, or where local/U.S. law prohibits participation/prizes.
  - Promotion Entities, Judges, anyone reporting to or working on the same team as a Judge, and their immediate family/household members.
  - Projects developed with financial/preferential support from Sponsor/Administrator, or Employee projects built as job duties / using non-public resources.

---

## 3. Judging Process, Criteria & Exact Weights (Verbatim — Official Rules §6)

> *"Sponsor and Administrator reserve the sole right to determine the eligibility and judging methodologies for all submissions. This process may utilize expert panels, peer review, automated AI-driven analysis, or any combination thereof to ensure efficient, fair, and objective evaluation."*

### Stage One — Automated Pass/Fail Gate (Mandatory)
> *"The first stage will determine via pass/fail whether the Project is a conforming open agentic website as described in Submission Requirements."*

- **Exact Stage One Judge Script (Devpost Update `48336` & `conformance/judging.md`):**
  ```shell
  node conformance/check_site.mjs https://your-site.example/
  ```
- **Verbatim warning from Update `48336`:** *"⚠️ Note: This is the script that will be run for Stage 1 of the judging phase. Please make sure your submission passes!"*
- **Top disqualification cause (Dec 17 Office Hour FAQ `48335`):** Missing `agent-manifest.json`, or sending a visitor's BYOK key to the entrant's own server instead of the LLM provider/router.
- **Browser extensions warning (Discussion `46260`):** Stage 1 opens the submitted URL in fresh Chrome with extensions disabled. *"The website needs to be the main submission."*

### Stage Two — Four Equally Weighted Criteria (`25%` each)
> *"All Submissions that pass Stage One will be evaluated in Stage Two based on the following equally weighted criteria (the “Judging Criteria”), and according to the sole and absolute discretion of the judges:"*

| Priority / Tie-Break Order | Criterion | Weight | Verbatim Definition (Official Rules §6) |
|---|---|---|---|
| **1 (1st Tie-Breaker)** | **Technological Implementation** | **25%** *(equal)* | *"How well is the project built, and how effectively does it use the open agentic web specification?"* |
| **2 (2nd Tie-Breaker)** | **Design** | **25%** *(equal)* | *"Does the project deliver a complete, coherent product experience not just a technical proof of concept?"* |
| **3 (3rd Tie-Breaker)** | **Potential Impact** | **25%** *(equal)* | *"Does the project make a credible, specific case for solving a real problem for a real audience and does the solution actually address it based on what's demonstrated? Does the project include any tools or services the Entrant built and shared with the community while creating the Project?"* |
| **4 (4th Tie-Breaker)** | **Quality of the Idea** | **25%** *(equal)* | *"Is this a creative, non-obvious use of an open agentic website and does the team show genuine understanding of the problem space?"* |

- **Tie-Breaking Rule (Official Rules §6):** Highest score on Criterion 1 (`Technological Implementation`) breaks ties first, then Criterion 2 (`Design`), then Criterion 3 (`Potential Impact`), then Criterion 4 (`Quality of the Idea`), then panel vote.

### Published Judges Panel (Overview Page)
1. **Babak Hodjat** — Chief AI Officer, Cognizant *(authored `babakatwork/agent-commerce-demo`)*
2. **Ramesh Raskar** — Prof. MIT Research and Founder Project NANDA
3. **Risto Miikkulainen** — Prof. Computer Science, UT Austin
4. **Toto Bille** — Snr. Engineer, Mozilla.ai
5. **Madisen Taylor** — Director, AI Commons *(spelled "Ditrector" verbatim on Devpost)*

---

## 4. Prize Breakdown (Verbatim — Official Rules §8 & Update `48254`)

Total advertised value: **`$10,000` cash + `$3,000` Mozilla Otari credits (`$13,000` total) + Aston Martin F1 signed SWAG + social promotion**.
**Prize cap:** *"A submission is eligible to receive up to one (1) prize."*

| Place / Prize | Cash (USD) | Mozilla Otari Credit | SWAG (Update `48254`) & Perks | Qty | Eligibility |
|---|---|---|---|---|---|
| **First Prize** | **`$5,000`** | **`$1,500`** | Replica F1 helmet, Alonso & Stroll signed Aston Martin F1 cap and team pullover, social promotion | 1 | All eligible non-employee submissions |
| **Second Prize** | **`$3,000`** | **`$750`** | Alonso & Stroll signed Aston Martin F1 cap and team pullover, social promotion | 1 | All eligible non-employee submissions |
| **Third Prize** | **`$2,000`** | **`$500`** | Alonso & Stroll signed Aston Martin F1 cap, social promotion | 1 | All eligible non-employee submissions |
| **Employee Prize** | `$0` | **`$250`** | SWAG, social promotion | 1 | Employee Entrants ONLY |

- **Payout & Tax Terms (Official Rules §8):** Verification affidavit due within **10 business days** of notification; payout within **60 days** of completed forms; winners pay wire/FX fees & taxes (`W-9` US / `W-8BEN` non-US).

---

## 5. Submission Requirements & Rule Discrepancies / Manager Clarifications

### Required Submission Checklist (Overview + Official Rules §4)
1. **Public Open Agentic Website URL** (HTTPS, live without login wall/paywall from Jan 11 – Jan 18+):
   - Publicly accessible conforming `.json` agent network file (`<network>.network.json` + `agent-manifest.json` with `Access-Control-Allow-Origin: *`).
   - Browser `runtime` capable of executing the agent network in JavaScript.
   - Interface allowing users or agents to interact with the agent network.
   - Optional interface allowing users to configure LLMs and API keys (BYOK) — note: **Judges test with their own LLM keys**, or via a publisher-funded default router (`Discussion 46134`, `Update 48335`).
   - Agent network interacts with the website (local site actions and/or MCP), and optionally calls and/or is callable by other agentic websites.
   - *Multi-site submissions (`Discussion 46232`):* Submit one entry with the primary site URL in `"Url To Your (Public) Open Agentic Web Site"` and list companion/partner site URLs in the project description.
2. **Text Description (in English):** Explains features, functionality, and (if updated from pre-existing work) what was significantly built during the Submission Period.
3. **Demo Video on YouTube (publicly visible, `< 2 minutes`):**
   - Strictly **under 2 minutes** (judges are not required to watch past 2:00).
   - Must show **real footage of the Project running in a web browser**.
   - Must not contain unauthorized third-party trademarks or copyrighted music/material.
4. **One or more screenshots** of the website.
5. **If using Mozilla Otari (Overview Page):**
   - Provide the **email on your Otari account** (to match usage).
   - Include **1–2 sentences** describing a problem faced when using Otari and how it could improve.
6. **Optional (Boosts Potential Impact criterion):** Describe and link any reusable open-source tools, libraries, schemas, or services built and shared with the community, and optionally open a PR to `docs/agentic_websites.md` (not mandatory for judging per Discussions `46271`, `46298`, `46217`, but increases ecosystem discoverability).

### Important Cross-Page Discrepancies & Official Manager Clarifications

| Topic | Overview Page Text | Official Rules Text | Official Manager Clarification (Updates & Discussions) |
|---|---|---|---|
| **Video Voiceover / "Not AI Generated"** | *"must include the Entrant explaining the Project (not AI generated)"* | *"should include the Entrant explaining the Project"* | **Clarified (`48335`, `45978`, `46064`, `46251`, `46290`):** AI/TTS voiceover, AI dubbing, slides, zoom-ins, clearly labeled sped-up waits, and English captions ARE permitted. *"The 'not AI generated' rule applies to the images themselves: we want to see real footage of the project running in a browser, and NOT an AI generated video of a website."* |
| **Open-Source Repo Requirement** | *"Everything you build is open source..."* | Does NOT require a public source repo; requires honoring OSS licenses if used | **Clarified by Olivier Francon (`46023`):** No source repo or open-sourcing of a repo is required (Resources FAQ updated). However, published `.json` networks + browser runtime are public by spec, and sharing reusable OSS tools explicitly helps **Potential Impact**. |
| **BYOK Key Forwarding Proxy** | Dec 17 FAQ says *"Send a visitor's key straight to the provider or router, never to your server."* | Spec §4 allows a same-origin BYOK forwarding proxy when a provider blocks CORS | **Clarified (`46238`):** Same-origin BYOK CORS forwarding proxy per Spec §4 is permitted IF it only forwards the visitor's `Authorization` header without substituting a publisher key or logging/storing it. Direct browser calls to CORS-enabled providers (Otari, OpenRouter, OpenAI, Anthropic) remain cleanest. |
| **Judging Criteria Count & Weights** | Lists 4 criteria, does NOT state Stage One or weights | Explicitly specifies **Stage One (pass/fail)** + **Stage Two (4 equally weighted = 25% each)** + sequential tie-breaking | **Official Rules §6 governs** (confirmed by Update `48336`). |
| **Otari Credits** | README says first 100 registrants get free credits | Rules link `otari.ai/dashboard` | **Dec 17 FAQ (`48335`) & Discussions (`46173`, `46273`):** All `$10` free Otari credit vouchers have been claimed; none remaining. |
| **AI Coding Tools** | Not mentioned | Original work product owned by Entrant | **Dec 17 FAQ (`48335`) & Discussions (`45972`, `46193`, `46206`):** AI coding assistants are explicitly permitted for both code and synthetic data. |

### Intellectual Property (Official Rules §4 & §7)
- Entrants retain **100% IP ownership** of their Submissions.
- Sponsor receives a non-exclusive license strictly for judging, plus a 3-year promotional/publicity right to showcase the Submission and contributors' names/likenesses.
- **No testnet/mainnet blockchain requirement:** This is a pure open-web / AI agent protocol hackathon (standard HTTPS web hosting + JSON + JS + optional MCP/A2A).
