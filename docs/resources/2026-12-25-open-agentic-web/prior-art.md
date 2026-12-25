# Prior Art, Official Reference Sites & Live Ecosystem Landscape

- **Sources:**
  - Community Directory (`docs/agentic_websites.md`): https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/agentic_websites.md (**316 live websites** listed as of 2026-12-25, with active PRs `#400–#409` still queuing)
  - Official Reference Sites: `examples/` in `cognizant-ai-labs/agentic-web` + live `*.wwaw.org` deployments
  - Judge Prototype: https://github.com/babakatwork/agent-commerce-demo
  - Devpost Project Gallery: https://cognizant-agenticweb.devpost.com/project-gallery *(unpublished as of 2026-12-25)*
- **Fetch Date:** 2026-12-25

---

## 1. Official Host Reference Sites & Judge Prototypes

| Name | One-Liner | Stack / Protocol Features | URL |
|---|---|---|---|
| **Marrow Point Triad** (`Little Oven Pizza`, `Tidewhistle Guesthouse`, `Marrow Point Harbor Tours`) | Three interconnected town businesses (pizza, guesthouse, boat tours) calling each other across three origins via `bridge/bridge-actions.js`, `write-window.js`, `sly_data` private booking codes, CRUSE forms, and Otari BYOK. | Static HTML/CSS/JS, `agentify-website` runtime, HOCON → `.network.json`, cross-origin read/write bridges | https://pizza.wwaw.org/ · https://guesthouse.wwaw.org/ · https://harbor.wwaw.org/ |
| **The Open Agentic Web Challenge Widget** | Official challenge portal assistant answering rules & participation questions from `worldwideagenticweb.org`. | WordPress plugin + WWAW v1.0.9 `.network.json` | https://worldwideagenticweb.org/ |
| **Agent Commerce Demo (Judge Babak Hodjat)** | Deterministic trusted-arbiter architecture for inter-agent commercial negotiation: policy-bound mandates, sealed bids, deterministic arbitration, settlement controls, and auditable receipts. | Neuro SAN / WWAW §7 extension reference | https://github.com/babakatwork/agent-commerce-demo |

---

## 2. Quantitative Snapshot of the 316 Live Community Submissions (`docs/agentic_websites.md`)

As of **2026-12-25**, **316** agentic websites are already listed in the host repo's directory (non-exclusive keyword overlap across descriptions):

| Theme / Pattern | Count (of 316) | Share | Saturation Signal for `idea-forge` |
|---|---|---|---|
| **Multi-site / Peer-linked / Bridge-callable** | **279** | 88% | **Baseline expectation** — being callable by peers (`bridge/bridge-actions.js`) is now table stakes for top contenders. |
| **Developer Tooling / Builders / Checkers / Retrofits** | **164** | 52% | **Heavily saturated** — dozens of manifest linters, retrofits, and studio wrappers already exist. |
| **Security / Trust / Audit / Conformance / Guards** | **145** | 46% | **Heavily saturated** — Agent Customs, NandaSeal, ScopeGate, Agent Crash Test, AgentTrust, Counterweight Guard, AegisWeave, etc. |
| **Museum / Education / Docs / Research / Science** | **100** | 32% | Moderate-High (includes federated museum collections like Open Docent). |
| **Finance / Crypto / Web3 / Escrow / Payments** | **76** | 24% | Moderate (e.g., Three Numbers XRPL, KYB/trade credit vaults). |
| **Health / Legal / Civic / Compliance / KYB** | **69** | 22% | Moderate — high real-world impact when grounded in real data & workflows. |
| **Commerce / Booking / Travel / Food / Local** | **65** | 21% | Moderate — many single-site clones of Marrow Point; few true multi-party negotiation/arbitration products. |
| **Directory / Registry / Discovery / Index** | **55** | 17% | Crowded (Agent Atlas already cited by name in the official host `README.md`!). |
| **Publisher-Funded / Keyless / WebGPU / Browser-Local LLM** | **37** | 12% | **Low saturation / High UX advantage** — lets judges experience the product immediately before entering a BYOK key (must still support BYOK for Stage 1!). |
| **MCP / A2A / WebMCP Integration** | **36** | 11% | **Low saturation** — real CORS-enabled MCP servers or dual WWAW + A2A Agent Card interoperability stand out. |

### Hosting Distribution (of 316 live sites)
`github.io` (88) · `pages.dev` (74) · `vercel.app` (64) · custom domains (56) · `workers.dev` (22) · `netlify.app` (6) · other PaaS (5) · `cloudfront.net` (1).
*Takeaway:* Cloudflare Pages/Workers (`pages.dev` / `workers.dev`) and Vercel/GitHub Pages dominate because they serve `_headers` CORS `*` cleanly with zero cold-start failures.

---

## 3. Notable Shipped Competitors to Benchmark Against (and Avoid Duplicating)

