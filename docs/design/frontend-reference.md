# Frontend Visual Reference — WattMesh

- **Date:** 2026-12-25
- **Project:** WattMesh (`Dotman-Bei/wattmesh`)
- **Product Statement:** WattMesh is a 4-origin Open Agentic Web community microgrid and V2G peak-shaving clearinghouse for municipal grid operators, energy cooperatives, and judges, and the UI must give the feeling of **calm, trustworthy civic-grid precision that crisply activates into transparent, sealed-bid negotiation**.
- **Reference Screenshots:** `docs/design/ref/spade-desktop.png`, `docs/design/ref/spade-mobile.png`, `docs/design/ref/spade-hero-crop.png`, `docs/design/ref/spade-forest-crop.png`, `docs/design/ref/spade-cards-crop.png` (shortlist comparisons: `etched-desktop.png`, `etched-mobile.png`, `tempo-desktop.png`, `tempo-mobile.png`).

---

## Chosen

- **Name:** Spade
- **Seesaw Entry URL:** `https://www.seesaw.website/websites/spade`
- **Live URL:** `https://spade.com/`
- **Categories (Seesaw):** `AI`, `Data`, `Fintech`, `Payments`
- **One-line reason:** Spade's calm pale-sage telemetry canvas framed by precision ruler tick-marks paired natively with chamfered deep forest-green analytical slabs and electric botanical-lime highlights maps directly onto WattMesh's physical `monitor` → `negotiate` → `settled` clean-energy morph without inventing a single off-reference color or drifting into dark terminal clichés.

---

## Shortlist

1. **Etched** (`https://www.seesaw.website/websites/etched` → `https://www.etched.com/`) — *Lost:* Its austere cool-grey (`#EFEFEF`) long-form company memo layout relies almost exclusively on single-column prose and full-bleed hardware photography, providing too little structured card, chart, metric, and dual-mode state vocabulary for an interactive 4-origin Pareto clearing arena.
2. **Tempo** (`https://www.seesaw.website/websites/tempo-v2` → `https://tempo.com/`) — *Lost:* While crisp and institutional on off-white (`#F7F7F7`), its strictly monochrome black/grey/white palette lacks an authentic visual contrast shift to make WattMesh's keyless Austin monitor → Zero-Diesel negotiation morph physically unmistakable on screen.

*(History exclusion verified against `.agents/references/frontend-history.md`: `https://www.seesaw.website/websites/oxide` and `"dark systems-engineering telemetry console"` were excluded.)*

---

## Layout Archetype

`framed botanical-grid telemetry & inverted forest-slab landing`

---

## Page Anatomy

### 1. Primary Landing + Live Embedded Workbench (`/` — `sites/dispatch/index.html`)

Strict top-to-bottom section order mirroring Spade's landing architecture while mounting `#microgrid-workbench` and `#agent-app` directly in light DOM (required by Cognizant `conformance/check_site.mjs` Stage-1 invariants):

1. **Top Telemetry Announcement Ribbon** (`36px` height, full-bleed `#C9753D` warm ochre bar):
   - Centered single line: small `#F2DFAC` square monospace badge (`LIVE`) + live Austin Open-Meteo status summary (`AUSTIN FEEDER · 4-ORIGIN WWAW 0.3 MESH · ZERO LOGIN`) + quick jump link (`→`).
2. **Sticky Navigation Bar** (`64px` height, `#FFFFFF` background, `1px solid #E3EBD9` bottom rule):
   - Left: Geometric `WATTMESH` wordmark with crisp triangular accent dot (`#090F05` + `#3F7308`).
   - Center (single-line desktop): 4 monospace links (`Live Arena`, `4-Origin Mesh`, `Privacy Proof`, `OSS Toolkit`).
   - Right: Secondary boxed CTA (`Open Console` → `./console.html`, `#F4FAED` bg, `1px solid #D9E2CE`, `4px` radius).
