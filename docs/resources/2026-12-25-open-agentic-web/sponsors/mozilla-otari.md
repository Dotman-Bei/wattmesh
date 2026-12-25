# Partner SDK & Provider Reference — Mozilla Otari & CORS LLM Routers

- **Sponsor / Partner:** Mozilla & Mozilla.ai (Otari)
- **Judge Representative:** **Toto Bille** — Snr. Engineer, Mozilla.ai
- **Prize Contribution:** `$1,500` (1st) / `$750` (2nd) / `$500` (3rd) / `$250` (Employee) Mozilla Otari credits
- **Official Sites & Docs:**
  - Portal: https://otari.ai/ · Dashboard: https://otari.ai/dashboard
  - GitHub Repo: https://github.com/mozilla-ai/otari (`1,147` stars, Apache-2.0, active daily commits)
  - Host Repo Otari Guide: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/providers/otari.md
  - Host Repo Providers Guide: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/providers/providers.md
  - Support Discord: https://discord.gg/AzMfpN3VNS (role `agentic-hackathon`, channel `#otari-ai`)
- **Fetch Date:** 2026-12-25

---

## 1. Devpost Submission Requirements (If Using Otari)

From the Devpost Overview page (verbatim):
> **If your project uses Mozilla Otari:**
> - Provide the email on your Otari account so we can match your submission to your usage.
> - In a sentence or two, include a problem you faced when using Otari and how it could improve.

- **Credit Voucher Status (Dec 17 Office Hour FAQ `48335` & Discussions `46173`, `46273`):** All `$10` free registrant Otari credit vouchers (first 100 registrants) have been **fully claimed**; no free vouchers remain. Using Otari is **optional**.

---

## 2. Hosted Otari API & Browser Integration

Otari is an open-source OpenAI-compatible AI gateway with built-in CORS support for static agentic websites.

### Endpoints & Key Prefixes
| Region | Base URL (MUST end in `/api/v1`) | Key Prefix | Endpoints |
|---|---|---|---|
| **US (Default)** | `https://api.otari.ai/api/v1` | `otk_` *(non-EU)* | `POST /api/v1/chat/completions`, `GET /api/v1/models`, `POST /api/v1/messages` (Anthropic-style) |
| **EU** | `https://eu.api.otari.ai/api/v1` | `otk_v1_eu_` | Same (wrong region returns **HTTP 421**) |
| **Self-Hosted** | `http://127.0.0.1:8042/api/v1` (or HTTPS host) | Custom `tk-...` | Same (requires `cors_allow_origins` in `config.yml`) |

### Recommended Default Model & Critical Gotchas
- **Recommended default model:** `alibaba/qwen3.8-flash` (used by all official host examples; reliably supports tool calling without requiring explicit `max_tokens`).
- **CRITICAL GOTCHA — `/api/v1` suffix:** Plain `/v1` returns `404`, which browsers surface as a CORS error.
- **CRITICAL GOTCHA — `max_tokens` bug on certain Otari models:** `alibaba/qwen3-14b` and `alibaba/qwen3-30b-a3b` fail on every request with `HTTP 400` (*"This model's maximum context length is 40960 tokens"*) when `max_tokens` is omitted (the reference browser runtime sends no `max_tokens`). Either use `alibaba/qwen3.8-flash` / `alibaba/qwen3-32b`, or pass `"max_tokens": 4096` if calling Otari from custom code/proxy.
- **Model selection check:** Query `GET /api/v1/models` and choose models with `"type": "chat"` and `"tools"` in `supported_parameters`.

### Zero-Copy OAuth PKCE (`Connect with Otari`)
- Supported natively in `skills/agentify-website/runtime/otari-connect.js`.
- Provides `Connect with Otari (US)` and `Connect with Otari (EU)` buttons in `⚙ AI model settings`.
- Zero app registration required: the site's origin is used as the OAuth `client_id`.
- Suggests a `$5` spending cap and `30-day` expiry on Otari's consent screen.
- Works on `https://` sites and `http://localhost` / `http://127.0.0.1` (hidden inside iframes).

### Official Client SDKs (Optional — for Backend/Proxy or Companion Tooling)
- **Python (`Python 3.11+`):** `pip install otari` / `uv add otari` · env vars: `OTARI_AI_TOKEN`, `OTARI_API_BASE`
- **TypeScript / Node (`Node 24+`):** `npm install @mozilla-ai/otari`
- **Go:** `github.com/mozilla-ai/otari-sdk-go`

### Self-Hosted Otari + Local Ollama (Zero-Key Dev Testing)
```yaml
# config.yml for mzdotai/otari:0.36.0
database_url: "sqlite+aiosqlite:///./otari.db"
default_pricing: true
providers:
  ollama:
    api_base: "http://host.docker.internal:11434"
    models: [gemma4:e4b]
pricing:
  "ollama:gemma4:e4b":
    input_price_per_million: 0
    output_price_per_million: 0
cors_allow_origins:
  - "*"
api_keys:
  local-test:
    secret: ${OTARI_LOCAL_API_KEY}
    user_id: local-test
```
*(Without a `pricing` entry, self-hosted Otari returns `HTTP 402`.)*

---

## 3. Other Browser-CORS-Compatible LLM Providers (`docs/providers/providers.md`)

Because judges bring their own keys (`CONFORMANCE_*_API_KEY`), supporting the reference runtime's multi-provider BYOK panel maximizes reliability:

| Provider | Base URL | Key Prefix | Example Tool-Calling Model | Browser CORS Notes |
|---|---|---|---|---|
| **Otari (US/EU)** | `https://api.otari.ai/api/v1` / `https://eu.api.otari.ai/api/v1` | `otk_` / `otk_v1_eu_` | `alibaba/qwen3.8-flash` | Native CORS + OAuth PKCE (`Connect with Otari`) |
| **OpenRouter** | `https://openrouter.ai/api/v1` | `sk-or-` | `qwen/qwen3.8-flash`, `google/gemma-4-31b-it:free`, `anthropic/claude-haiku-5.5` | Native CORS + OAuth PKCE (`Connect with OpenRouter`); `:free` tier limited to 20 req/min, 50/day |
| **OpenAI** | `https://api.openai.com/v1` | `sk-` | `gpt-4.1-mini` | Native CORS |
| **Anthropic** | `https://api.anthropic.com/v1` | `sk-ant-` | `claude-haiku-4-5` | Requires header `anthropic-dangerous-direct-browser-access: true` (sent by reference runtime since Nov 11, 2026); org may block CORS; `/models` not readable from browser |
| **Google AI Studio (Gemini)** | `https://generativelanguage.googleapis.com/v1beta/openai` | `AIza` / `AQ.` | `gemini-3.8-flash` | Reference `llm.js` preserves Gemini thought signatures (`extra_content`) on streamed tool calls |
| **LiteLLM (Self-Hosted)** | `http://127.0.0.1:4000/v1` | Virtual key | Configured alias | CORS open by default; restrict with `LITELLM_CORS_ORIGINS` |
| **Ollama (Local Only)** | `http://127.0.0.1:11434/v1` | Any non-empty string | `gemma4:e4b` | Localhost only; never expose publicly without a gateway |
| **Publisher-Funded Proxy** | `https://<your-worker>/v1` | None (`publisher_funded: true`) | Proxy-allowlisted model | Site pays for default visitor experience; BYOK switches to `byok_router` (must be distinct URL) |
