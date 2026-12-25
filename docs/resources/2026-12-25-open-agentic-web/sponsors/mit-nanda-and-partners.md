# Partner Ecosystem Reference — MIT Project NANDA, AWS, UT Austin & AI Commons

- **Source URLs:**
  - Devpost Official Rules §2: https://cognizant-agenticweb.devpost.com/rules
  - Devpost Resources: https://cognizant-agenticweb.devpost.com/resources
  - NANDA Index: https://nandaindex.org/ · MIT Media Lab NANDA: https://www.media.mit.edu/groups/nanda/overview/ · WebAgentica: https://www.media.mit.edu/projects/webagentica/overview/
  - Project NANDA GitHub: https://github.com/projnanda/projnanda
- **Fetch Date:** 2026-12-25

---

## 1. MIT Media Lab — Project NANDA & NandaIndex

- **Judge Representative:** **Ramesh Raskar** — Prof. MIT Research and Founder Project NANDA
- **Official Role (Rules §2):** *"contributes pioneering research on the core infrastructure of the agentic web, including open agent discovery, identity and trust."*
- **What It Is:**
  - **NandaIndex (`nandaindex.org`):** A decentralized global resolution switchboard ("DNS for AI agents") mapping stable identifiers (handles, domains, DIDs, verified accounts) to machine-readable agent discovery descriptors across organizational boundaries.
  - **AgentFacts Schema:** Verifiable agent metadata record describing:
    - `id` — unique agent identifier
    - `handle` — human-readable handle
    - `owner` — cryptographic owner signature / identity
    - `endpoint` — active network/invocation URL
    - `capabilities` — declared tools/protocols (protocol-neutral across WWAW HOCON/JSON, MCP, A2A, NLWeb, REST)
  - **Quilt Architecture:** Domain-specific sub-registries + Quilt Hubs synced via CRDTs for low-latency global resolution.
  - **Self-Registration (`my.nandaindex.org`):** Optional registration flow where an agent submits initial `AgentFacts` and verifies ownership (e.g., via email verification) to become discoverable across the NANDA network.
- **Integration Fit with WWAW MVP 0.3:**
  - **Optional** for Stage 1 conformance (`check_site.mjs` does not require NANDA registration).
  - Clean interoperability touchpoints if relevant to the product:
    - Publishing optional A2A Agent Card at `/.well-known/agent-card.json` (Spec §3.3).
    - Publishing signed or verifiable discovery metadata / registering the deployed network URL (`https://<domain>/<network_name>`) on `nandaindex.org` (and `docs/agentic_websites.md`).
  - **Gap Note:** No public static REST/OpenAPI spec for programmatic `nandaindex.org` registration was exposed without auth; registration is interactive via `my.nandaindex.org` (recorded in `INDEX.md`).

---

## 2. Amazon Web Services (AWS)

- **Official Role (Rules §2):** *"brings global cloud infrastructure and agentic AI services, helping builders develop, deploy and scale secure, interoperable agents."*
- **Prize Track:** None separate (general partner/sponsor).
- **Integration Notes:** No AWS-specific SDK or hosting mandate exists in Official Rules or Stage 1 conformance. Any reliable HTTPS static host (`CloudFront + S3`, `Cloudflare Pages`, `Vercel`, `GitHub Pages`, `Netlify`) passes Stage 1 as long as it serves `agent-manifest.json` and `<network>.network.json` with `Access-Control-Allow-Origin: *`, fast response (`< 20 s`), zero bot-challenge interstitials, and uptime through Jan 18+.

---

## 3. UT Austin School of Computing

- **Judge Representative:** **Risto Miikkulainen** — Prof. Computer Science, UT Austin
- **Official Role (Rules §2):** *"contributes leading academic research in AI, grounding the initiative in rigorous science with access to researchers."*
- **Research Alignment:** Neuroevolution, multi-agent coordination, adaptive/evolutionary interfaces, real-world decision AI (co-founder / collaborator with Cognizant AI Lab on Neuro SAN & Evolutionary AI).

---

## 4. AI Commons

- **Judge Representative:** **Madisen Taylor** — Director, AI Commons
- **Official Role (Rules §2):** *"connects a global community of practitioners and makes sure the benefits of agentic AI reach builders and communities everywhere, not just a few."*
- **Strategic Alignment:** Strongly reinforces Devpost's `Social Good` theme and the `Potential Impact` criterion (*"solving a real problem for a real audience"* + open community tools/public good).