| Project | Category | One-Liner | Notable Architecture / Hook | URL |
|---|---|---|---|---|
| **Agent Atlas** *(cited in host README!)* | Directory + Checker + MCP | Directory & trust checker for the open agentic web; finds sites by capability, checks spec conformance, and exposes an MCP server. | Live MCP server + conformance scanner | https://agent-atlas-phi.vercel.app/ |
| **Open Handoff (3-Origin KYB Mesh)** | Multi-Origin Privacy / `sly_data` | Qualifies a business once and hands consented KYB fields to two independent partner origins (`ClearRail Payments`, `Meridian Supply Co.`) while blocking private fields (`passport_number`, `bank_balance`) via `sly_data` firewall + SHA-256 hash-chained receipts. | 3 separate `pages.dev` origins + keyless Cloudflare Workers AI publisher-funded router + `sly_data` proof + Apache-2.0 OSS | https://open-handoff-hub.pages.dev/ |
| **Open Docent (Multi-Museum Federation)** | Federated Cultural / Real Open Data | Multi-node museum federation (AIC, Cleveland Museum of Art, The Met CC0 datasets) sharing read actions across `workers.dev` origins. | Real public CC0 open-access museum datasets + clean multi-origin bridge reads | https://open-docent-met.open-docent.workers.dev/ |
| **Plainly (Agentic Edition)** | Consumer / Privacy / Local AI | Explains bank letters, bills, rental agreements & lab reports in plain words; agents only see redacted copy, running on Gemini Nano in-browser. | Client-side redaction + zero-key browser model | https://sainath998.github.io/plainly-agent/ |
| **Agent Crash Test** | Security / Conformance | Runs an "always-yes" adversarial model dry-run against any agentic site to expose unconfirmed actions and unauthorized egress. | Zero-key adversarial harness + 1-line embeddable script | https://d3c7h3snp0n4hj.cloudfront.net/ |
| **Agent Customs** | Security / Prompt-Injection Guard | "Passport control for AI agents" — inspects partner sites for prompt-injection/data-exfiltration traps before execution; 1-line drop-in guard. | 1-line reusable community guard + 4 shared read actions | https://montbaga.github.io/agent-customs/ |
| **NandaSeal / ScopeGate / MeshWeave Studio** | Trust / Sandbox / DAG Infra | ECDSA P-256 signed `AgentFacts` (`<nanda-seal>` badge), Web Worker + MessageChannel egress firewall, and multi-site DAG topology compiler. | Deep MVP 0.3 + Web Crypto + NANDA `AgentFacts` | https://cocvn157.github.io/nanda-seal/ · https://cocvn157.github.io/scopegate-studio/ · https://cocvn157.github.io/meshweave-studio/ |
| **Shutdown Clerk** | Dev Tooling / Local Model | Analyzes what breaks in a public GitHub repo before a vendor shutdown/breaking release with `file:line` evidence. | Small in-browser model + peer-callable | https://shutdown-clerk.pages.dev/ |
| **Deadline Desk** | Productivity / MCP + Bridge | Live board of hackathons/contests with milestone planning; exposes 3 bridge read actions backed by a read-only MCP service. | Bridge reads + real read-only MCP backend | https://deadline-desk-agent.pages.dev/ |
| **Benchmark Lens** | Research / Epistemic Audit | Verifies whether two AI benchmark reports are actually comparable before quoting score gaps; calls a peer glossary site. | Works without a key + BYOK peer glossary call | https://benchmark-lens-app.vercel.app/ |
| **Retrofit** | Agentification Builder | Pastes any public URL, scores agent-readiness, and builds a working companion agent from public pages. | Live-URL agentification tooling | https://retrofit.thecreativetoken.com/ |
| **Three Numbers** | Web3 / XRPL Trust | Reads live XRPL escrow commitment counts directly from the ledger with zero backend; peer-callable via read-only MCP. | Live ledger MCP + zero server | https://ledenti.github.io/trois-nombres/ |

---

## 4. Key Takeaways for Ideation (No Idea Chosen — Signal Only)

1. **Avoid pure "yet another security auditor / manifest linter / directory"** — 145+ security/audit tools and 55+ directories already crowd the field, and Agent Atlas is already featured in the official host README.
2. **Raise the bar set by the best current live entries** (e.g., `Open Handoff`, `Open Docent`, `Agent Crash Test`, `Benchmark Lens`):
   - **Zero-friction immediate judge experience:** Works meaningfully on load (via a real deterministic workbench + optional rate-limited publisher-funded router) AND cleanly supports BYOK (`Otari`, `OpenRouter`, `OpenAI`, `Anthropic`) so `conformance/check_site.mjs` passes 100% green.
   - **Genuine multi-origin / multi-site collaboration:** Calling real independent peer origin(s) with consent cards, `bridge/bridge-actions.js`, and verifiable `sly_data` privacy boundaries (not a fake single-page mock).
   - **Coherent, non-chatbot-only product UX (`Design` 25% + `Quality of the Idea` 25%):** Interactive domain workspace + CRUSE generative UI where the agent manipulates real page state and asks confirmation before irreversible actions.
   - **Reusable OSS community artifact (`Potential Impact` 25%):** Extract and link a genuine standalone reusable JS module/component/MCP server built during the project.