3. **Ruler-Framed Hero + Live Interactive Preview Stage** (inset `max-width: 1360px` container on `#FFFFFF` outer rails with graduated horizontal ruler ticks on left & right margins and centered inward triangles):
   - Outer canvas surface starts in **Calm Monitor Mode** (`#F4FAED` pale botanical-sage) and **physically morphs** via `data-wwaw-mode` CSS custom properties into **Deep Forest Analytical Mode** (`#18280E`) when `negotiate` or `settled` activates.
   - **Hero Header Block (compact, fits initial desktop viewport):**
     - Concise 2-line display `<h1>` (`clamp(2.5rem, 4.8vw, 4.5rem)`): *"Community microgrids that clear peaks without diesel."*
     - Concise 1-sentence subhead (`max-width: 58ch`): *"Live Austin solar telemetry morphs into a 4-origin sealed-bid Pareto arena with protocol-isolated `sly_data` and ECDSA P-256 receipts."*
     - Single primary CTA row: **`Analyze Peak Window`** (`id="btn-analyze-peak"`, `data-agent-check="start"`, `#18280E` fill / `#F4FAED` text in monitor mode; `#B2EB76` fill / `#090F05` text in negotiate mode) + secondary anchor **`Open Full Console`** (`./console.html`).
   - **Embedded Live Adaptive Microgrid Workbench (`#microgrid-workbench`):**
     - Lives inside the hero/stage frame so visitors experience the 15-second money shot immediately on `/` without scrolling past marketing filler or hitting a login wall.
     - **State `monitor`:** 12-column asymmetric split (`7fr / 5fr` desktop, single-column `< 900px`):
       - Left (7 cols): City selector (`Austin, TX`, `Phoenix, AZ`, `San Diego, CA`, `Berlin, DE`), live Open-Meteo source badge (`live-open-meteo` / `offline-fixture`), 3 compact KPI readouts (`Temperature °C`, `Irradiance W/m²`, `Peak Deficit kW`), and interactive 24-hour feeder shortfall SVG/bar selector (clicking `17:00 Peak` triggers immediate morph).
       - Right (5 cols): Corner-bracketed Utility Policy Card containing browser-local `sly_data` ceiling slider (`max_clearing_cents_kwh`, default `24¢/kWh`, tagged `[SLY_DATA · LOCAL ONLY]`), **`Zero Diesel`** toggle switch, objective weights (`Cost` / `Carbon` / `Fairness`), and primary trigger (`Analyze Peak Window`).
     - **State `negotiate` (morphed forest slab `#18280E` with chamfered top corners):**
       - Same container expands smoothly to reveal:
         1. **3-Column Peer Offer Strip** (`Suncrest Solar Co-op`, `Metro EV Fleet Depot`, `ClearGrid Arbiter`) with corner-notched `#090F05` cards showing origin URL, available `kW`, ask `¢/kWh`, SHA-256 commitment prefix, and bridge/MCP badge.
         2. **2-Column Analytical Split (`7fr / 5fr`):**
            - Left: Interactive **CRUSE v1 SVG Pareto Frontier Chart** comparing non-dominated Solar + V2G + Diesel splits (`¢/kWh` vs. `kg CO₂` avoided) with selectable frontier points and **`Settle Peak Dispatch`** trigger (`effect: "irreversible"`).
            - Right: Dark `#090F05` **`sly_data` Privacy Audit Drawer** displaying live per-origin boundary audits (`0 PRIVATE FIELDS LEAKED`), blocked private field badges (`max_clearing_cents_kwh`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`), allowed fields list, and the verbatim Honest Disclosure statement.
     - **State `settled` (morphed forest slab + `#333109` olive-brass receipt card):**
       - Displays confirmed dispatch summary (`clearedKw`, `solarKw`, `v2gKw`, `dieselKw`, `clearingCentsKwh`, `totalCostUsd`, `co2AvoidedKg`), cryptographic receipt fields (`receiptId`, `payloadHashSha256`, `keyFingerprint`, truncated `signatureBase64Url`), **`Verify Signature`** button with live Web Crypto verification status badge, and **`Reset to Monitor`** button.
4. **Protocol & Origin Strip** (`#FFFFFF` clean band, single horizontal row of 4 crisp monospace protocol marks — `WWAW MVP 0.3`, `Open-Meteo Live`, `ClearGrid MCP`, `Apache-2.0 OSS` — zero category clutter).
5. **Inverted Forest-Slab Narrative Statement** (chamfered `#18280E` slab, max-width `1360px`, centered 2-line display statement: *"Municipal grids fire diesel peakers every afternoon, [lime]because distributed solar and EV fleets cannot negotiate privately.[/lime]"*).
6. **4-Origin Architecture & Capability Showcase** (`#FFFFFF` band, varied layout rhythm — NOT repetitive zigzags):
   - Row A (`2-col` corner-bracket feature split): Left architectural explainer (`[4-ORIGIN MESH]`) + Right 4-card federated origin directory (`dispatch`, `solar-coop`, `ev-fleet`, `arbiter` with live links resolved from `./origins.json`).
   - Row B (Inverted `#18280E` chamfered slab): **Non-Chatbot Spec §7 Adaptive UI + Sealed Pareto Clearing** with 3 crisp metric proof tiles (`0` private fields leaked, `0.625 kg/kWh` diesel CO₂ benchmark, `ECDSA P-256` receipt signature) in Spade's corner-notched card style.
7. **Embedded WWAW 0.3 Agent Runtime Dock (`#agent-app`, Light DOM)** (`#F4FAED` framed architectural band):
   - Always mounted directly in light DOM on `/` so Cognizant's `conformance/check_site.mjs` finds `#agent-app`, `[data-ns-slot="header|chat|agents|settings"]`, `#ns-key` (`data-agent-check="key"`), `#ns-apply` (`data-agent-check="key-save"`), `#ns-input` (`data-agent-check="input"`), and `#ns-send` (`data-agent-check="send"`) immediately with zero hidden shadow DOM.
   - Styled cleanly in Spade's side-by-side white architectural card + `#090F05` developer/agent console frame (matching `spade-cards-crop.png`), with explicit BYOK guidance (`Connect with Otari` / OpenRouter / OpenAI / Anthropic / Gemini).
8. **Deep Forest Footer** (`#18280E` chamfered top edge, `#B2EB76` highlight CTA `"Launch Full Workbench"` → `./console.html`, 3 concise link columns for Origins, Protocol Specs, and `packages/wwaw-adaptive-arbiter`, plus verbatim honest privacy scope note).

### 2. Dedicated Full-Viewport Workbench (`/console.html` — `sites/dispatch/console.html`)

- **Top Compact Utility Header (`56px` height):** `WATTMESH` wordmark + live mode indicator pill (`[MODE: MONITOR]` / `[MODE: NEGOTIATE]` / `[MODE: SETTLED]`) + city quick-switcher + `← Overview` link (`./index.html`).
- **Full-Viewport Ruler-Framed Workbench (`min-height: calc(100dvh - 56px)`):**
  - Desktop `12-column` split (`8fr` primary adaptive workbench `#microgrid-workbench` + `4fr` docked WWAW 0.3 runtime `#agent-app` + collapsible `sly_data` audit log).
  - Mobile (`< 960px`): Vertical stack with workbench controls and live chart first, followed by audit log and `#agent-app`.
  - Shares 100% of `tokens.css`, `workbench.js`, modals (`onActionConfirm`, `onConsent`), and `sites/dispatch/data/index.js` controller logic with `/`.

### 3. Companion Peer Status Pages (`/` on `solar-coop`, `ev-fleet`, `arbiter`)

- Compact Spade-framed single-column status page (`max-width: 1080px`) loading the shared `tokens.css`:
  - Top ochre/forest origin ribbon (`PEER ORIGIN · WWAW MVP 0.3`) + header with origin title and `← Back to WattMesh Dispatch` link (resolved dynamically from `./origins.json`).
  - Corner-bracketed Origin Capability Card displaying network name, exposed bridge/MCP action name, sealed `sly_data` compartment list (proving what never leaves this origin), and live JSON-RPC / bridge status.
  - Light-DOM `#agent-app` mount with all 4 `data-ns-slot` containers styled identically to Dispatch so every peer passes `conformance/check_site.mjs` independently.

---

## Navigation Pattern

- **Landing (`/`):** Top `36px` telemetry ribbon above a `64px` sticky `#FFFFFF` header (`position: sticky; top: 0; z-index: 40; border-bottom: 1px solid var(--wm-border)`). Single-line desktop layout: wordmark left, 4 centered `IBM Plex Mono` links (`14px`, `-0.03em` tracking), boxed right CTA (`Open Console`). On mobile (`< 768px`), center links collapse cleanly into a compact horizontal scroll strip or toggle drawer so the bar never wraps into two broken lines.
- **Console (`/console.html`):** Condensed `56px` application bar showing wordmark, live `data-wwaw-mode` status pill, active city badge, and `← Overview` return link.

---

## Typography

- **Seesaw Listed Fonts (paid/custom on `spade.com`):**
  - Display: `NaN SuperX Sans` (weights `520`–`560`, tight geometric grotesk)
  - Body: `FT Polar` (weights `400`–`500`)
  - Monospace / UI Labels / Nav: `FT Polar Mono` (weight `520`, tight `-0.04em` tracking)
- **Free Google Fonts Replacement (exact metric & character match, loaded with `display=swap` + crisp system fallbacks):**
  - `--wm-font-display`: `'DM Sans', 'Segoe UI', system-ui, -apple-system, sans-serif` (weights `500`, `600`, `700`)
  - `--wm-font-body`: `'DM Sans', 'Segoe UI', system-ui, -apple-system, sans-serif` (weights `400`, `500`)
  - `--wm-font-mono`: `'IBM Plex Mono', ui-monospace, 'Cascadia Code', Consolas, monospace` (weights `400`, `500`, `600`)
- **Size & Weight Hierarchy (observed from `spade.com` computed styles):**
  - `H1` (Landing Hero): `clamp(2.5rem, 4.8vw, 4.5rem)` (`40px` mobile → `72px` desktop), weight `600`, line-height `1.05`, letter-spacing `-0.025em`
  - `H2` (Section / Forest Slab Headlines): `clamp(1.75rem, 3vw, 2.5rem)` (`28px` → `40px`), weight `500`, line-height `1.15`, letter-spacing `-0.015em`
  - `H3` (Card / Panel Titles): `1.25rem` (`20px`), weight `500`, line-height `1.25`
  - Body Lead: `1.0625rem`–`1.125rem` (`17px`–`18px`), weight `400`, line-height `1.45`
  - Body Standard: `0.9375rem` (`15px`), weight `400`, line-height `1.5`
  - Nav / CTA Mono: `0.875rem`–`0.9375rem` (`14px`–`15px`), weight `500`, letter-spacing `-0.03em`
  - Micro Labels / `[BRACKET]` Tags / Telemetry Units: `0.75rem` (`12px`), `IBM Plex Mono`, uppercase, letter-spacing `0.06em`, `font-variant-numeric: tabular-nums`
  - Display KPI Figures: `clamp(1.75rem, 2.8vw, 2.75rem)`, weight `600`, `font-variant-numeric: tabular-nums`, line-height `1.05`

---

## Color Roles (Observed Directly from `spade.com` Screenshots & Computed Styles)

### Mode 1: Calm `monitor` State (Default Daylight Canvas)

| Role | CSS Token | Hex Value | Observed Source on `spade.com` |
|---|---|---|---|
| Page Outer Background | `--wm-bg` | `#FFFFFF` | Header, logo rail, outer ruler gutters |
| Framed Telemetry Canvas | `--wm-canvas` | `#F4FAED` | Pale botanical-sage hero stage & metric band |
| Elevated Card Surface | `--wm-surface` | `#FFFFFF` | Floating transaction/telemetry cards inside sage stage |
| Subtle Tinted Surface | `--wm-surface-subtle` | `#EEF6E4` | Secondary pills, inactive hour bars, hover tint |
| Primary Text (Ink) | `--wm-text` | `#090F05` | Deep pine-black headlines, body, nav |
| Muted Text | `--wm-text-muted` | `#4A5B38` | Olive-slate captions, secondary labels, units |
| Primary Accent (Light UI) | `--wm-accent` | `#3F7308` | Deep botanical green links, active chart bars, focus rings |
| Primary Button Fill | `--wm-cta-bg` | `#18280E` | Deep forest primary action button (`Contact sales`) |
| Primary Button Text | `--wm-cta-text` | `#F4FAED` | High-contrast pale sage text on forest button |
| Hairline Border | `--wm-border` | `#D5E0C8` | 1px card strokes & ruler hairlines |
| Strong Structural Border | `--wm-border-strong` | `#090F05` | Corner-bracket notches & active selection frames |
| Ribbon / Warning Accent | `--wm-warning` | `#C9753D` | Top announcement ribbon (`News`), peak shortfall alert |
| Warning Soft Badge Fill | `--wm-warning-soft` | `#F2DFAC` | `NEWS` badge fill (`LIVE` / peak hour badge) |
| Danger / Diesel Peaker | `--wm-danger` | `#B54122` | Diesel peaker emissions bar & irreversible modal warning |
| Success / Verified | `--wm-success` | `#3F7308` | Verified telemetry / 0-leak pass state on light canvas |

### Mode 2 & 3: Morphed `negotiate` & `settled` Arena Surfaces (Spade Inverted Forest Slab)

| Role | CSS Token | Hex Value | Observed Source on `spade.com` |
|---|---|---|---|
| Morphed Arena Canvas | `--wm-forest-bg` | `#18280E` | Inverted deep forest-green analytical slabs & footer |
| Morphed Recessed Card | `--wm-forest-surface` | `#090F05` | Developer JSON/cURL terminal card (`spade-cards-crop.png`) |
| Morphed Olive Card (`settled`) | `--wm-olive-surface` | `#333109` | Highlighted olive case-study / verified receipt card |
| Morphed Primary Text | `--wm-forest-text` | `#F4FAED` | Crisp light sage-white ink on forest slabs |
| Morphed Muted Text | `--wm-forest-muted` | `#B3C5A0` | Soft sage-grey secondary labels on forest slabs |
| Morphed Primary Accent | `--wm-lime` | `#B2EB76` | Luminous botanical lime highlight text, active CTA, Pareto optimal bar |
| Morphed Accent Text on Lime | `--wm-lime-ink` | `#090F05` | High-contrast ink on `#B2EB76` CTA (`Request a demo`) |
| Morphed Hairline Border | `--wm-forest-border` | `#2F4520` | Subtle structural dividers inside forest slabs |
| Morphed Warning / Diesel | `--wm-forest-warning` | `#EBE46A` | High-contrast warm yellow/amber highlight on dark forest |

*(All text/background pairings exceed WCAG AA 4.5:1 contrast: `#090F05` on `#F4FAED` = 18.1:1; `#F4FAED` on `#18280E` = 14.3:1; `#090F05` on `#B2EB76` = 13.7:1; `#B3C5A0` on `#18280E` = 8.4:1.)*

---

## Spacing, Density, Radii, Borders & Shadows

- **Grid & Container:** Max width `1360px` centered with `clamp(16px, 3vw, 40px)` outer gutter (hosting the vertical side-ruler tracks on desktop `>= 1024px`).
- **Spacing Scale:** `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`, `64px`, `88px`.
- **Density:** Crisp analytical medium density (`padding: 20px–24px` inside workbench cards, `12px–16px` grid gaps inside the arena, generous `64px–88px` breathing room between landing bands).
- **Border Radius (strictly locked to Spade's observed values):**
  - Buttons, badges, inputs, inner cards: `4px`–`6px` (`--wm-radius-sm: 2px`, `--wm-radius-md: 6px`). Zero oversized `24px` pill cards.
  - Chamfered Forest Slabs: `clip-path: polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%, 0 14px)` matching Spade's 45° beveled dark slabs.
- **Borders:** Flat `1px solid` structural hairlines (`#D5E0C8` on light, `#2F4520` on forest). Corner-notched cards use CSS `::before` / `::after` or conic/linear corner marks (`5px × 5px` crisp dark/lime corner brackets).
- **Shadows:** Flat architectural materiality — no blurry drop shadows. Subtle tinted elevation only on modal dialogs (`0 20px 50px rgba(9, 15, 5, 0.28)`).

---

## Motion

- **Motivated Physical Morph (`data-wwaw-mode`):** When `wwaw-morph.js` updates `data-wwaw-mode` (`monitor` → `negotiate` → `settled`), `#microgrid-workbench` smoothly transitions `background-color`, `color`, `border-color` over `320ms cubic-bezier(0.22, 1, 0.36, 1)` and reveals arena panels via crisp opacity/translate (`12px → 0`, `240ms`).
- **Tactile Controls:** Buttons apply `transition: background-color 140ms ease, transform 100ms ease`, shifting `translateY(-1px)` on hover and `scale(0.98)` on `:active`.
- **Interactive Chart Bars:** 24-hour feeder bars and Pareto frontier bars highlight smoothly (`150ms ease`) on hover/focus with keyboard focus rings (`2px solid var(--wm-accent)` / `var(--wm-lime)`).
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables transforms and shortens transitions to `0.01ms` while preserving instant visual mode clarity.

---

## Signature Details (5 Spade Moves to Reproduce Cleanly)

1. **Precision Side-Ruler Framing:** Left and right vertical margins of the main hero/workbench canvas carry subtle graduated tick marks (`repeating-linear-gradient`) and a centered inward-pointing triangle indicator (`◀` / `▶`) that shifts accent color (`#090F05` → `#B2EB76`) when the arena morphs.
2. **45° Chamfered Deep-Forest Analytical Slabs:** High-contrast `#18280E` sections use Spade's exact top-corner bevel (`clip-path`) with `#B2EB76` lime inline phrase emphasis.
3. **Corner-Notched Telemetry & Metric Cards:** Cards feature `1px` crisp borders paired with 4 tiny architectural corner marks (`5px` brackets/triangles), echoing Spade's case-study and transaction metadata cards.
4. **Monospace Bracket Tags & `▸` Micro-Prefixes:** Sparingly applied (`<= 1` eyebrow per 3 landing sections per craft discipline) `[SLY_DATA]`, `[4-ORIGIN MESH]`, and `▸` micro-prefixes on data fields, links, and status metrics.
5. **Dual Light-Card + `#090F05` Proof Console Pairing:** Paired side-by-side layout (directly echoing `spade-cards-crop.png`) used for the Pareto Frontier Visualization alongside the dark `#090F05` `sly_data` Privacy Audit & ECDSA Receipt Proof Console, and for the `#agent-app` runtime dock.

*(Originality rule: Zero Spade logos, names, coin illustrations, photographs, or copy are ever reused.)*

---

## Frontend Contract Mapping (`## 5. Frontend contract` → Spade Reference)

| Contract Surface | File(s) | Borrowed Spade Structure & Visual Treatment |
|---|---|---|
| Shared Design Tokens & Morph System | `sites/shared/tokens.css` | Exact observed hex palette (`#FFFFFF`, `#F4FAED`, `#18280E`, `#090F05`, `#B2EB76`, `#3F7308`, `#4A5B38`, `#C9753D`, `#F2DFAC`, `#333109`), `DM Sans` + `IBM Plex Mono`, ruler ticks, chamfered slab utility, corner-notched card utility, `[data-wwaw-mode="monitor\|negotiate\|settled"]` custom-property switching |
| Primary Landing + Embedded Live Arena (`/`) | `sites/dispatch/index.html`, `sites/dispatch/styles.css`, `sites/dispatch/ui/workbench.js`, `sites/dispatch/ui/modals.js` | Top `#C9753D` ribbon (`LIVE` `#F2DFAC` badge) → sticky `64px` `#FFFFFF` nav → ruler-framed `#F4FAED` hero + embedded `#microgrid-workbench` (morphs smoothly into `#18280E` forest slab on peak hour / `Zero Diesel`) → protocol strip → chamfered forest narrative slab → 4-origin architecture grid → light-DOM `#agent-app` dual-card dock → forest footer |
| Dedicated Full Workbench (`/console.html`) | `sites/dispatch/console.html`, `sites/dispatch/styles.css`, `sites/dispatch/ui/workbench.js` | Compact `56px` utility bar + full-viewport `12-col` ruler-framed adaptive arena (`8fr` `#microgrid-workbench` + `4fr` light-DOM `#agent-app` & audit drawer) sharing identical tokens, controller, and modals |
| `monitor` Mode UI | `sites/dispatch/ui/workbench.js` (`renderMonitor`) | Calm `#F4FAED` ruler-framed stage, Open-Meteo KPI strip, interactive 24-hour Austin feeder SVG chart, corner-notched local `sly_data` ceiling card, `data-agent-check="start"` (`Analyze Peak Window`) |
| `negotiate` Mode UI | `sites/dispatch/ui/workbench.js` (`renderNegotiate`) | Morphed `#18280E` forest slab, 3 corner-notched `#090F05` peer offer cards, interactive CRUSE SVG Pareto chart (`¢/kWh` vs `kg CO₂` in `#B2EB76` / `#C9753D`), dark `#090F05` `sly_data` Privacy Audit Drawer (`0 leaked` + verbatim `PRIVACY_DISCLOSURE_TEXT`), `Settle Peak Dispatch` button |
| `settled` Mode UI | `sites/dispatch/ui/workbench.js` (`renderSettled`) | Morphed `#18280E` slab featuring Spade's `#333109` olive-brass receipt proof card, `#B2EB76` verification badge, Web Crypto `Verify Signature` button, `Reset to Monitor` button |
| `onActionConfirm` (`P4`) & `onConsent` (`P5`) Modals | `sites/dispatch/ui/modals.js` | Accessible native `<dialog>` / ARIA modal styled in chamfered `#18280E` / `#FFFFFF` corner-notched frame; `Escape` or backdrop resolves `false` / `"decline"` with zero state mutation; zero forbidden trigger words |
| Light-DOM Stage-1 Hooks (`#agent-app`) | `sites/dispatch/index.html`, `sites/dispatch/console.html`, peer `index.html` | Direct light-DOM `#agent-app` with `data-ns-slot="header\|chat\|agents\|settings"` styled via `tokens.css` so Cognizant `boot()` mounts `#ns-key`, `#ns-apply`, `#ns-input`, `#ns-send` visibly with zero shadow DOM or login walls |
| Peer Status Pages (`solar-coop`, `ev-fleet`, `arbiter`) | `sites/solar-coop/index.html`, `sites/ev-fleet/index.html`, `sites/arbiter/index.html` | Shared `tokens.css` peer status shell: top origin ribbon, corner-notched capability & `sly_data` compartment card, dynamic `← Dispatch` link from `./origins.json`, and styled light-DOM `#agent-app` |
