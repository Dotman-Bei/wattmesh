# Frontend UI (`frontend-ui`) Implementation Plan

**Goal:** Build WattMesh's complete visual system, primary landing page + embedded live adaptive arena (`/`), dedicated full-viewport workbench (`/console.html`), accessible `onActionConfirm`/`onConsent` modals, Trusted-Types-safe interactive SVG charts, coherent 3-peer status pages, and Playwright visual verification gate strictly matching our chosen Seesaw reference (**Spade**, `docs/design/frontend-reference.md`).
**Architecture:** Pure browser ES modules and static HTML/CSS (zero bundler, zero React/Vite, zero `innerHTML` for 100% Trusted-Types compliance). `sites/shared/tokens.css` defines all Spade color roles, `DM Sans` + `IBM Plex Mono` typography, precision ruler framing, chamfered forest slabs, corner-notched cards, light-DOM `#agent-app` skinning, and `data-wwaw-mode` (`monitor` → `negotiate` → `settled`) morph variables copied to all 4 origins by `scripts/assemble-sites.mjs`. `sites/dispatch/ui/{modals.js,charts.js,workbench.js}` consume `sites/dispatch/data/index.js` (`createWattMeshController`) verbatim to power both `/` and `/console.html`.
**Tech Stack:** Native browser ES Modules, CSS Custom Properties, Inline SVG (`createElementNS`), Node.js `v22.23.4` (`node:test`), `typescript ^5.7.3` (`checkJs` + `strict`), Playwright CLI (`npx playwright screenshot`).
**Source spec:** docs/build/specs/2026-12-25-wattmesh-design.md

---

### Task 1: Author shared Spade design tokens (`sites/shared/tokens.css`) and WWAW theme (`sites/shared/theme.json`)

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

**Files:**
- Create: `sites/shared/tokens.css`
- Create: `sites/shared/theme.json`
- Test: `tests/frontend-tokens.test.mjs`

**Depends on:** agentic-sites:7
**Effort:** medium
**Provides:** `sites/shared/tokens.css`, `sites/shared/theme.json`
**Requires:** `assembleSites(options) -> Promise<AssemblySummary>`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import os from "node:os";
      import path from "node:path";
      import { assembleSites } from "../scripts/assemble-sites.mjs";

      test("sites/shared/tokens.css defines exact observed Spade hex tokens and typography stacks", () => {
        const css = fs.readFileSync("sites/shared/tokens.css", "utf8");
        for (const hex of ["#FFFFFF", "#F4FAED", "#18280E", "#090F05", "#B2EB76", "#3F7308", "#4A5B38", "#C9753D", "#F2DFAC", "#333109"]) {
          assert.ok(css.includes(hex), `Missing observed Spade hex ${hex} in tokens.css`);
        }
        assert.match(css, /DM Sans/);
        assert.match(css, /IBM Plex Mono/);
        assert.match(css, /prefers-reduced-motion/);
      });

      test("sites/shared/tokens.css defines monitor, negotiate, and settled data-wwaw-mode morph custom properties", () => {
        const css = fs.readFileSync("sites/shared/tokens.css", "utf8");
        assert.match(css, /\[data-wwaw-mode="monitor"\]/);
        assert.match(css, /\[data-wwaw-mode="negotiate"\]/);
        assert.match(css, /\[data-wwaw-mode="settled"\]/);
        assert.match(css, /\.wm-forest-slab/);
        assert.match(css, /\.wm-notch-card/);
        assert.match(css, /\.wm-ruler-stage/);
      });

      test("sites/shared/theme.json declares Spade deep forest primary and assembleSites injects tokens + theme across all 4 origins", async () => {
        const theme = JSON.parse(fs.readFileSync("sites/shared/theme.json", "utf8"));
        assert.equal(theme.primary, "#18280E");

        const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-tokens-"));
        const summary = await assembleSites({ mode: "local", outDir });
        assert.equal(summary.usedFallbackTokens, false);
        for (const site of ["dispatch", "solar-coop", "ev-fleet", "arbiter"]) {
          const copied = fs.readFileSync(path.join(outDir, site, "tokens.css"), "utf8");
          assert.ok(copied.includes("#F4FAED"), `Missing Spade tokens in dist/${site}/tokens.css`);
          const manifest = JSON.parse(fs.readFileSync(path.join(outDir, site, "agent-manifest.json"), "utf8"));
          assert.equal(manifest.theme?.primary, "#18280E");
        }
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/frontend-tokens.test.mjs`
      Expected: # fail 3
- [ ] **Step 3: Minimal implementation**
      Create `sites/shared/theme.json`:
      ```json
      {
        "primary": "#18280E"
      }
      ```
      Create `sites/shared/tokens.css`:
      ```css
      @import url("https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=IBM+Plex+Mono:wght@400;500;600&display=swap");

      :root {
        /* Observed Spade Palette — Monitor (Calm Daylight) */
        --wm-bg: #FFFFFF;
        --wm-canvas: #F4FAED;
        --wm-surface: #FFFFFF;
        --wm-surface-subtle: #EEF6E4;
        --wm-text: #090F05;
        --wm-text-muted: #4A5B38;
        --wm-accent: #3F7308;
        --wm-cta-bg: #18280E;
        --wm-cta-text: #F4FAED;
        --wm-border: #D5E0C8;
        --wm-border-strong: #090F05;
        --wm-warning: #C9753D;
        --wm-warning-soft: #F2DFAC;
        --wm-danger: #B54122;
        --wm-success: #3F7308;

        /* Observed Spade Palette — Inverted Forest Analytical Slab (Negotiate / Settled) */
        --wm-forest-bg: #18280E;
        --wm-forest-surface: #090F05;
        --wm-olive-surface: #333109;
        --wm-forest-text: #F4FAED;
        --wm-forest-muted: #B3C5A0;
        --wm-lime: #B2EB76;
        --wm-lime-ink: #090F05;
        --wm-forest-border: #2F4520;
        --wm-forest-warning: #EBE46A;

        /* Active Mode Semantic Aliases (Default: monitor) */
        --wm-stage-bg: var(--wm-canvas);
        --wm-stage-card: var(--wm-surface);
        --wm-stage-card-alt: var(--wm-surface-subtle);
        --wm-stage-ink: var(--wm-text);
        --wm-stage-muted: var(--wm-text-muted);
        --wm-stage-accent: var(--wm-accent);
        --wm-stage-border: var(--wm-border);
        --wm-stage-notch: var(--wm-border-strong);
        --wm-stage-btn-bg: var(--wm-cta-bg);
        --wm-stage-btn-ink: var(--wm-cta-text);

        /* Typography */
        --wm-font-display: "DM Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
        --wm-font-body: "DM Sans", "Segoe UI", system-ui, -apple-system, sans-serif;
        --wm-font-mono: "IBM Plex Mono", ui-monospace, "Cascadia Code", Consolas, monospace;

        /* Radii & Spacing */
        --wm-radius-sm: 2px;
        --wm-radius-md: 6px;
        --wm-container: 1360px;
        --wm-gutter: clamp(16px, 3vw, 40px);
        --wm-ease: cubic-bezier(0.22, 1, 0.36, 1);
      }

      /* Spec §7 Physical Morph Modes */
      [data-wwaw-mode="monitor"] {
        --wm-stage-bg: var(--wm-canvas);
        --wm-stage-card: var(--wm-surface);
        --wm-stage-card-alt: var(--wm-surface-subtle);
        --wm-stage-ink: var(--wm-text);
        --wm-stage-muted: var(--wm-text-muted);
        --wm-stage-accent: var(--wm-accent);
        --wm-stage-border: var(--wm-border);
        --wm-stage-notch: var(--wm-border-strong);
        --wm-stage-btn-bg: var(--wm-cta-bg);
        --wm-stage-btn-ink: var(--wm-cta-text);
      }

      [data-wwaw-mode="negotiate"] {
        --wm-stage-bg: var(--wm-forest-bg);
        --wm-stage-card: var(--wm-forest-surface);
        --wm-stage-card-alt: #1E3212;
        --wm-stage-ink: var(--wm-forest-text);
        --wm-stage-muted: var(--wm-forest-muted);
        --wm-stage-accent: var(--wm-lime);
        --wm-stage-border: var(--wm-forest-border);
        --wm-stage-notch: var(--wm-lime);
        --wm-stage-btn-bg: var(--wm-lime);
        --wm-stage-btn-ink: var(--wm-lime-ink);
      }

      [data-wwaw-mode="settled"] {
        --wm-stage-bg: var(--wm-forest-bg);
        --wm-stage-card: var(--wm-olive-surface);
        --wm-stage-card-alt: var(--wm-forest-surface);
        --wm-stage-ink: var(--wm-forest-text);
        --wm-stage-muted: var(--wm-forest-muted);
        --wm-stage-accent: var(--wm-lime);
        --wm-stage-border: var(--wm-forest-border);
        --wm-stage-notch: var(--wm-lime);
        --wm-stage-btn-bg: var(--wm-lime);
        --wm-stage-btn-ink: var(--wm-lime-ink);
      }

      *, *::before, *::after {
        box-sizing: border-box;
      }

      html {
        font-family: var(--wm-font-body);
        color: var(--wm-text);
        background: var(--wm-bg);
        -webkit-font-smoothing: antialiased;
        text-rendering: optimizeLegibility;
      }

      body {
        margin: 0;
        min-height: 100dvh;
        background: var(--wm-bg);
        color: var(--wm-text);
        font-size: 15px;
        line-height: 1.5;
      }

      a {
        color: inherit;
        text-decoration: none;
      }

      :focus-visible {
        outline: 2px solid var(--wm-stage-accent);
        outline-offset: 2px;
      }

      /* Spade Signature: Top Ochre Announcement Ribbon */
      .wm-ribbon {
        background: var(--wm-warning);
        color: var(--wm-text);
        min-height: 36px;
        padding: 6px 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        font-family: var(--wm-font-mono);
        font-size: 12px;
        font-weight: 500;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      .wm-ribbon-badge {
        background: var(--wm-warning-soft);
        color: var(--wm-text);
        padding: 2px 7px;
        border-radius: var(--wm-radius-sm);
        font-weight: 600;
        font-size: 11px;
      }

      /* Spade Signature: Ruler-Framed Inset Canvas */
      .wm-ruler-stage {
        position: relative;
        max-width: var(--wm-container);
        margin: 0 auto;
        padding: 0 var(--wm-gutter);
      }

      .wm-ruler-stage::before,
      .wm-ruler-stage::after {
        content: "";
        position: absolute;
        top: 12px;
        bottom: 12px;
        width: 14px;
        pointer-events: none;
        background-image: repeating-linear-gradient(
          to bottom,
          var(--wm-border-strong) 0,
          var(--wm-border-strong) 1px,
          transparent 1px,
          transparent 16px
        );
        opacity: 0.45;
      }

      .wm-ruler-stage::before {
        left: 6px;
      }

      .wm-ruler-stage::after {
        right: 6px;
      }

      /* Spade Signature: 45-deg Chamfered Forest Analytical Slab */
      .wm-forest-slab {
        background: var(--wm-forest-bg);
        color: var(--wm-forest-text);
        clip-path: polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%, 0 14px);
      }

      .wm-lime-em {
        color: var(--wm-lime);
      }

      /* Spade Signature: Corner-Notched Telemetry Card */
      .wm-notch-card {
        position: relative;
        background: var(--wm-stage-card);
        color: var(--wm-stage-ink);
        border: 1px solid var(--wm-stage-border);
        border-radius: var(--wm-radius-sm);
        transition: background-color 320ms var(--wm-ease), color 240ms ease, border-color 240ms ease;
      }

      .wm-notch-card::before,
      .wm-notch-card::after {
        content: "";
        position: absolute;
        width: 7px;
        height: 7px;
        pointer-events: none;
      }

      .wm-notch-card::before {
        top: -1px;
        left: -1px;
        border-top: 2px solid var(--wm-stage-notch);
        border-left: 2px solid var(--wm-stage-notch);
      }

      .wm-notch-card::after {
        bottom: -1px;
        right: -1px;
        border-bottom: 2px solid var(--wm-stage-notch);
        border-right: 2px solid var(--wm-stage-notch);
      }

      /* Mono Bracket Tags & Micro-Prefixes */
      .wm-bracket {
        font-family: var(--wm-font-mono);
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--wm-stage-muted);
      }

      .wm-tabular {
        font-family: var(--wm-font-mono);
        font-variant-numeric: tabular-nums;
      }

      /* Shared Buttons */
      .wm-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 11px 18px;
        border-radius: var(--wm-radius-md);
        border: 1px solid transparent;
        font-family: var(--wm-font-mono);
        font-size: 14px;
        font-weight: 500;
        letter-spacing: -0.02em;
        white-space: nowrap;
        cursor: pointer;
        transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease, transform 100ms ease;
      }

      .wm-btn:hover {
        transform: translateY(-1px);
      }

      .wm-btn:active {
        transform: scale(0.98);
      }

      .wm-btn-primary {
        background: var(--wm-stage-btn-bg);
        color: var(--wm-stage-btn-ink);
      }

      .wm-btn-secondary {
        background: var(--wm-surface-subtle);
        color: var(--wm-text);
        border-color: var(--wm-border);
      }

      [data-wwaw-mode="negotiate"] .wm-btn-secondary,
      [data-wwaw-mode="settled"] .wm-btn-secondary {
        background: transparent;
        color: var(--wm-forest-text);
        border-color: var(--wm-forest-border);
      }

      /* Light-DOM WWAW #agent-app Cohesive Styling Across All 4 Origins */
      #agent-app {
        background: var(--wm-surface);
        color: var(--wm-text);
        border: 1px solid var(--wm-border);
        border-radius: var(--wm-radius-md);
        padding: 16px;
        font-family: var(--wm-font-body);
      }

      #agent-app [data-ns-slot] {
        margin-bottom: 10px;
      }

      #agent-app [data-ns-slot]:last-child {
        margin-bottom: 0;
      }

      #agent-app input,
      #agent-app textarea,
      #agent-app select {
        font-family: var(--wm-font-mono);
        font-size: 13px;
        border: 1px solid var(--wm-border);
        border-radius: var(--wm-radius-sm);
        background: var(--wm-bg);
        color: var(--wm-text);
        padding: 8px 10px;
      }

      #agent-app button {
        font-family: var(--wm-font-mono);
        font-size: 13px;
        border-radius: var(--wm-radius-sm);
        cursor: pointer;
      }

      /* Companion Peer Origin Shell */
      .wm-peer-shell {
        max-width: 1080px;
        margin: 0 auto;
        padding: 28px var(--wm-gutter) 56px;
      }

      .wm-peer-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 20px;
        border-bottom: 1px solid var(--wm-border);
        margin-bottom: 24px;
      }

      .wm-peer-title {
        font-family: var(--wm-font-display);
        font-size: clamp(1.75rem, 3vw, 2.5rem);
        font-weight: 600;
        letter-spacing: -0.02em;
        margin: 4px 0 0;
      }

      .wm-peer-grid {
        display: grid;
        grid-template-columns: 1fr 1.15fr;
        gap: 20px;
        align-items: start;
      }

      .wm-peer-card {
        padding: 20px;
        background: var(--wm-canvas);
      }

      .wm-peer-kv {
        display: grid;
        gap: 10px;
        margin: 14px 0 0;
        padding: 0;
        list-style: none;
        font-family: var(--wm-font-mono);
        font-size: 12.5px;
      }

      .wm-peer-kv li {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding-top: 8px;
        border-top: 1px solid var(--wm-border);
      }

      @media (max-width: 860px) {
        .wm-ruler-stage::before,
        .wm-ruler-stage::after {
          display: none;
        }
        .wm-peer-grid {
          grid-template-columns: 1fr;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          transition-duration: 0.01ms !important;
          scroll-behavior: auto !important;
        }
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `node --test --test-reporter=tap tests/frontend-tokens.test.mjs`
      Expected: # pass 3
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(frontend-ui): add shared Spade design tokens and WWAW theme config`

---

### Task 2: Implement accessible browser modals (`sites/dispatch/ui/modals.js`) and Trusted-Types-safe SVG charts (`sites/dispatch/ui/charts.js`)

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

**Files:**
- Create: `sites/dispatch/ui/modals.js`
- Create: `sites/dispatch/ui/charts.js`
- Test: `tests/frontend-ui-primitives.test.mjs`

**Depends on:** Task 1, frontend-data:3
**Effort:** high
**Provides:** `createConfirmationModal(doc) -> ActionConfirmHandler`, `createConsentModal(doc) -> ConsentModalHandler`, `renderHourlyFeederSvg(doc, hourly, selectedHour, onSelectHour) -> SVGElement`, `renderParetoFrontierSvg(doc, frontier, selectedId, onSelectPoint) -> SVGElement`
**Requires:** `sites/shared/tokens.css`, `createWattMeshController(options) -> WattMeshController`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import { createConfirmationModal, createConsentModal } from "../sites/dispatch/ui/modals.js";
      import { renderHourlyFeederSvg, renderParetoFrontierSvg } from "../sites/dispatch/ui/charts.js";

      /**
       * Minimal DOM harness for Node-side Trusted-Types-safe UI tests.
       */
      function createFakeDom() {
        const listeners = new Map();
        const makeEl = (tag) => {
          const el = {
            tagName: tag.toUpperCase(),
            attributes: new Map(),
            children: [],
            textContent: "",
            className: "",
            id: "",
            type: "",
            style: {},
            _listeners: new Map(),
            setAttribute(k, v) { this.attributes.set(k, String(v)); },
            getAttribute(k) { return this.attributes.get(k) ?? null; },
            appendChild(child) {
              child.parentNode = this;
              this.children.push(child);
              return child;
            },
            replaceChildren(...nodes) {
              this.children = [];
              for (const n of nodes) this.appendChild(n);
            },
            remove() {
              if (!this.parentNode) return;
              this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
            },
            addEventListener(ev, fn) {
              if (!this._listeners.has(ev)) this._listeners.set(ev, []);
              this._listeners.get(ev).push(fn);
            },
            removeEventListener(ev, fn) {
              const arr = this._listeners.get(ev) || [];
              this._listeners.set(ev, arr.filter((f) => f !== fn));
            },
            dispatchEvent(ev) {
              for (const fn of [...(this._listeners.get(ev.type) || [])]) fn(ev);
            },
            focus() {},
            queryAll(pred, out = []) {
              if (pred(this)) out.push(this);
              for (const c of this.children) c.queryAll(pred, out);
              return out;
            },
          };
          return el;
        };
        const body = makeEl("body");
        return {
          body,
          createElement: (tag) => makeEl(tag),
          createElementNS: (_ns, tag) => makeEl(tag),
          addEventListener(ev, fn) {
            if (!listeners.has(ev)) listeners.set(ev, []);
            listeners.get(ev).push(fn);
          },
          removeEventListener(ev, fn) {
            const arr = listeners.get(ev) || [];
            listeners.set(ev, arr.filter((f) => f !== fn));
          },
          dispatchEvent(ev) {
            for (const fn of [...(listeners.get(ev.type) || [])]) fn(ev);
          },
        };
      }

      test("modals.js and charts.js never use innerHTML (Trusted-Types safe)", () => {
        const mSrc = fs.readFileSync("sites/dispatch/ui/modals.js", "utf8");
        const cSrc = fs.readFileSync("sites/dispatch/ui/charts.js", "utf8");
        assert.equal(/innerHTML/.test(mSrc), false);
        assert.equal(/innerHTML/.test(cSrc), false);
      });

      test("createConfirmationModal resolves false on Escape and true on Confirm Dispatch Settlement", async () => {
        const doc = createFakeDom();
        const confirmFn = createConfirmationModal(/** @type {unknown} */ (doc));

        const pEsc = confirmFn({ solarKw: 90, v2gKw: 52, dieselKw: 0, clearedKw: 142, clearingCentsKwh: 18.6, co2AvoidedKg: 84.1 });
        doc.dispatchEvent({ type: "keydown", key: "Escape" });
        assert.equal(await pEsc, false);
        assert.equal(doc.body.children.length, 0);

        const pOk = confirmFn({ solarKw: 90, v2gKw: 52, dieselKw: 0, clearedKw: 142, clearingCentsKwh: 18.6, co2AvoidedKg: 84.1 });
        const confirmBtn = doc.body.queryAll((n) => n.getAttribute("data-wm-confirm") === "accept")[0];
        assert.ok(confirmBtn);
        confirmBtn.dispatchEvent({ type: "click" });
        assert.equal(await pOk, true);
      });

      test("createConsentModal truncates preview to 140 chars and resolves allow / always / decline", async () => {
        const doc = createFakeDom();
        const consentFn = createConsentModal(/** @type {unknown} */ (doc));

        const longPreview = "A".repeat(220);
        const pAllow = consentFn({ origin: "https://wattmesh-solar.pages.dev", network: "suncrest_solar_coop", preview: longPreview });
        const previewEl = doc.body.queryAll((n) => n.getAttribute("data-wm-consent-preview") === "true")[0];
        assert.ok(previewEl);
        assert.ok(previewEl.textContent.length <= 140);

        const allowBtn = doc.body.queryAll((n) => n.getAttribute("data-wm-consent") === "allow")[0];
        allowBtn.dispatchEvent({ type: "click" });
        assert.equal(await pAllow, "allow");

        const pDecline = consentFn({ origin: "https://wattmesh-evfleet.pages.dev", preview: "Quote V2G" });
        doc.dispatchEvent({ type: "keydown", key: "Escape" });
        assert.equal(await pDecline, "decline");
      });

      test("renderHourlyFeederSvg builds 24 interactive hourly bars and triggers onSelectHour", () => {
        const doc = createFakeDom();
        const hourly = Array.from({ length: 24 }, (_, hour) => ({
          hour,
          label: `${String(hour).padStart(2, "0")}:00`,
          temperatureC: 24 + (hour === 17 ? 14 : 4),
          shortwaveWm2: hour >= 7 && hour <= 19 ? 400 : 0,
          projectedLoadKw: 120 + (hour === 17 ? 160 : 20),
          solarBaselineKw: 50,
          netDeficitKw: hour === 17 ? 142 : 20,
          peakSeverity: hour === 17 ? "peak" : "calm",
        }));
        let picked = -1;
        const svg = renderHourlyFeederSvg(/** @type {unknown} */ (doc), hourly, 17, (h) => { picked = h; });
        assert.equal(svg.tagName, "SVG");
        const bars = svg.queryAll((n) => n.getAttribute("data-wm-hour") !== null);
        assert.equal(bars.length, 24);
        bars[17].dispatchEvent({ type: "click" });
        assert.equal(picked, 17);
      });

      test("renderParetoFrontierSvg builds SVG frontier bars and triggers onSelectPoint", () => {
        const doc = createFakeDom();
        const frontier = [
          { id: "opt-1", label: "60/40 Solar+V2G", solarKw: 85, v2gKw: 57, dieselKw: 0, clearingCentsKwh: 18.4, totalCostUsd: 26.1, co2AvoidedKg: 84.0, fairnessScore: 0.92, paretoOptimal: true },
          { id: "opt-2", label: "80/20 Solar+V2G", solarKw: 114, v2gKw: 28, dieselKw: 0, clearingCentsKwh: 17.5, totalCostUsd: 24.9, co2AvoidedKg: 85.4, fairnessScore: 0.78, paretoOptimal: true },
        ];
        let selected = "";
        const svg = renderParetoFrontierSvg(/** @type {unknown} */ (doc), frontier, "opt-1", (id) => { selected = id; });
        assert.equal(svg.tagName, "SVG");
        const groups = svg.queryAll((n) => n.getAttribute("data-wm-frontier-id") !== null);
        assert.equal(groups.length, 2);
        groups[1].dispatchEvent({ type: "click" });
        assert.equal(selected, "opt-2");
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/frontend-ui-primitives.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `sites/dispatch/ui/modals.js`:
      ```js
      // @ts-check

      /**
       * @typedef {{
       *   solarKw?: number,
       *   v2gKw?: number,
       *   dieselKw?: number,
       *   clearedKw?: number,
       *   clearingCentsKwh?: number,
       *   totalCostUsd?: number,
       *   co2AvoidedKg?: number,
       * }} SettlementSummaryInput
       * @typedef {{
       *   origin?: string,
       *   network?: string,
       *   preview?: string,
       * }} ConsentRequestInput
       * @typedef {(proposalOrItems: SettlementSummaryInput | unknown[]) => Promise<boolean>} ActionConfirmHandler
       * @typedef {(req: ConsentRequestInput) => Promise<"allow" | "always" | "decline">} ConsentModalHandler
       */

      /**
       * Helper to create a text-bearing element safely (zero innerHTML).
       * @param {Document} doc
       * @param {string} tag
       * @param {string} [className]
       * @param {string} [text]
       */
      function el(doc, tag, className, text) {
        const node = doc.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
      }

      /**
       * Normalize either a keyless ClearingCandidate or WWAW runtime items[] array into display rows.
       * @param {SettlementSummaryInput | unknown[]} input
       * @returns {Array<[string, string]>}
       */
      function summarizeProposal(input) {
        if (Array.isArray(input)) {
          const first = /** @type {Record<string, unknown>} */ (input[0] && typeof input[0] === "object" ? input[0] : {});
          const args = /** @type {Record<string, unknown>} */ (first.args && typeof first.args === "object" ? first.args : first);
          return [
            ["Action", String(first.name ?? "commit_dispatch_settlement")],
            ["Effect", "irreversible (browser confirmed)"],
            ["Peak Hour", `${String(args.peakHour ?? 17).padStart(2, "0")}:00`],
            ["Target Deficit", `${args.deficitKw ?? 142} kW`],
            ["Zero Diesel", String(args.zeroDiesel ?? true)],
          ];
        }
        const s = input && typeof input === "object" ? input : {};
        return [
          ["Cleared Total", `${s.clearedKw ?? 0} kW`],
          ["Solar + V2G Split", `${s.solarKw ?? 0} kW Solar · ${s.v2gKw ?? 0} kW V2G`],
          ["Diesel Peaker", `${s.dieselKw ?? 0} kW`],
          ["Clearing Price", `${s.clearingCentsKwh ?? 0} c/kWh`],
          ["CO2 Avoided", `${s.co2AvoidedKg ?? 0} kg`],
        ];
      }

      /**
       * Create the P4 irreversible-action browser confirmation modal handler.
       * Pressing Escape, clicking backdrop, or clicking Decline resolves false with zero state mutation.
       * @param {Document} [doc]
       * @returns {ActionConfirmHandler}
       */
      export function createConfirmationModal(doc = globalThis.document) {
        return function openConfirmModal(proposalOrItems) {
          return new Promise((resolve) => {
            let settled = false;
            const backdrop = el(doc, "div", "wm-modal-backdrop");
            backdrop.setAttribute("role", "dialog");
            backdrop.setAttribute("aria-modal", "true");
            backdrop.setAttribute("aria-label", "Confirm Irreversible Dispatch Settlement");

            const card = el(doc, "div", "wm-modal-card wm-notch-card");
            card.appendChild(el(doc, "div", "wm-bracket", "[IRREVERSIBLE ACTION · P4 CONFIRMATION]"));
            card.appendChild(el(doc, "h3", "wm-modal-title", "Confirm Peak Dispatch Settlement"));
            card.appendChild(
              el(
                doc,
                "p",
                "wm-modal-copy",
                "Committing this schedule locks the cleared Solar + V2G split and signs a verifiable ECDSA P-256 receipt. Declining executes nothing.",
              ),
            );

            const list = el(doc, "ul", "wm-modal-kv");
            for (const [k, v] of summarizeProposal(proposalOrItems)) {
              const li = el(doc, "li");
              li.appendChild(el(doc, "span", "wm-modal-k", k));
              li.appendChild(el(doc, "strong", "wm-tabular", v));
              list.appendChild(li);
            }
            card.appendChild(list);

            const actions = el(doc, "div", "wm-modal-actions");
            const declineBtn = el(doc, "button", "wm-btn wm-btn-secondary", "Decline");
            declineBtn.setAttribute("type", "button");
            declineBtn.setAttribute("data-wm-confirm", "decline");

            const confirmBtn = el(doc, "button", "wm-btn wm-btn-primary", "Confirm Dispatch Settlement");
            confirmBtn.setAttribute("type", "button");
            confirmBtn.setAttribute("data-wm-confirm", "accept");

            actions.appendChild(declineBtn);
            actions.appendChild(confirmBtn);
            card.appendChild(actions);
            backdrop.appendChild(card);

            /** @param {boolean} answer */
            const finish = (answer) => {
              if (settled) return;
              settled = true;
              doc.removeEventListener("keydown", onKeyDown);
              backdrop.remove();
              resolve(answer);
            };

            /** @param {Event} ev */
            const onKeyDown = (ev) => {
              const ke = /** @type {KeyboardEvent} */ (ev);
              if (ke.key === "Escape") finish(false);
            };

            declineBtn.addEventListener("click", () => finish(false));
            confirmBtn.addEventListener("click", () => finish(true));
            backdrop.addEventListener("click", (ev) => {
              if (ev.target === backdrop) finish(false);
            });
            doc.addEventListener("keydown", onKeyDown);

            doc.body.appendChild(backdrop);
            if (typeof confirmBtn.focus === "function") confirmBtn.focus();
          });
        };
      }

      /**
       * Create the P5 cross-origin peer consent modal handler (Allow Once / Always Allow / Decline).
       * Truncates request preview to 140 chars matching WWAW MVP 0.3 consent card rules.
       * @param {Document} [doc]
       * @returns {ConsentModalHandler}
       */
      export function createConsentModal(doc = globalThis.document) {
        return function openConsentModal(req) {
          return new Promise((resolve) => {
            let settled = false;
            const origin = String(req?.origin ?? "unknown-peer");
            const network = String(req?.network ?? "peer_network");
            const rawPreview = String(req?.preview ?? "Request public sealed supply quote.");
            const preview = rawPreview.length > 140 ? `${rawPreview.slice(0, 137)}...` : rawPreview;

            const backdrop = el(doc, "div", "wm-modal-backdrop");
            backdrop.setAttribute("role", "dialog");
            backdrop.setAttribute("aria-modal", "true");
            backdrop.setAttribute("aria-label", "Peer Origin Consent");

            const card = el(doc, "div", "wm-modal-card wm-notch-card");
            card.appendChild(el(doc, "div", "wm-bracket", "[PEER ORIGIN CONSENT · P5]"));
            card.appendChild(el(doc, "h3", "wm-modal-title", "Allow cross-origin agent call?"));

            const list = el(doc, "ul", "wm-modal-kv");
            const liOrigin = el(doc, "li");
            liOrigin.appendChild(el(doc, "span", "wm-modal-k", "Peer Origin"));
            liOrigin.appendChild(el(doc, "strong", "wm-tabular", origin));
            list.appendChild(liOrigin);

            const liNet = el(doc, "li");
            liNet.appendChild(el(doc, "span", "wm-modal-k", "Network"));
            liNet.appendChild(el(doc, "strong", "wm-tabular", network));
            list.appendChild(liNet);
            card.appendChild(list);

            const previewBox = el(doc, "p", "wm-modal-preview", preview);
            previewBox.setAttribute("data-wm-consent-preview", "true");
            card.appendChild(previewBox);

            const actions = el(doc, "div", "wm-modal-actions");
            const declineBtn = el(doc, "button", "wm-btn wm-btn-secondary", "Decline");
            declineBtn.setAttribute("type", "button");
            declineBtn.setAttribute("data-wm-consent", "decline");

            const allowBtn = el(doc, "button", "wm-btn wm-btn-secondary", "Allow Once");
            allowBtn.setAttribute("type", "button");
            allowBtn.setAttribute("data-wm-consent", "allow");

            const alwaysBtn = el(doc, "button", "wm-btn wm-btn-primary", "Always Allow");
            alwaysBtn.setAttribute("type", "button");
            alwaysBtn.setAttribute("data-wm-consent", "always");

            actions.appendChild(declineBtn);
            actions.appendChild(allowBtn);
            actions.appendChild(alwaysBtn);
            card.appendChild(actions);
            backdrop.appendChild(card);

            /** @param {"allow" | "always" | "decline"} choice */
            const finish = (choice) => {
              if (settled) return;
              settled = true;
              doc.removeEventListener("keydown", onKeyDown);
              backdrop.remove();
              resolve(choice);
            };

            /** @param {Event} ev */
            const onKeyDown = (ev) => {
              const ke = /** @type {KeyboardEvent} */ (ev);
              if (ke.key === "Escape") finish("decline");
            };

            declineBtn.addEventListener("click", () => finish("decline"));
            allowBtn.addEventListener("click", () => finish("allow"));
            alwaysBtn.addEventListener("click", () => finish("always"));
            backdrop.addEventListener("click", (ev) => {
              if (ev.target === backdrop) finish("decline");
            });
            doc.addEventListener("keydown", onKeyDown);

            doc.body.appendChild(backdrop);
            if (typeof allowBtn.focus === "function") allowBtn.focus();
          });
        };
      }
      ```
      Create `sites/dispatch/ui/charts.js`:
      ```js
      // @ts-check

      const SVG_NS = "http://www.w3.org/2000/svg";

      /**
       * @typedef {import("../../../shared/open-meteo.js").HourlyGridPoint} HourlyGridPoint
       * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ClearingCandidate} ClearingCandidate
       */

      /**
       * Create a namespaced SVG element safely (zero innerHTML).
       * @param {Document} doc
       * @param {string} tag
       * @param {Record<string, string | number>} [attrs]
       * @param {string} [text]
       * @returns {SVGElement}
       */
      function svgEl(doc, tag, attrs = {}, text) {
        const node = doc.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) {
          node.setAttribute(k, String(v));
        }
        if (text !== undefined) node.textContent = text;
        return node;
      }

      /**
       * Render interactive 24-hour feeder shortfall SVG chart (clicking any hour selects peak focus).
       * @param {Document} doc
       * @param {HourlyGridPoint[]} hourly
       * @param {number | null} selectedHour
       * @param {(hour: number) => void} onSelectHour
       * @returns {SVGElement}
       */
      export function renderHourlyFeederSvg(doc, hourly, selectedHour, onSelectHour) {
        const width = 620;
        const height = 196;
        const padLeft = 36;
        const padBottom = 28;
        const padTop = 18;
        const plotW = width - padLeft - 12;
        const plotH = height - padBottom - padTop;
        const maxDeficit = Math.max(100, ...hourly.map((p) => p.netDeficitKw));

        const svg = svgEl(doc, "svg", {
          viewBox: `0 0 ${width} ${height}`,
          class: "wm-svg-chart",
          role: "img",
          "aria-label": "24-hour microgrid feeder shortfall chart",
        });

        // Subtle horizontal calibration rules
        for (let step = 0; step <= 2; step++) {
          const y = Math.round(padTop + (plotH * step) / 2);
          const val = Math.round(maxDeficit * (1 - step / 2));
          svg.appendChild(svgEl(doc, "line", { x1: padLeft, y1: y, x2: width - 8, y2: y, class: "wm-chart-gridline" }));
          svg.appendChild(svgEl(doc, "text", { x: padLeft - 6, y: y + 4, "text-anchor": "end", class: "wm-chart-axis" }, `${val}`));
        }

        const slotW = plotW / Math.max(1, hourly.length);
        const barW = Math.max(10, Math.floor(slotW - 5));

        for (let i = 0; i < hourly.length; i++) {
          const pt = hourly[i];
          const barH = Math.max(6, Math.round((pt.netDeficitKw / maxDeficit) * plotH));
          const x = Math.round(padLeft + i * slotW + (slotW - barW) / 2);
          const y = padTop + plotH - barH;
          const isSelected = selectedHour === pt.hour;
          const isPeak = pt.peakSeverity === "peak";
          const fillClass = isSelected
            ? "wm-bar-selected"
            : isPeak
              ? "wm-bar-peak"
              : pt.peakSeverity === "elevated"
                ? "wm-bar-elevated"
                : "wm-bar-calm";

          const g = svgEl(doc, "g", {
            class: "wm-chart-bar-group",
            tabindex: "0",
            role: "button",
            "data-wm-hour": String(pt.hour),
            "aria-label": `${pt.label} shortfall ${pt.netDeficitKw} kW, ${pt.temperatureC} C`,
          });

          g.appendChild(svgEl(doc, "rect", { x, y, width: barW, height: barH, rx: 2, class: fillClass }));
          if (i % 3 === 0 || isSelected || pt.hour === 17) {
            g.appendChild(
              svgEl(doc, "text", { x: x + barW / 2, y: height - 8, "text-anchor": "middle", class: "wm-chart-axis" }, pt.label.slice(0, 2)),
            );
          }

          g.addEventListener("click", () => onSelectHour(pt.hour));
          g.addEventListener("keydown", (ev) => {
            const ke = /** @type {KeyboardEvent} */ (ev);
            if (ke.key === "Enter" || ke.key === " ") {
              ke.preventDefault();
              onSelectHour(pt.hour);
            }
          });
          svg.appendChild(g);
        }

        return svg;
      }

      /**
       * Render interactive CRUSE v1 Pareto Frontier SVG chart comparing Clearing Price (c/kWh) and CO2 Avoided (kg).
       * @param {Document} doc
       * @param {ClearingCandidate[]} frontier
       * @param {string | null} selectedId
       * @param {(candidateId: string) => void} onSelectPoint
       * @returns {SVGElement}
       */
      export function renderParetoFrontierSvg(doc, frontier, selectedId, onSelectPoint) {
        const width = 560;
        const height = 216;
        const padLeft = 40;
        const padBottom = 42;
        const padTop = 22;
        const plotW = width - padLeft - 16;
        const plotH = height - padBottom - padTop;

        const svg = svgEl(doc, "svg", {
          viewBox: `0 0 ${width} ${height}`,
          class: "wm-svg-chart",
          role: "img",
          "aria-label": "CRUSE Pareto frontier comparing clearing price and CO2 avoided",
        });

        const points = frontier.slice(0, 8);
        const maxCo2 = Math.max(10, ...points.map((p) => p.co2AvoidedKg));
        const maxPrice = Math.max(25, ...points.map((p) => p.clearingCentsKwh));

        for (let step = 0; step <= 2; step++) {
          const y = Math.round(padTop + (plotH * step) / 2);
          svg.appendChild(svgEl(doc, "line", { x1: padLeft, y1: y, x2: width - 12, y2: y, class: "wm-chart-gridline" }));
          const co2Tick = Math.round(maxCo2 * (1 - step / 2));
          svg.appendChild(svgEl(doc, "text", { x: padLeft - 6, y: y + 4, "text-anchor": "end", class: "wm-chart-axis" }, `${co2Tick}`));
        }

        const slotW = plotW / Math.max(1, points.length);
        const barW = Math.max(12, Math.min(26, Math.floor(slotW * 0.34)));

        for (let i = 0; i < points.length; i++) {
          const cand = points[i];
          const baseX = Math.round(padLeft + i * slotW + (slotW - barW * 2 - 4) / 2);
          const co2H = Math.max(6, Math.round((cand.co2AvoidedKg / maxCo2) * plotH));
          const priceH = Math.max(6, Math.round((cand.clearingCentsKwh / maxPrice) * plotH));
          const isSelected = cand.id === selectedId;

          const g = svgEl(doc, "g", {
            class: isSelected ? "wm-pareto-group wm-pareto-selected" : "wm-pareto-group",
            tabindex: "0",
            role: "button",
            "data-wm-frontier-id": cand.id,
            "aria-label": `${cand.label}: ${cand.clearingCentsKwh} cents per kWh, ${cand.co2AvoidedKg} kg CO2 avoided`,
          });

          g.appendChild(
            svgEl(doc, "rect", {
              x: baseX,
              y: padTop + plotH - co2H,
              width: barW,
              height: co2H,
              rx: 2,
              class: isSelected ? "wm-pareto-co2-active" : "wm-pareto-co2",
            }),
          );
          g.appendChild(
            svgEl(doc, "rect", {
              x: baseX + barW + 4,
              y: padTop + plotH - priceH,
              width: barW,
              height: priceH,
              rx: 2,
              class: "wm-pareto-price",
            }),
          );

          const shortLabel = cand.label.replace(/\s+Solar.*$/i, "").slice(0, 9);
          g.appendChild(
            svgEl(doc, "text", { x: baseX + barW + 2, y: height - 22, "text-anchor": "middle", class: "wm-chart-axis" }, shortLabel),
          );
          g.appendChild(
            svgEl(
              doc,
              "text",
              { x: baseX + barW + 2, y: height - 8, "text-anchor": "middle", class: "wm-chart-axis" },
              `${cand.clearingCentsKwh}c`,
            ),
          );

          g.addEventListener("click", () => onSelectPoint(cand.id));
          g.addEventListener("keydown", (ev) => {
            const ke = /** @type {KeyboardEvent} */ (ev);
            if (ke.key === "Enter" || ke.key === " ") {
              ke.preventDefault();
              onSelectPoint(cand.id);
            }
          });
          svg.appendChild(g);
        }

        return svg;
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/frontend-ui-primitives.test.mjs`
      Expected: # pass 5
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(frontend-ui): add Trusted-Types-safe P4/P5 modals and SVG chart renderers`

---

### Task 3: Implement adaptive microgrid workbench controller (`sites/dispatch/ui/workbench.js`) and Spade layout stylesheet (`sites/dispatch/styles.css`)

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

**Files:**
- Create: `sites/dispatch/ui/workbench.js`
- Create: `sites/dispatch/styles.css`
- Test: `tests/frontend-workbench.test.mjs`

**Depends on:** Task 1, Task 2, frontend-data:3
**Effort:** high
**Model tier:** top
**Provides:** `mountWattMeshWorkbench(options) -> Promise<MountedWorkbench>`, `sites/dispatch/styles.css`
**Requires:** `sites/shared/tokens.css`, `createWattMeshController(options) -> WattMeshController`, `PRIVACY_DISCLOSURE_TEXT`, `CITY_PRESETS`, `MORPH_MODES`, `createConfirmationModal(doc) -> ActionConfirmHandler`, `createConsentModal(doc) -> ConsentModalHandler`, `renderHourlyFeederSvg(doc, hourly, selectedHour, onSelectHour) -> SVGElement`, `renderParetoFrontierSvg(doc, frontier, selectedId, onSelectPoint) -> SVGElement`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import { mountWattMeshWorkbench } from "../sites/dispatch/ui/workbench.js";
      import { PRIVACY_DISCLOSURE_TEXT } from "../sites/dispatch/data/index.js";
      import { OFFLINE_WEATHER_FIXTURES } from "../shared/open-meteo.js";

      function createStubNode(tag) {
        const node = {
          tagName: tag.toUpperCase(),
          attributes: new Map(),
          children: [],
          textContent: "",
          className: "",
          id: "",
          value: "",
          checked: false,
          disabled: false,
          _listeners: new Map(),
          setAttribute(k, v) { this.attributes.set(k, String(v)); },
          getAttribute(k) { return this.attributes.get(k) ?? null; },
          appendChild(child) {
            child.parentNode = this;
            this.children.push(child);
            return child;
          },
          replaceChildren(...nodes) {
            this.children = [];
            for (const n of nodes) this.appendChild(n);
          },
          remove() {
            if (!this.parentNode) return;
            this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
          },
          addEventListener(ev, fn) {
            if (!this._listeners.has(ev)) this._listeners.set(ev, []);
            this._listeners.get(ev).push(fn);
          },
          removeEventListener(ev, fn) {
            const arr = this._listeners.get(ev) || [];
            this._listeners.set(ev, arr.filter((f) => f !== fn));
          },
          dispatchEvent(ev) {
            for (const fn of [...(this._listeners.get(ev.type) || [])]) fn(ev);
          },
          focus() {},
          allText() {
            return [this.textContent, ...this.children.map((c) => c.allText())].filter(Boolean).join(" ");
          },
          queryAll(pred, out = []) {
            if (pred(this)) out.push(this);
            for (const c of this.children) c.queryAll(pred, out);
            return out;
          },
        };
        return node;
      }

      function createStubDocument() {
        const body = createStubNode("body");
        const mount = createStubNode("section");
        mount.id = "microgrid-workbench";
        const modePill = createStubNode("span");
        modePill.id = "wm-mode-pill";
        const ribbonStatus = createStubNode("span");
        ribbonStatus.id = "wm-ribbon-status";
        body.appendChild(modePill);
        body.appendChild(ribbonStatus);
        body.appendChild(mount);

        const byId = new Map([
          ["microgrid-workbench", mount],
          ["wm-mode-pill", modePill],
          ["wm-ribbon-status", ribbonStatus],
        ]);
        const docListeners = new Map();
        return {
          body,
          mount,
          createElement: (tag) => createStubNode(tag),
          createElementNS: (_ns, tag) => createStubNode(tag),
          getElementById: (id) => byId.get(id) ?? null,
          querySelector: (sel) => (sel === "#microgrid-workbench" ? mount : null),
          querySelectorAll: () => [],
          addEventListener(ev, fn) {
            if (!docListeners.has(ev)) docListeners.set(ev, []);
            docListeners.get(ev).push(fn);
          },
          removeEventListener(ev, fn) {
            const arr = docListeners.get(ev) || [];
            docListeners.set(ev, arr.filter((f) => f !== fn));
          },
        };
      }

      const mockFetch = async () =>
        new Response(JSON.stringify(OFFLINE_WEATHER_FIXTURES.austin), {
          status: 200,
          headers: { "content-type": "application/json" },
        });

      test("workbench.js never uses innerHTML and styles.css implements Spade landing + arena layout rules", () => {
        const js = fs.readFileSync("sites/dispatch/ui/workbench.js", "utf8");
        const css = fs.readFileSync("sites/dispatch/styles.css", "utf8");
        assert.equal(/innerHTML/.test(js), false);
        assert.match(css, /\.wm-nav/);
        assert.match(css, /\.wm-hero/);
        assert.match(css, /\.wm-arena-frame/);
        assert.match(css, /\.wm-audit-console/);
        assert.match(css, /\.wm-receipt-card/);
      });

      test("mountWattMeshWorkbench loads Austin telemetry in calm monitor mode with safe data-agent-check start trigger", async () => {
        const doc = createStubDocument();
        const mounted = await mountWattMeshWorkbench({
          doc: /** @type {unknown} */ (doc),
          mountEl: /** @type {unknown} */ (doc.mount),
          rootEl: /** @type {unknown} */ (doc.body),
          fetchImpl: mockFetch,
          bootRuntime: false,
        });
        assert.equal(mounted.controller.getState().mode, "monitor");
        assert.equal(doc.body.getAttribute("data-wwaw-mode"), "monitor");
        const startBtn = doc.mount.queryAll((n) => n.getAttribute("data-agent-check") === "start")[0];
        assert.ok(startBtn);
        assert.equal(startBtn.textContent, "Analyze Peak Window");
      });

      test("clicking Analyze Peak Window morphs monitor -> negotiate and renders 0-leak sly_data disclosure", async () => {
        const doc = createStubDocument();
        const mounted = await mountWattMeshWorkbench({
          doc: /** @type {unknown} */ (doc),
          mountEl: /** @type {unknown} */ (doc.mount),
          rootEl: /** @type {unknown} */ (doc.body),
          fetchImpl: mockFetch,
          bootRuntime: false,
        });
        const startBtn = doc.mount.queryAll((n) => n.getAttribute("data-agent-check") === "start")[0];
        startBtn.dispatchEvent({ type: "click" });
        assert.equal(mounted.controller.getState().mode, "negotiate");
        assert.equal(doc.body.getAttribute("data-wwaw-mode"), "negotiate");
        const fullText = doc.mount.allText();
        assert.ok(fullText.includes("0 PRIVATE FIELDS LEAKED"));
        assert.ok(fullText.includes(PRIVACY_DISCLOSURE_TEXT));
      });

      test("settlement confirmation decline keeps negotiate mode and accept transitions to verified settled receipt", async () => {
        const doc = createStubDocument();
        let nextConfirm = false;
        const mounted = await mountWattMeshWorkbench({
          doc: /** @type {unknown} */ (doc),
          mountEl: /** @type {unknown} */ (doc.mount),
          rootEl: /** @type {unknown} */ (doc.body),
          fetchImpl: mockFetch,
          bootRuntime: false,
          confirmHandler: async () => nextConfirm,
        });
        mounted.controller.selectPeakHour(17);
        mounted.controller.toggleZeroDiesel(true);

        const settleBtn = doc.mount.queryAll((n) => n.getAttribute("data-wm-action") === "settle")[0];
        assert.ok(settleBtn);
        settleBtn.dispatchEvent({ type: "click" });
        await new Promise((r) => setTimeout(r, 30));
        assert.equal(mounted.controller.getState().mode, "negotiate");
        assert.equal(mounted.controller.getState().receipt, null);

        nextConfirm = true;
        const settleBtn2 = doc.mount.queryAll((n) => n.getAttribute("data-wm-action") === "settle")[0];
        settleBtn2.dispatchEvent({ type: "click" });
        await new Promise((r) => setTimeout(r, 60));
        assert.equal(mounted.controller.getState().mode, "settled");
        assert.ok(mounted.controller.getState().receipt?.receiptId);
        assert.ok(doc.mount.allText().includes("ECDSA-P256-SHA256"));
      });

      test("mountWattMeshWorkbench supports initialQuery peak=17&zeroDiesel=1 for deterministic negotiate renders", async () => {
        const doc = createStubDocument();
        const mounted = await mountWattMeshWorkbench({
          doc: /** @type {unknown} */ (doc),
          mountEl: /** @type {unknown} */ (doc.mount),
          rootEl: /** @type {unknown} */ (doc.body),
          fetchImpl: mockFetch,
          bootRuntime: false,
          initialQuery: "?peak=17&zeroDiesel=1",
        });
        assert.equal(mounted.controller.getState().mode, "negotiate");
        assert.equal(mounted.controller.getState().zeroDiesel, true);
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/frontend-workbench.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `sites/dispatch/styles.css`:
      ```css
      /* WattMesh Layout & Arena Stylesheet — Built strictly to docs/design/frontend-reference.md (Spade) */

      /* Sticky Single-Line Header */
      .wm-nav {
        position: sticky;
        top: 0;
        z-index: 40;
        height: 64px;
        background: var(--wm-bg);
        border-bottom: 1px solid var(--wm-border);
      }

      .wm-nav-console {
        height: 56px;
      }

      .wm-nav-inner {
        max-width: var(--wm-container);
        height: 100%;
        margin: 0 auto;
        padding: 0 var(--wm-gutter);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
      }

      .wm-brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-family: var(--wm-font-display);
        font-weight: 700;
        font-size: 19px;
        letter-spacing: -0.04em;
        color: var(--wm-text);
        white-space: nowrap;
      }

      .wm-brand-mark {
        width: 10px;
        height: 10px;
        background: var(--wm-accent);
        clip-path: polygon(0 0, 100% 0, 100% 100%);
        display: inline-block;
      }

      .wm-nav-links {
        display: flex;
        align-items: center;
        gap: 28px;
        font-family: var(--wm-font-mono);
        font-size: 14px;
        font-weight: 500;
        letter-spacing: -0.03em;
      }

      .wm-nav-links a:hover {
        color: var(--wm-accent);
      }

      .wm-mode-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: var(--wm-radius-sm);
        border: 1px solid var(--wm-border);
        background: var(--wm-canvas);
        font-family: var(--wm-font-mono);
        font-size: 11.5px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      [data-wwaw-mode="negotiate"] .wm-mode-pill,
      [data-wwaw-mode="settled"] .wm-mode-pill {
        background: var(--wm-forest-bg);
        color: var(--wm-lime);
        border-color: var(--wm-forest-border);
      }

      /* Hero & Embedded Live Stage inside Ruler Rails */
      .wm-hero-wrap {
        padding: 18px 0 36px;
      }

      .wm-arena-frame {
        position: relative;
        background: var(--wm-stage-bg);
        color: var(--wm-stage-ink);
        border-radius: var(--wm-radius-md);
        padding: clamp(24px, 3.5vw, 44px) clamp(20px, 3vw, 40px);
        transition: background-color 320ms var(--wm-ease), color 240ms ease;
      }

      [data-wwaw-mode="negotiate"] .wm-arena-frame,
      [data-wwaw-mode="settled"] .wm-arena-frame {
        clip-path: polygon(14px 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%, 0 14px);
      }

      .wm-hero {
        max-width: 820px;
        margin: 0 auto 28px;
        text-align: center;
      }

      .wm-hero h1 {
        font-family: var(--wm-font-display);
        font-size: clamp(2.35rem, 4.6vw, 4.25rem);
        font-weight: 600;
        line-height: 1.05;
        letter-spacing: -0.028em;
        margin: 0 0 14px;
      }

      .wm-hero-sub {
        max-width: 58ch;
        margin: 0 auto 22px;
        font-size: 17px;
        line-height: 1.45;
        color: var(--wm-stage-muted);
      }

      .wm-hero-actions {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 12px;
      }

      /* Workbench Grid (Monitor + Negotiate + Settled) */
      .wm-wb-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding-bottom: 16px;
        margin-bottom: 18px;
        border-bottom: 1px solid var(--wm-stage-border);
      }

      .wm-city-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .wm-tab-btn {
        padding: 6px 11px;
        border: 1px solid var(--wm-stage-border);
        border-radius: var(--wm-radius-sm);
        background: transparent;
        color: var(--wm-stage-ink);
        font-family: var(--wm-font-mono);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
      }

      .wm-tab-btn[aria-pressed="true"] {
        background: var(--wm-stage-btn-bg);
        color: var(--wm-stage-btn-ink);
        border-color: var(--wm-stage-btn-bg);
      }

      .wm-source-badge {
        font-family: var(--wm-font-mono);
        font-size: 11.5px;
        padding: 4px 8px;
        border-radius: var(--wm-radius-sm);
        border: 1px solid var(--wm-stage-border);
        color: var(--wm-stage-muted);
      }

      .wm-wb-grid {
        display: grid;
        grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
        gap: 18px;
        align-items: start;
      }

      .wm-panel {
        padding: 20px;
      }

      .wm-panel-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 14px;
      }

      .wm-panel-title {
        font-family: var(--wm-font-display);
        font-size: 19px;
        font-weight: 500;
        margin: 4px 0 0;
      }

      .wm-kpi-row {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        margin-bottom: 16px;
      }

      .wm-kpi {
        padding: 12px;
        border: 1px solid var(--wm-stage-border);
        border-radius: var(--wm-radius-sm);
        background: var(--wm-stage-card-alt);
      }

      .wm-kpi-label {
        font-family: var(--wm-font-mono);
        font-size: 11px;
        text-transform: uppercase;
        color: var(--wm-stage-muted);
      }

      .wm-kpi-value {
        display: block;
        margin-top: 4px;
        font-family: var(--wm-font-mono);
        font-size: clamp(1.25rem, 2vw, 1.75rem);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }

      /* Controls inside Policy Card */
      .wm-control-group {
        display: grid;
        gap: 14px;
      }

      .wm-field {
        display: grid;
        gap: 6px;
      }

      .wm-field-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-family: var(--wm-font-mono);
        font-size: 12px;
      }

      .wm-range {
        width: 100%;
        accent-color: var(--wm-stage-accent);
        cursor: pointer;
      }

      .wm-toggle-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px;
        border: 1px solid var(--wm-stage-border);
        border-radius: var(--wm-radius-sm);
        background: var(--wm-stage-card-alt);
      }

      .wm-toggle-btn {
        padding: 6px 12px;
        border-radius: var(--wm-radius-sm);
        border: 1px solid var(--wm-stage-border);
        background: transparent;
        color: var(--wm-stage-ink);
        font-family: var(--wm-font-mono);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }

      .wm-toggle-btn[aria-pressed="true"] {
        background: var(--wm-lime);
        color: var(--wm-lime-ink);
        border-color: var(--wm-lime);
      }

      .wm-weight-pills {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
      }

      /* Negotiate Arena: 3-Peer Strip + Pareto + Audit Console */
      .wm-arena-section {
        margin-top: 20px;
        padding-top: 20px;
        border-top: 1px solid var(--wm-stage-border);
        display: grid;
        gap: 18px;
      }

      .wm-peer-strip {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
      }

      .wm-offer-card {
        padding: 16px;
      }

      .wm-offer-meta {
        margin-top: 10px;
        display: grid;
        gap: 6px;
        font-family: var(--wm-font-mono);
        font-size: 12px;
        color: var(--wm-stage-muted);
      }

      .wm-audit-console {
        background: var(--wm-forest-surface);
        color: var(--wm-forest-text);
        border: 1px solid var(--wm-forest-border);
        border-radius: var(--wm-radius-sm);
        padding: 18px;
        display: grid;
        gap: 12px;
      }

      .wm-audit-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: var(--wm-radius-sm);
        background: #1C3010;
        color: var(--wm-lime);
        font-family: var(--wm-font-mono);
        font-size: 11.5px;
        font-weight: 600;
        width: fit-content;
      }

      .wm-audit-list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 8px;
        max-height: 210px;
        overflow-y: auto;
        font-family: var(--wm-font-mono);
        font-size: 11.5px;
      }

      .wm-audit-item {
        padding: 8px 10px;
        border: 1px solid var(--wm-forest-border);
        border-radius: var(--wm-radius-sm);
        background: #101A0A;
      }

      .wm-disclosure {
        margin: 0;
        font-size: 12px;
        line-height: 1.45;
        color: var(--wm-forest-muted);
        border-top: 1px solid var(--wm-forest-border);
        padding-top: 10px;
      }

      /* Settled Receipt Card (Spade Olive #333109) */
      .wm-receipt-card {
        background: var(--wm-olive-surface);
        color: var(--wm-forest-text);
        border: 1px solid #595616;
        border-radius: var(--wm-radius-sm);
        padding: 22px;
        display: grid;
        gap: 14px;
      }

      .wm-receipt-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 10px;
      }

      .wm-receipt-hash {
        font-family: var(--wm-font-mono);
        font-size: 11.5px;
        white-space: pre-wrap;
        word-break: break-all;
        color: var(--wm-lime);
        background: var(--wm-forest-surface);
        padding: 10px;
        border-radius: var(--wm-radius-sm);
      }

      /* SVG Chart Styles */
      .wm-svg-chart {
        width: 100%;
        height: auto;
        display: block;
      }

      .wm-chart-gridline {
        stroke: var(--wm-stage-border);
        stroke-width: 1;
        stroke-dasharray: 2 3;
      }

      .wm-chart-axis {
        fill: var(--wm-stage-muted);
        font-family: var(--wm-font-mono);
        font-size: 10px;
      }

      .wm-chart-bar-group,
      .wm-pareto-group {
        cursor: pointer;
      }

      .wm-bar-calm { fill: #C2D4AE; }
      .wm-bar-elevated { fill: #7FA35B; }
      .wm-bar-peak { fill: var(--wm-warning); }
      .wm-bar-selected { fill: var(--wm-stage-accent); }

      .wm-pareto-co2 { fill: #5E8C31; }
      .wm-pareto-co2-active { fill: var(--wm-lime); }
      .wm-pareto-price { fill: var(--wm-warning); }

      /* Landing Page Bands below Hero */
      .wm-protocol-strip {
        max-width: var(--wm-container);
        margin: 0 auto;
        padding: 28px var(--wm-gutter);
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 14px;
        border-bottom: 1px solid var(--wm-border);
      }

      .wm-proto-mark {
        font-family: var(--wm-font-mono);
        font-size: 13px;
        font-weight: 600;
        color: var(--wm-text);
        text-align: center;
        padding: 10px 8px;
        border: 1px solid var(--wm-border);
        border-radius: var(--wm-radius-sm);
        background: var(--wm-bg);
      }

      .wm-section {
        max-width: var(--wm-container);
        margin: 0 auto;
        padding: 64px var(--wm-gutter);
      }

      .wm-statement-slab {
        padding: clamp(48px, 6vw, 84px) clamp(24px, 5vw, 72px);
        text-align: center;
      }

      .wm-statement-slab h2 {
        max-width: 24ch;
        margin: 0 auto;
        font-family: var(--wm-font-display);
        font-size: clamp(1.85rem, 3.6vw, 3rem);
        font-weight: 500;
        line-height: 1.15;
        letter-spacing: -0.02em;
      }

      .wm-arch-grid {
        display: grid;
        grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
        gap: 32px;
        align-items: start;
      }

      .wm-arch-copy h2 {
        font-family: var(--wm-font-display);
        font-size: clamp(1.75rem, 3vw, 2.5rem);
        font-weight: 500;
        line-height: 1.15;
        margin: 8px 0 12px;
      }

      .wm-arch-copy p {
        color: var(--wm-text-muted);
        max-width: 52ch;
      }

      .wm-origin-cards {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }

      .wm-origin-card {
        padding: 18px;
        background: var(--wm-canvas);
      }

      .wm-origin-card h3 {
        font-family: var(--wm-font-display);
        font-size: 18px;
        font-weight: 600;
        margin: 6px 0 6px;
      }

      .wm-origin-card p {
        margin: 0 0 10px;
        font-size: 13.5px;
        color: var(--wm-text-muted);
      }

      .wm-origin-link {
        font-family: var(--wm-font-mono);
        font-size: 12px;
        color: var(--wm-accent);
        font-weight: 500;
      }

      .wm-proof-band {
        padding: 48px clamp(20px, 4vw, 48px);
      }

      .wm-proof-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
        margin-top: 24px;
      }

      .wm-proof-tile {
        padding: 20px;
        background: var(--wm-forest-surface);
        border: 1px solid var(--wm-forest-border);
        border-radius: var(--wm-radius-sm);
      }

      .wm-proof-num {
        display: block;
        font-family: var(--wm-font-display);
        font-size: clamp(1.85rem, 3vw, 2.6rem);
        font-weight: 600;
        color: var(--wm-lime);
        line-height: 1.05;
      }

      /* Agent Runtime Dock (Spade Dual Light+Dark Proof Section) */
      .wm-runtime-dock {
        background: var(--wm-canvas);
        padding: 40px clamp(20px, 3.5vw, 40px);
        border-radius: var(--wm-radius-md);
        display: grid;
        grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
        gap: 24px;
        align-items: start;
      }

      /* Dedicated Full Console Split */
      .wm-console-main {
        max-width: var(--wm-container);
        margin: 0 auto;
        padding: 16px var(--wm-gutter) 40px;
        min-height: calc(100dvh - 56px);
        display: grid;
        grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
        gap: 20px;
        align-items: start;
      }

      /* Deep Forest Footer */
      .wm-footer {
        margin-top: 48px;
        padding: 56px var(--wm-gutter) 36px;
      }

      .wm-footer-inner {
        max-width: var(--wm-container);
        margin: 0 auto;
        display: grid;
        gap: 32px;
      }

      .wm-footer-cta {
        text-align: center;
        padding-bottom: 32px;
        border-bottom: 1px solid var(--wm-forest-border);
      }

      .wm-footer-cta h2 {
        font-family: var(--wm-font-display);
        font-size: clamp(1.75rem, 3.4vw, 2.75rem);
        font-weight: 500;
        margin: 0 0 18px;
      }

      .wm-footer-cols {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 24px;
        font-family: var(--wm-font-mono);
        font-size: 12.5px;
      }

      .wm-footer-cols h3 {
        font-size: 11px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--wm-forest-muted);
        margin: 0 0 10px;
      }

      .wm-footer-cols ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 8px;
      }

      /* Modals */
      .wm-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 100;
        background: rgba(9, 15, 5, 0.72);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }

      .wm-modal-card {
        width: min(520px, 100%);
        background: var(--wm-bg);
        color: var(--wm-text);
        padding: 24px;
        box-shadow: 0 20px 50px rgba(9, 15, 5, 0.28);
        display: grid;
        gap: 14px;
      }

      .wm-modal-title {
        margin: 0;
        font-family: var(--wm-font-display);
        font-size: 22px;
        font-weight: 600;
      }

      .wm-modal-copy {
        margin: 0;
        font-size: 14px;
        color: var(--wm-text-muted);
      }

      .wm-modal-kv {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 8px;
        font-size: 13px;
      }

      .wm-modal-kv li {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding-top: 8px;
        border-top: 1px solid var(--wm-border);
      }

      .wm-modal-preview {
        margin: 0;
        padding: 10px 12px;
        background: var(--wm-canvas);
        border: 1px solid var(--wm-border);
        border-radius: var(--wm-radius-sm);
        font-family: var(--wm-font-mono);
        font-size: 12px;
      }

      .wm-modal-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 6px;
      }

      @media (max-width: 960px) {
        .wm-wb-grid,
        .wm-peer-strip,
        .wm-arch-grid,
        .wm-runtime-dock,
        .wm-console-main,
        .wm-proof-grid {
          grid-template-columns: 1fr;
        }
        .wm-receipt-grid,
        .wm-protocol-strip {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 720px) {
        .wm-nav-links {
          display: none;
        }
        .wm-origin-cards,
        .wm-footer-cols,
        .wm-kpi-row {
          grid-template-columns: 1fr;
        }
      }
      ```
      Create `sites/dispatch/ui/workbench.js`:
      ```js
      // @ts-check
      import {
        createWattMeshController,
        PRIVACY_DISCLOSURE_TEXT,
        CITY_PRESETS,
        MORPH_MODES,
      } from "../data/index.js";
      import { createConfirmationModal, createConsentModal } from "./modals.js";
      import { renderHourlyFeederSvg, renderParetoFrontierSvg } from "./charts.js";

      /**
       * @typedef {ReturnType<typeof createWattMeshController>} WattMeshController
       * @typedef {ReturnType<WattMeshController["getState"]>} WattMeshState
       * @typedef {{
       *   controller: WattMeshController,
       *   unmount: () => void,
       * }} MountedWorkbench
       */

      /**
       * Create a DOM element with optional class and text (Trusted-Types safe, zero innerHTML).
       * @param {Document} doc
       * @param {string} tag
       * @param {string} [className]
       * @param {string} [text]
       */
      function h(doc, tag, className, text) {
        const node = doc.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
      }

      /**
       * Load runtime-assembled origins.json when running in a browser context.
       * @param {typeof fetch | undefined} fetchImpl
       */
      async function loadOriginsJson(fetchImpl) {
        if (!fetchImpl || typeof globalThis.location === "undefined") return undefined;
        try {
          const res = await fetchImpl("./origins.json");
          if (!res.ok) return undefined;
          return await res.json();
        } catch {
          return undefined;
        }
      }

      /**
       * Mount the interactive WattMesh Microgrid Monitor <-> Sealed-Bid Pareto Arena.
       * Consumes createWattMeshController verbatim and renders all 3 Spec §7 morph modes.
       * @param {{
       *   doc?: Document,
       *   mountEl?: HTMLElement | null,
       *   rootEl?: HTMLElement | null,
       *   agentRootSelector?: string,
       *   fetchImpl?: typeof fetch,
       *   bootRuntime?: boolean,
       *   initialQuery?: string,
       *   confirmHandler?: import("./modals.js").ActionConfirmHandler,
       *   consentHandler?: import("./modals.js").ConsentModalHandler,
       * }} [options]
       * @returns {Promise<MountedWorkbench>}
       */
      export async function mountWattMeshWorkbench(options = {}) {
        const doc = options.doc ?? globalThis.document;
        const mountEl = options.mountEl ?? /** @type {HTMLElement | null} */ (doc.getElementById("microgrid-workbench"));
        const rootEl = options.rootEl ?? doc.body;
        const fetchImpl = options.fetchImpl ?? (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : undefined);

        const origins = await loadOriginsJson(fetchImpl);
        const controller = createWattMeshController({ origins, fetchImpl });
        const unbindMorph = rootEl ? controller.bindMorphRoot(rootEl) : () => {};

        const confirmModal = options.confirmHandler ?? createConfirmationModal(doc);
        const consentModal = options.consentHandler ?? createConsentModal(doc);

        /** @type {string | null} */
        let inspectedFrontierId = null;
        /** @type {string} */
        let statusNotice = "";

        // Populate dynamic origin links anywhere on the page
        if (origins && typeof doc.querySelectorAll === "function") {
          const mapping = /** @type {Record<string, string>} */ ({
            dispatch: origins.dispatch,
            "solar-coop": origins.solarCoop,
            "ev-fleet": origins.evFleet,
            arbiter: origins.arbiter,
            mcp: origins.mcp,
          });
          for (const link of doc.querySelectorAll("[data-wm-origin-link]")) {
            const key = link.getAttribute("data-wm-origin-link");
            if (key && mapping[key]) {
              link.setAttribute("href", mapping[key]);
              if (link.getAttribute("data-wm-origin-host") === "true") {
                link.textContent = `▸ ${mapping[key].replace(/^https?:\/\//, "")}`;
              }
            }
          }
        }

        /**
         * Render complete workbench UI for the latest WattMeshState.
         * @param {WattMeshState} state
         */
        const render = (state) => {
          const pill = doc.getElementById("wm-mode-pill");
          if (pill) pill.textContent = `MODE: ${state.mode.toUpperCase()}`;

          const ribbon = doc.getElementById("wm-ribbon-status");
          if (ribbon && state.telemetry) {
            const peakHr = state.selectedPeakHour ?? state.telemetry.recommendedPeakHour;
            const pt = state.telemetry.hourly[peakHr];
            ribbon.textContent = `${state.telemetry.city.name} · ${pt.temperatureC}°C · ${pt.shortwaveWm2} W/m² · PEAK ${pt.label} (${pt.netDeficitKw} kW)`;
          }

          if (!mountEl) return;
          const wrap = h(doc, "div", "wm-wb-inner");

          // 1. Top Toolbar: City presets + Live Open-Meteo provenance badge
          const toolbar = h(doc, "div", "wm-wb-toolbar");
          const cityTabs = h(doc, "div", "wm-city-tabs");
          for (const city of CITY_PRESETS) {
            const btn = h(doc, "button", "wm-tab-btn", city.name);
            btn.setAttribute("type", "button");
            btn.setAttribute("aria-pressed", String(state.cityId === city.id));
            btn.addEventListener("click", () => {
              void controller.selectCity(city.id);
            });
            cityTabs.appendChild(btn);
          }
          toolbar.appendChild(cityTabs);

          const srcText = state.telemetry
            ? `▸ ${state.telemetry.source} · ${state.telemetry.city.name}`
            : "▸ loading Open-Meteo telemetry...";
          toolbar.appendChild(h(doc, "span", "wm-source-badge", srcText));
          wrap.appendChild(toolbar);

          // 2. Primary 2-Column Split (Telemetry Chart + Local Policy Card)
          const grid = h(doc, "div", "wm-wb-grid");

          // Left Panel: Live Microgrid Telemetry & 24-Hour Feeder Selector
          const leftCard = h(doc, "div", "wm-notch-card wm-panel");
          const leftHead = h(doc, "div", "wm-panel-head");
          const leftTitleWrap = h(doc, "div");
          leftTitleWrap.appendChild(h(doc, "div", "wm-bracket", "[OPEN-METEO TELEMETRY · 24H FEEDER]"));
          leftTitleWrap.appendChild(h(doc, "h2", "wm-panel-title", "Click any peak hour to activate negotiation"));
          leftHead.appendChild(leftTitleWrap);
          leftCard.appendChild(leftHead);

          const activeHour = state.selectedPeakHour ?? state.telemetry?.recommendedPeakHour ?? 17;
          const point = state.telemetry?.hourly?.[activeHour];
          const kpiRow = h(doc, "div", "wm-kpi-row");

          const kpiTemp = h(doc, "div", "wm-kpi");
          kpiTemp.appendChild(h(doc, "span", "wm-kpi-label", "▸ Temp"));
          kpiTemp.appendChild(h(doc, "span", "wm-kpi-value", point ? `${point.temperatureC}°C` : "—"));

          const kpiIrr = h(doc, "div", "wm-kpi");
          kpiIrr.appendChild(h(doc, "span", "wm-kpi-label", "▸ Irradiance"));
          kpiIrr.appendChild(h(doc, "span", "wm-kpi-value", point ? `${point.shortwaveWm2} W/m²` : "—"));

          const kpiDef = h(doc, "div", "wm-kpi");
          kpiDef.appendChild(h(doc, "span", "wm-kpi-label", `▸ ${point?.label ?? "17:00"} Deficit`));
          kpiDef.appendChild(h(doc, "span", "wm-kpi-value", `${state.deficitKw || point?.netDeficitKw || 142} kW`));

          kpiRow.appendChild(kpiTemp);
          kpiRow.appendChild(kpiIrr);
          kpiRow.appendChild(kpiDef);
          leftCard.appendChild(kpiRow);

          if (state.telemetry) {
            leftCard.appendChild(
              renderHourlyFeederSvg(doc, state.telemetry.hourly, state.selectedPeakHour, (hour) => {
                inspectedFrontierId = null;
                statusNotice = `Selected ${String(hour).padStart(2, "0")}:00 feeder window.`;
                controller.selectPeakHour(hour);
              }),
            );
          }

          // Right Panel: Private Local sly_data Utility Policy & Morph Trigger
          const rightCard = h(doc, "div", "wm-notch-card wm-panel");
          rightCard.appendChild(h(doc, "div", "wm-bracket", "[SLY_DATA · BROWSER-LOCAL POLICY]"));
          rightCard.appendChild(h(doc, "h2", "wm-panel-title", "Dispatch Mandate & Ceiling"));

          const controls = h(doc, "div", "wm-control-group");

          // Private Buyer Ceiling Slider (local sly_data only)
          const ceilingField = h(doc, "div", "wm-field");
          const ceilingRow = h(doc, "div", "wm-field-row");
          const ceilingLabel = h(doc, "label", "", "max_clearing_cents_kwh (sly_data)");
          ceilingLabel.setAttribute("for", "wm-ceiling-range");
          ceilingRow.appendChild(ceilingLabel);
          ceilingRow.appendChild(h(doc, "strong", "wm-tabular", `${state.privateCeilingCentsKwh} c/kWh`));
          const ceilingInput = /** @type {HTMLInputElement} */ (h(doc, "input", "wm-range"));
          ceilingInput.id = "wm-ceiling-range";
          ceilingInput.setAttribute("type", "range");
          ceilingInput.setAttribute("min", "14");
          ceilingInput.setAttribute("max", "36");
          ceilingInput.setAttribute("step", "1");
          ceilingInput.value = String(state.privateCeilingCentsKwh);
          ceilingInput.addEventListener("change", () => {
            controller.setPrivateCeiling(Number(ceilingInput.value));
          });
          ceilingField.appendChild(ceilingRow);
          ceilingField.appendChild(ceilingInput);
          controls.appendChild(ceilingField);

          // Deficit kW Slider
          const deficitField = h(doc, "div", "wm-field");
          const deficitRow = h(doc, "div", "wm-field-row");
          const deficitLabel = h(doc, "label", "", "Target Peak Shaving (kW)");
          deficitLabel.setAttribute("for", "wm-deficit-range");
          deficitRow.appendChild(deficitLabel);
          deficitRow.appendChild(h(doc, "strong", "wm-tabular", `${state.deficitKw || point?.netDeficitKw || 142} kW`));
          const deficitInput = /** @type {HTMLInputElement} */ (h(doc, "input", "wm-range"));
          deficitInput.id = "wm-deficit-range";
          deficitInput.setAttribute("type", "range");
          deficitInput.setAttribute("min", "40");
          deficitInput.setAttribute("max", "220");
          deficitInput.setAttribute("step", "2");
          deficitInput.value = String(state.deficitKw || point?.netDeficitKw || 142);
          deficitInput.addEventListener("change", () => {
            controller.setDeficitKw(Number(deficitInput.value));
          });
          deficitField.appendChild(deficitRow);
          deficitField.appendChild(deficitInput);
          controls.appendChild(deficitField);

          // Zero Diesel Toggle
          const dieselRow = h(doc, "div", "wm-toggle-row");
          const dieselInfo = h(doc, "div");
          dieselInfo.appendChild(h(doc, "strong", "", "Zero Diesel Priority"));
          const dieselSub = h(doc, "div", "wm-bracket", "Eliminate 0.625 kg/kWh peaker fallback");
          dieselInfo.appendChild(dieselSub);
          const dieselBtn = h(doc, "button", "wm-toggle-btn", state.zeroDiesel ? "ON · 0 kW DIESEL" : "OFF");
          dieselBtn.setAttribute("type", "button");
          dieselBtn.setAttribute("aria-pressed", String(state.zeroDiesel));
          dieselBtn.setAttribute("data-wm-action", "zero-diesel");
          dieselBtn.addEventListener("click", () => {
            inspectedFrontierId = null;
            controller.toggleZeroDiesel();
          });
          dieselRow.appendChild(dieselInfo);
          dieselRow.appendChild(dieselBtn);
          controls.appendChild(dieselRow);

          // Objective Weight Presets
          const weightPills = h(doc, "div", "wm-weight-pills");
          const presets = [
            { label: "Cost First", w: { costWeight: 0.65, carbonWeight: 0.25, fairnessWeight: 0.1 } },
            { label: "Balanced", w: { costWeight: 0.4, carbonWeight: 0.4, fairnessWeight: 0.2 } },
            { label: "Max Clean", w: { costWeight: 0.15, carbonWeight: 0.7, fairnessWeight: 0.15 } },
          ];
          for (const preset of presets) {
            const pBtn = h(doc, "button", "wm-tab-btn", preset.label);
            pBtn.setAttribute("type", "button");
            const active = Math.abs(state.weights.costWeight - preset.w.costWeight) < 0.05;
            pBtn.setAttribute("aria-pressed", String(active));
            pBtn.addEventListener("click", () => {
              inspectedFrontierId = null;
              controller.setObjectiveWeights(preset.w);
            });
            weightPills.appendChild(pBtn);
          }
          controls.appendChild(weightPills);

          // Primary Non-Chatbot Stage-1 Trigger (neutral verb: "Analyze Peak Window")
          const startBtn = h(doc, "button", "wm-btn wm-btn-primary", "Analyze Peak Window");
          startBtn.id = "btn-analyze-peak";
          startBtn.setAttribute("type", "button");
          startBtn.setAttribute("data-agent-check", "start");
          startBtn.addEventListener("click", () => {
            inspectedFrontierId = null;
            statusNotice = "Activated 4-origin sealed-bid Pareto negotiation for peak window.";
            controller.selectPeakHour(state.selectedPeakHour ?? state.telemetry?.recommendedPeakHour ?? 17);
            if (!controller.getState().zeroDiesel) {
              controller.toggleZeroDiesel(true);
            }
          });
          controls.appendChild(startBtn);

          if (statusNotice) {
            const live = h(doc, "div", "wm-bracket", statusNotice);
            live.setAttribute("aria-live", "polite");
            controls.appendChild(live);
          }

          rightCard.appendChild(controls);
          grid.appendChild(leftCard);
          grid.appendChild(rightCard);
          wrap.appendChild(grid);

          // 3. Morphed Negotiate / Settled Arena Section
          if (state.mode === MORPH_MODES.NEGOTIATE || state.mode === MORPH_MODES.SETTLED) {
            const arena = h(doc, "div", "wm-arena-section");

            // 3-Column Peer Status & Sealed Offer Strip
            const peerStrip = h(doc, "div", "wm-peer-strip");
            const solarOffer = state.peerOffers[0];
            const evOffer = state.peerOffers[1];
            const peerSpecs = [
              {
                tag: "[PEER 1 · ACTION BRIDGE]",
                name: solarOffer?.providerName ?? "Suncrest Solar Co-op",
                url: origins?.solarCoop ?? "https://wattmesh-solar.pages.dev",
                stat: `${solarOffer?.availableKw ?? 95} kW @ ${solarOffer?.askCentsKwh ?? 16.5} c/kWh`,
                commit: `SHA-256: ${(solarOffer?.reserveCommitmentSha256 ?? "").slice(0, 14)}...`,
                isolated: "Sealed sly_data: member_reserve_cents_kwh",
              },
              {
                tag: "[PEER 2 · ACTION BRIDGE]",
                name: evOffer?.providerName ?? "Metro EV Fleet Depot",
                url: origins?.evFleet ?? "https://wattmesh-evfleet.pages.dev",
                stat: `${evOffer?.availableKw ?? 88} kW @ ${evOffer?.askCentsKwh ?? 21.0} c/kWh`,
                commit: `SHA-256: ${(evOffer?.reserveCommitmentSha256 ?? "").slice(0, 14)}...`,
                isolated: "Sealed sly_data: route_schedule_ids, min_soc_floor_pct",
              },
              {
                tag: "[PEER 3 · CORS MCP WORKER]",
                name: "ClearGrid Trusted Arbiter",
                url: origins?.arbiter ?? "https://wattmesh-arbiter.pages.dev",
                stat: state.clearing?.ok
                  ? `Cleared ${state.clearing.cleared.clearedKw} kW @ ${state.clearing.cleared.clearingCentsKwh} c/kWh`
                  : "Awaiting feasible bids",
                commit: `Frontier points: ${state.clearing?.ok ? state.clearing.frontier.length : 0} Pareto optimal`,
                isolated: "Zero private ceilings or reserves accepted",
              },
            ];

            for (const p of peerSpecs) {
              const card = h(doc, "div", "wm-notch-card wm-offer-card");
              card.appendChild(h(doc, "div", "wm-bracket", p.tag));
              card.appendChild(h(doc, "h3", "wm-panel-title", p.name));
              const meta = h(doc, "div", "wm-offer-meta");
              meta.appendChild(h(doc, "span", "", `▸ ${p.stat}`));
              meta.appendChild(h(doc, "span", "", `▸ ${p.commit}`));
              meta.appendChild(h(doc, "span", "", `▸ ${p.isolated}`));
              meta.appendChild(h(doc, "span", "", `▸ Origin: ${p.url.replace(/^https?:\/\//, "")}`));
              card.appendChild(meta);
              peerStrip.appendChild(card);
            }
            arena.appendChild(peerStrip);

            // 2-Column Split: CRUSE SVG Pareto Frontier + sly_data Privacy Audit Console
            const split = h(doc, "div", "wm-wb-grid");

            const paretoCard = h(doc, "div", "wm-notch-card wm-panel");
            paretoCard.appendChild(h(doc, "div", "wm-bracket", "[CRUSE V1 · PARETO FRONTIER]"));
            paretoCard.appendChild(h(doc, "h3", "wm-panel-title", "Solar + V2G Optimal Clearing Split"));

            if (state.clearing?.ok) {
              const activePoint =
                state.clearing.frontier.find((c) => c.id === inspectedFrontierId) ?? state.clearing.cleared;
              paretoCard.appendChild(
                renderParetoFrontierSvg(doc, state.clearing.frontier, activePoint.id, (candId) => {
                  inspectedFrontierId = candId;
                  render(controller.getState());
                }),
              );
              const splitReadout = h(
                doc,
                "p",
                "wm-tabular",
                `▸ Active: ${activePoint.solarKw} kW Solar · ${activePoint.v2gKw} kW V2G · ${activePoint.dieselKw} kW Diesel · ${activePoint.clearingCentsKwh} c/kWh · ${activePoint.co2AvoidedKg} kg CO2 avoided`,
              );
              paretoCard.appendChild(splitReadout);

              if (state.mode === MORPH_MODES.NEGOTIATE) {
                const actionBar = h(doc, "div", "wm-modal-actions");
                const resetBtn = h(doc, "button", "wm-btn wm-btn-secondary", "Reset to Monitor");
                resetBtn.setAttribute("type", "button");
                resetBtn.addEventListener("click", () => {
                  inspectedFrontierId = null;
                  statusNotice = "Returned to calm microgrid monitor.";
                  controller.resetArena();
                });

                const settleBtn = h(doc, "button", "wm-btn wm-btn-primary", "Settle Peak Dispatch");
                settleBtn.setAttribute("type", "button");
                settleBtn.setAttribute("data-wm-action", "settle");
                settleBtn.addEventListener("click", async () => {
                  const outcome = await controller.requestSettlement(confirmModal);
                  statusNotice =
                    outcome.status === "succeeded"
                      ? `Settled receipt ${outcome.receipt.receiptId} (ECDSA P-256 verified).`
                      : outcome.reason;
                  render(controller.getState());
                });
                actionBar.appendChild(resetBtn);
                actionBar.appendChild(settleBtn);
                paretoCard.appendChild(actionBar);
              }
            } else {
              paretoCard.appendChild(
                h(doc, "p", "wm-bracket", state.lastError ?? "Raise private buyer ceiling to clear feasible bids."),
              );
            }

            // Right: Dark #090F05 sly_data Privacy Audit Drawer
            const auditCard = h(doc, "div", "wm-audit-console");
            auditCard.appendChild(h(doc, "div", "wm-bracket", "[SLY_DATA PRIVACY AUDIT DRAWER]"));
            const totalLeaks = state.auditLog.reduce((sum, entry) => sum + entry.leakCount, 0);
            auditCard.appendChild(
              h(
                doc,
                "div",
                "wm-audit-badge",
                totalLeaks === 0 ? "▸ 0 PRIVATE FIELDS LEAKED" : `▸ ${totalLeaks} LEAKED FIELDS DETECTED`,
              ),
            );

            const auditList = h(doc, "ul", "wm-audit-list");
            for (const entry of state.auditLog.slice(0, 6)) {
              const li = h(doc, "li", "wm-audit-item");
              li.appendChild(
                h(
                  doc,
                  "div",
                  "",
                  `${entry.direction.toUpperCase()} -> ${entry.targetOrigin.replace(/^https?:\/\//, "")} | leaks=${entry.leakCount}`,
                ),
              );
              li.appendChild(
                h(doc, "div", "wm-bracket", `allowed: ${entry.allowedFields.join(", ")}`),
              );
              auditList.appendChild(li);
            }
            auditCard.appendChild(auditList);
            auditCard.appendChild(h(doc, "p", "wm-disclosure", PRIVACY_DISCLOSURE_TEXT));

            split.appendChild(paretoCard);
            split.appendChild(auditCard);
            arena.appendChild(split);

            // 4. Settled State: Verified ECDSA P-256 + SHA-256 Receipt Proof Card
            if (state.mode === MORPH_MODES.SETTLED && state.receipt) {
              const r = state.receipt;
              const v = state.receiptVerification;
              const receiptCard = h(doc, "div", "wm-receipt-card");
              receiptCard.appendChild(
                h(
                  doc,
                  "div",
                  "wm-bracket",
                  `[SETTLED DISPATCH RECEIPT · ${r.algorithm} · ${v?.valid ? "VERIFIED" : "UNVERIFIED"}]`,
                ),
              );
              receiptCard.appendChild(h(doc, "h3", "wm-panel-title", `Receipt ${r.receiptId}`));

              const rGrid = h(doc, "div", "wm-receipt-grid");
              const rMetrics = [
                ["Cleared", `${r.settlement.clearedKw} kW`],
                ["Solar / V2G", `${r.settlement.solarKw} / ${r.settlement.v2gKw} kW`],
                ["Clearing Price", `${r.settlement.clearingCentsKwh} c/kWh`],
                ["CO2 Avoided", `${r.settlement.co2AvoidedKg} kg`],
              ];
              for (const [label, val] of rMetrics) {
                const cell = h(doc, "div", "wm-kpi");
                cell.appendChild(h(doc, "span", "wm-kpi-label", `▸ ${label}`));
                cell.appendChild(h(doc, "span", "wm-kpi-value", val));
                rGrid.appendChild(cell);
              }
              receiptCard.appendChild(rGrid);

              receiptCard.appendChild(
                h(
                  doc,
                  "div",
                  "wm-receipt-hash",
                  `SHA-256: ${r.payloadHashSha256}\nKEY: ${r.keyFingerprint}\nSIG: ${r.signatureBase64Url.slice(0, 48)}...`,
                ),
              );

              const rActions = h(doc, "div", "wm-modal-actions");
              const verifyBtn = h(doc, "button", "wm-btn wm-btn-secondary", "Verify Signature");
              verifyBtn.setAttribute("type", "button");
              verifyBtn.setAttribute("data-wm-action", "verify-receipt");
              verifyBtn.addEventListener("click", async () => {
                const res = await controller.verifyCurrentReceipt();
                statusNotice = res.valid
                  ? `Web Crypto ECDSA P-256 signature verified (${res.keyFingerprint}).`
                  : `Verification failed: ${res.reason}`;
                render(controller.getState());
              });

              const resetBtn = h(doc, "button", "wm-btn wm-btn-primary", "Reset to Monitor");
              resetBtn.setAttribute("type", "button");
              resetBtn.setAttribute("data-wm-action", "reset-monitor");
              resetBtn.addEventListener("click", () => {
                inspectedFrontierId = null;
                statusNotice = "Returned to calm microgrid monitor.";
                controller.resetArena();
              });

              rActions.appendChild(verifyBtn);
              rActions.appendChild(resetBtn);
              receiptCard.appendChild(rActions);
              arena.appendChild(receiptCard);
            }

            wrap.appendChild(arena);
          }

          mountEl.replaceChildren(wrap);
        };

        const unsub = controller.subscribe(render);
        await controller.loadTelemetry("austin");

        // Optional deterministic URL query preview (?peak=17&zeroDiesel=1) for visual verification & deep links
        const searchStr =
          options.initialQuery ?? (typeof globalThis.location !== "undefined" ? globalThis.location.search : "");
        if (searchStr) {
          const params = new URLSearchParams(searchStr);
          const peakParam = params.get("peak");
          const dieselParam = params.get("zeroDiesel");
          if (peakParam !== null && /^\d+$/.test(peakParam)) {
            controller.selectPeakHour(Number(peakParam));
          }
          if (dieselParam === "1" || dieselParam === "true") {
            controller.toggleZeroDiesel(true);
          }
        }

        render(controller.getState());

        // Boot Cognizant WWAW 0.3 browser runtime in light DOM (#agent-app) with real P4/P5 modals
        if (options.bootRuntime !== false) {
          const agentSelector = options.agentRootSelector ?? "#agent-app";
          void controller
            .bootAgentRuntime(agentSelector, {
              onActionConfirm: confirmModal,
              onConsent: consentModal,
            })
            .catch(() => {
              // Keyless deterministic workbench remains fully interactive if runtime boot defers
            });
        }

        return {
          controller,
          unmount() {
            unsub();
            unbindMorph();
          },
        };
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/frontend-workbench.test.mjs`
      Expected: # pass 5
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(frontend-ui): implement Spade workbench renderer and layout stylesheet`

---

### Task 4: Build Spade-faithful primary landing + embedded workbench (`sites/dispatch/index.html`) and dedicated full-viewport workbench (`sites/dispatch/console.html`)

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

**Files:**
- Modify: `sites/dispatch/index.html`
- Modify: `sites/dispatch/console.html`
- Test: `tests/frontend-dispatch-pages.test.mjs`

**Depends on:** Task 3, agentic-sites:6
**Effort:** high
**Provides:** `sites/dispatch/index.html (Spade landing + embedded arena)`, `sites/dispatch/console.html (Spade full workbench)`
**Requires:** `mountWattMeshWorkbench(options) -> Promise<MountedWorkbench>`, `sites/dispatch/styles.css`, `sites/shared/tokens.css`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";

      test("dispatch index.html implements full Spade landing anatomy + light-DOM #agent-app + live workbench mount", () => {
        const html = fs.readFileSync("sites/dispatch/index.html", "utf8");
        assert.match(html, /<link rel="agent-manifest" href="\/agent-manifest\.json">/);
        assert.match(html, /<link rel="stylesheet" href="\.\/tokens\.css">/);
        assert.match(html, /<link rel="stylesheet" href="\.\/styles\.css">/);
        assert.match(html, /class="wm-ribbon"/);
        assert.match(html, /class="wm-ruler-stage"/);
        assert.match(html, /class="wm-forest-slab/);
        assert.match(html, /id="microgrid-workbench"/);
        assert.match(html, /id="agent-app"/);
        assert.match(html, /data-ns-slot="header"/);
        assert.match(html, /data-ns-slot="chat"/);
        assert.match(html, /data-ns-slot="agents"/);
        assert.match(html, /data-ns-slot="settings"/);
        assert.match(html, /href="\.\/console\.html"/);
        assert.match(html, /mountWattMeshWorkbench/);
      });

      test("dispatch console.html mounts dedicated full-viewport workbench and light-DOM #agent-app sharing Spade tokens", () => {
        const html = fs.readFileSync("sites/dispatch/console.html", "utf8");
        assert.match(html, /<link rel="agent-manifest" href="\/agent-manifest\.json">/);
        assert.match(html, /<link rel="stylesheet" href="\.\/tokens\.css">/);
        assert.match(html, /<link rel="stylesheet" href="\.\/styles\.css">/);
        assert.match(html, /id="microgrid-workbench"/);
        assert.match(html, /id="agent-app"/);
        assert.match(html, /href="\.\/index\.html"/);
        assert.match(html, /mountWattMeshWorkbench/);
      });

      test("dispatch HTML pages preserve Stage-1 safe start label and contain zero reference brand leakage", () => {
        for (const file of ["sites/dispatch/index.html", "sites/dispatch/console.html"]) {
          const html = fs.readFileSync(file, "utf8");
          assert.match(html, /data-agent-check="start"/);
          assert.equal(/data-agent-check="start"[^>]*>(?:[^<]*)(sign in|log in|connect with|pay|buy|checkout|delete|remove)/i.test(html), false);
          assert.equal(/\bSpade\b/i.test(html), false, `Found reference brand name in ${file}`);
        }
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/frontend-dispatch-pages.test.mjs`
      Expected: # fail 2
- [ ] **Step 3: Minimal implementation**
      Modify `sites/dispatch/index.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>WattMesh — 4-Origin Open Agentic Web Microgrid Clearinghouse</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
          <link rel="stylesheet" href="./styles.css">
        </head>
        <body data-wattmesh-origin="dispatch" data-wwaw-mode="monitor">
          <div class="wm-ribbon">
            <span class="wm-ribbon-badge">LIVE</span>
            <span id="wm-ribbon-status">AUSTIN MICROGRID · 4-ORIGIN WWAW 0.3 MESH · ZERO LOGIN WALL</span>
            <a href="./console.html">OPEN CONSOLE →</a>
          </div>

          <header class="wm-nav">
            <div class="wm-nav-inner">
              <a class="wm-brand" href="./index.html">
                <span class="wm-brand-mark" aria-hidden="true"></span>
                <span>WATTMESH</span>
              </a>
              <nav class="wm-nav-links" aria-label="Primary navigation">
                <a href="#arena">Live Arena</a>
                <a href="#mesh">4-Origin Mesh</a>
                <a href="#privacy">Privacy Proof</a>
                <a href="#runtime">Agent Runtime</a>
              </nav>
              <a class="wm-btn wm-btn-secondary" href="./console.html">Open Console</a>
            </div>
          </header>

          <main id="wattmesh-root">
            <div class="wm-hero-wrap" id="arena">
              <div class="wm-ruler-stage">
                <div class="wm-arena-frame">
                  <div class="wm-hero">
                    <h1>Community microgrids that clear peaks without diesel.</h1>
                    <p class="wm-hero-sub">
                      Live Austin solar telemetry physically morphs into a 4-origin sealed-bid Pareto arena with protocol-isolated sly_data and verifiable ECDSA P-256 receipts.
                    </p>
                    <div class="wm-hero-actions">
                      <span class="wm-mode-pill" id="wm-mode-pill">MODE: MONITOR</span>
                      <a class="wm-btn wm-btn-secondary" href="./console.html">Open Full Console</a>
                    </div>
                  </div>

                  <section id="microgrid-workbench" aria-label="Live Adaptive Microgrid Workbench">
                    <button type="button" id="btn-analyze-peak" class="wm-btn wm-btn-primary" data-agent-check="start">Analyze Peak Window</button>
                  </section>
                </div>
              </div>
            </div>

            <section class="wm-protocol-strip" aria-label="Open standards and infrastructure">
              <div class="wm-proto-mark">WWAW MVP 0.3</div>
              <div class="wm-proto-mark">OPEN-METEO LIVE</div>
              <div class="wm-proto-mark">CLEARGRID CORS MCP</div>
              <div class="wm-proto-mark">APACHE-2.0 TOOLKIT</div>
            </section>

            <section class="wm-section">
              <div class="wm-forest-slab wm-statement-slab">
                <h2>
                  Municipal utilities fire diesel peakers every afternoon,
                  <span class="wm-lime-em">because neighborhood solar co-ops and EV fleets cannot negotiate privately across separate websites.</span>
                </h2>
              </div>
            </section>

            <section class="wm-section" id="mesh">
              <div class="wm-arch-grid">
                <div class="wm-arch-copy">
                  <div class="wm-bracket">[4-ORIGIN FEDERATED MESH]</div>
                  <h2>Four independent origins, one browser-executed clearinghouse.</h2>
                  <p>
                    Each cooperative publishes its own WWAW 0.3 manifest, action bridge, and N11 sly_data allow-list. Visiting WattMesh executes cross-origin negotiation locally with explicit visitor consent and browser-confirmed settlement.
                  </p>
                </div>
                <div class="wm-origin-cards">
                  <article class="wm-notch-card wm-origin-card">
                    <div class="wm-bracket">ORIGIN 01 · PRIMARY</div>
                    <h3>WattMesh Dispatch</h3>
                    <p>4-agent feeder coordinator managing Open-Meteo forecasts, Spec §7 adaptive morphing, and ECDSA P-256 settlement.</p>
                    <a class="wm-origin-link" data-wm-origin-link="dispatch" data-wm-origin-host="true" href="./console.html">▸ wattmesh.pages.dev</a>
                  </article>
                  <article class="wm-notch-card wm-origin-card">
                    <div class="wm-bracket">ORIGIN 02 · PEER</div>
                    <h3>Suncrest Solar Co-op</h3>
                    <p>Quotes rooftop PV and stationary battery kW via cross-origin action bridge while isolating member reserve floors.</p>
                    <a class="wm-origin-link" data-wm-origin-link="solar-coop" data-wm-origin-host="true" href="https://wattmesh-solar.pages.dev">▸ wattmesh-solar.pages.dev</a>
                  </article>
                  <article class="wm-notch-card wm-origin-card">
                    <div class="wm-bracket">ORIGIN 03 · PEER</div>
                    <h3>Metro EV Fleet Depot</h3>
                    <p>Quotes bidirectional V2G bus discharge windows while keeping route schedules and SoC floors inside sly_data.</p>
                    <a class="wm-origin-link" data-wm-origin-link="ev-fleet" data-wm-origin-host="true" href="https://wattmesh-evfleet.pages.dev">▸ wattmesh-evfleet.pages.dev</a>
                  </article>
                  <article class="wm-notch-card wm-origin-card">
                    <div class="wm-bracket">ORIGIN 04 · MCP ARBITER</div>
                    <h3>ClearGrid Arbiter</h3>
                    <p>Computes deterministic Pareto frontiers and verifies dispatch receipts via stateless CORS JSON-RPC MCP.</p>
                    <a class="wm-origin-link" data-wm-origin-link="arbiter" data-wm-origin-host="true" href="https://wattmesh-arbiter.pages.dev">▸ wattmesh-arbiter.pages.dev</a>
                  </article>
                </div>
              </div>
            </section>

            <section class="wm-section" id="privacy">
              <div class="wm-forest-slab wm-proof-band">
                <h2>Protocol-enforced privacy and verifiable clean dispatch</h2>
                <div class="wm-proof-grid">
                  <div class="wm-proof-tile">
                    <span class="wm-proof-num">0</span>
                    <p>Private sly_data fields serialized into cross-origin bridge payloads, peer prompts, or LLM contexts.</p>
                  </div>
                  <div class="wm-proof-tile">
                    <span class="wm-proof-num">0.625 kg</span>
                    <p>Diesel peaker CO2 benchmark per kWh displaced by Pareto-cleared community Solar + V2G bids.</p>
                  </div>
                  <div class="wm-proof-tile">
                    <span class="wm-proof-num">P-256</span>
                    <p>Web Crypto ECDSA signature and canonical SHA-256 digest stamped only after browser confirmation.</p>
                  </div>
                </div>
              </div>
            </section>

            <section class="wm-section" id="runtime">
              <div class="wm-runtime-dock">
                <div>
                  <div class="wm-bracket">[WWAW 0.3 BROWSER RUNTIME · BYOK]</div>
                  <h2>Run live multi-agent orchestration across all 4 origins.</h2>
                  <p>
                    Core monitoring, adaptive UI morphing, Pareto clearing, and receipt signing run keyless on load. Connect Mozilla Otari, OpenRouter, OpenAI, Anthropic, or Gemini below to invoke live cross-origin agent delegation.
                  </p>
                </div>
                <section id="agent-app" aria-label="WattMesh Agent Runtime">
                  <div data-ns-slot="header"></div>
                  <div data-ns-slot="chat"></div>
                  <div data-ns-slot="agents"></div>
                  <div data-ns-slot="settings"></div>
                </section>
              </div>
            </section>
          </main>

          <footer class="wm-forest-slab wm-footer">
            <div class="wm-footer-inner">
              <div class="wm-footer-cta">
                <h2>Clear every peak hour <span class="wm-lime-em">without burning diesel.</span></h2>
                <a class="wm-btn wm-btn-primary" href="./console.html">Launch Full Workbench</a>
              </div>
              <div class="wm-footer-cols">
                <div>
                  <h3>Federated Origins</h3>
                  <ul>
                    <li><a href="./console.html">WattMesh Dispatch Console</a></li>
                    <li><a data-wm-origin-link="solar-coop" href="https://wattmesh-solar.pages.dev">▸ Suncrest Solar Co-op</a></li>
                    <li><a data-wm-origin-link="ev-fleet" href="https://wattmesh-evfleet.pages.dev">▸ Metro EV Fleet Depot</a></li>
                    <li><a data-wm-origin-link="arbiter" href="https://wattmesh-arbiter.pages.dev">▸ ClearGrid Arbiter</a></li>
                  </ul>
                </div>
                <div>
                  <h3>Machine Discovery</h3>
                  <ul>
                    <li><a href="/agent-manifest.json">/agent-manifest.json</a></li>
                    <li><a href="/wattmesh_dispatch.network.json">/wattmesh_dispatch.network.json</a></li>
                    <li><a href="/.well-known/agent-card.json">/.well-known/agent-card.json</a></li>
                    <li><a href="/links.json">/links.json</a></li>
                  </ul>
                </div>
                <div>
                  <h3>Open-Source Toolkit</h3>
                  <ul>
                    <li>packages/wwaw-adaptive-arbiter</li>
                    <li>wwaw-morph.js (Spec §7)</li>
                    <li>wwaw-sealed-arbiter.js (Apache-2.0)</li>
                    <li>Open Agentic Web Challenge 2026</li>
                  </ul>
                </div>
              </div>
              <p class="wm-disclosure">
                Privacy scope: Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (max_clearing_cents_kwh, critical_feeder_id, member_reserve_cents_kwh, route_schedule_ids, min_soc_floor_pct) are enforced as protocol-level sly_data compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or to_upstream/from_downstream allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools.
              </p>
            </div>
          </footer>

          <script type="module">
            import { mountWattMeshWorkbench } from "./ui/workbench.js";
            await mountWattMeshWorkbench();
          </script>
        </body>
      </html>
      ```
      Modify `sites/dispatch/console.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>WattMesh Console — Adaptive Sealed-Bid Negotiation Arena</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
          <link rel="stylesheet" href="./styles.css">
        </head>
        <body data-wattmesh-origin="dispatch-console" data-wwaw-mode="monitor">
          <header class="wm-nav wm-nav-console">
            <div class="wm-nav-inner">
              <a class="wm-brand" href="./index.html">
                <span class="wm-brand-mark" aria-hidden="true"></span>
                <span>WATTMESH CONSOLE</span>
              </a>
              <span class="wm-mode-pill" id="wm-mode-pill">MODE: MONITOR</span>
              <span class="wm-bracket" id="wm-ribbon-status">AUSTIN FEEDER · KEYLESS WORKBENCH</span>
              <a class="wm-btn wm-btn-secondary" href="./index.html">← Overview</a>
            </div>
          </header>

          <div class="wm-ruler-stage">
            <main id="wattmesh-console-root" class="wm-console-main">
              <div class="wm-arena-frame">
                <section id="microgrid-workbench" aria-label="Adaptive Negotiation Arena">
                  <button type="button" id="btn-analyze-peak" class="wm-btn wm-btn-primary" data-agent-check="start">Analyze Peak Window</button>
                </section>
              </div>

              <aside aria-label="WWAW Agent Runtime Dock">
                <div class="wm-bracket" style="margin-bottom: 8px;">[WWAW 0.3 AGENT RUNTIME · BYOK]</div>
                <section id="agent-app" aria-label="WattMesh Agent Runtime">
                  <div data-ns-slot="header"></div>
                  <div data-ns-slot="chat"></div>
                  <div data-ns-slot="agents"></div>
                  <div data-ns-slot="settings"></div>
                </section>
              </aside>
            </main>
          </div>

          <script type="module">
            import { mountWattMeshWorkbench } from "./ui/workbench.js";
            await mountWattMeshWorkbench();
          </script>
        </body>
      </html>
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `node --test --test-reporter=tap tests/frontend-dispatch-pages.test.mjs tests/dispatch-site.test.mjs`
      Expected: # pass 9
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(frontend-ui): build Spade landing page and full-viewport console workbench`

---

### Task 5: Style the 3 companion peer origin status pages (`solar-coop`, `ev-fleet`, `arbiter`) coherently with shared Spade tokens

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

**Files:**
- Modify: `sites/solar-coop/index.html`
- Modify: `sites/ev-fleet/index.html`
- Modify: `sites/arbiter/index.html`
- Test: `tests/frontend-peer-pages.test.mjs`

**Depends on:** Task 1, agentic-sites:3, agentic-sites:4, agentic-sites:5
**Effort:** medium
**Provides:** `styled peer status pages (solar-coop, ev-fleet, arbiter)`
**Requires:** `sites/shared/tokens.css`, `sites/solar-coop (network: suncrest_solar_coop, action: get_solar_supply_offer)`, `sites/ev-fleet (network: metro_ev_fleet, action: get_v2g_discharge_offer)`, `sites/arbiter (network: cleargrid_arbiter, action: evaluate_sealed_clearing)`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";

      test("all 3 peer index.html pages use shared Spade tokens, corner-notched capability cards, and light-DOM #agent-app", () => {
        const specs = [
          { path: "sites/solar-coop/index.html", net: "suncrest_solar_coop", action: "get_solar_supply_offer" },
          { path: "sites/ev-fleet/index.html", net: "metro_ev_fleet", action: "get_v2g_discharge_offer" },
          { path: "sites/arbiter/index.html", net: "cleargrid_arbiter", action: "evaluate_sealed_clearing" },
        ];
        for (const s of specs) {
          const html = fs.readFileSync(s.path, "utf8");
          assert.match(html, /<link rel="agent-manifest" href="\/agent-manifest\.json">/);
          assert.match(html, /<link rel="stylesheet" href="\.\/tokens\.css">/);
          assert.match(html, /class="wm-ribbon"/);
          assert.match(html, /class="wm-notch-card wm-peer-card"/);
          assert.match(html, /id="agent-app"/);
          assert.match(html, /data-ns-slot="header"/);
          assert.match(html, /data-ns-slot="chat"/);
          assert.match(html, /data-ns-slot="agents"/);
          assert.match(html, /data-ns-slot="settings"/);
          assert.ok(html.includes(s.net), `${s.path} missing network name ${s.net}`);
          assert.ok(html.includes(s.action), `${s.path} missing action name ${s.action}`);
          assert.equal(/\bSpade\b/i.test(html), false);
        }
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/frontend-peer-pages.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Modify `sites/solar-coop/index.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Suncrest Solar Co-op — WattMesh Peer Origin</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
        </head>
        <body data-wattmesh-origin="solar-coop">
          <div class="wm-ribbon">
            <span class="wm-ribbon-badge">PEER 01</span>
            <span>SUNCREST SOLAR CO-OP · WWAW MVP 0.3 ACTION BRIDGE</span>
          </div>
          <main id="peer-root" class="wm-peer-shell">
            <header class="wm-peer-header">
              <div>
                <div class="wm-bracket">[NETWORK: suncrest_solar_coop]</div>
                <h1 class="wm-peer-title">Suncrest Solar Co-op</h1>
              </div>
              <a id="back-dispatch" class="wm-btn wm-btn-secondary" href="https://wattmesh.pages.dev">← WattMesh Dispatch</a>
            </header>
            <div class="wm-peer-grid">
              <section class="wm-notch-card wm-peer-card" aria-label="Peer Capability Summary">
                <div class="wm-bracket">[SEALED SUPPLY CAPABILITY]</div>
                <p>Community rooftop PV and stationary battery cooperative quoting public peak-shaving capacity via cross-origin action bridge.</p>
                <ul class="wm-peer-kv">
                  <li><span>Bridge Action</span><strong>get_solar_supply_offer (read)</strong></li>
                  <li><span>Caller Origins</span><strong>["*"]</strong></li>
                  <li><span>Isolated sly_data</span><strong>member_reserve_cents_kwh</strong></li>
                  <li><span>Upstream Allow-List</span><strong>["sealed_audit_digest"]</strong></li>
                </ul>
              </section>
              <section id="agent-app" aria-label="Suncrest Solar Co-op Agent">
                <div data-ns-slot="header"></div>
                <div data-ns-slot="chat"></div>
                <div data-ns-slot="agents"></div>
                <div data-ns-slot="settings"></div>
              </section>
            </div>
          </main>
          <script type="module">
            import { boot } from "./runtime/index.js";
            try {
              const res = await fetch("./origins.json");
              if (res.ok) {
                const o = await res.json();
                const link = document.getElementById("back-dispatch");
                if (link && o.dispatch) link.setAttribute("href", o.dispatch);
              }
            } catch {}
            const siteBase = new URL("./", import.meta.url).href;
            await boot("#agent-app", {
              originUrl: siteBase,
              sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
            });
          </script>
        </body>
      </html>
      ```
      Modify `sites/ev-fleet/index.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Metro EV Fleet Depot — WattMesh Peer Origin</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
        </head>
        <body data-wattmesh-origin="ev-fleet">
          <div class="wm-ribbon">
            <span class="wm-ribbon-badge">PEER 02</span>
            <span>METRO EV FLEET DEPOT · BIDIRECTIONAL V2G BRIDGE</span>
          </div>
          <main id="peer-root" class="wm-peer-shell">
            <header class="wm-peer-header">
              <div>
                <div class="wm-bracket">[NETWORK: metro_ev_fleet]</div>
                <h1 class="wm-peer-title">Metro EV Fleet Depot</h1>
              </div>
              <a id="back-dispatch" class="wm-btn wm-btn-secondary" href="https://wattmesh.pages.dev">← WattMesh Dispatch</a>
            </header>
            <div class="wm-peer-grid">
              <section class="wm-notch-card wm-peer-card" aria-label="Peer Capability Summary">
                <div class="wm-bracket">[SEALED V2G DISCHARGE CAPABILITY]</div>
                <p>Electric transit bus and delivery depot quoting bidirectional V2G discharge windows without revealing private vehicle routes or battery floors.</p>
                <ul class="wm-peer-kv">
                  <li><span>Bridge Action</span><strong>get_v2g_discharge_offer (read)</strong></li>
                  <li><span>Caller Origins</span><strong>["*"]</strong></li>
                  <li><span>Isolated sly_data</span><strong>route_schedule_ids, min_soc_floor_pct</strong></li>
                  <li><span>Upstream Allow-List</span><strong>["sealed_audit_digest"]</strong></li>
                </ul>
              </section>
              <section id="agent-app" aria-label="Metro EV Fleet Depot Agent">
                <div data-ns-slot="header"></div>
                <div data-ns-slot="chat"></div>
                <div data-ns-slot="agents"></div>
                <div data-ns-slot="settings"></div>
              </section>
            </div>
          </main>
          <script type="module">
            import { boot } from "./runtime/index.js";
            try {
              const res = await fetch("./origins.json");
              if (res.ok) {
                const o = await res.json();
                const link = document.getElementById("back-dispatch");
                if (link && o.dispatch) link.setAttribute("href", o.dispatch);
              }
            } catch {}
            const siteBase = new URL("./", import.meta.url).href;
            await boot("#agent-app", {
              originUrl: siteBase,
              sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
            });
          </script>
        </body>
      </html>
      ```
      Modify `sites/arbiter/index.html`:
      ```html
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>ClearGrid Trusted Arbiter — WattMesh Peer Origin</title>
          <link rel="agent-manifest" href="/agent-manifest.json">
          <link rel="stylesheet" href="./tokens.css">
        </head>
        <body data-wattmesh-origin="arbiter">
          <div class="wm-ribbon">
            <span class="wm-ribbon-badge">PEER 03</span>
            <span>CLEARGRID ARBITER · STATELESS CORS MCP + PARETO CLEARING</span>
          </div>
          <main id="peer-root" class="wm-peer-shell">
            <header class="wm-peer-header">
              <div>
                <div class="wm-bracket">[NETWORK: cleargrid_arbiter]</div>
                <h1 class="wm-peer-title">ClearGrid Trusted Arbiter</h1>
              </div>
              <a id="back-dispatch" class="wm-btn wm-btn-secondary" href="https://wattmesh.pages.dev">← WattMesh Dispatch</a>
            </header>
            <div class="wm-peer-grid">
              <section class="wm-notch-card wm-peer-card" aria-label="Peer Capability Summary">
                <div class="wm-bracket">[DETERMINISTIC PARETO + MCP WORKER]</div>
                <p>Computes non-dominated Solar + V2G clearing splits and cryptographically verifies ECDSA P-256 receipts over public offer envelopes only.</p>
                <ul class="wm-peer-kv">
                  <li><span>Bridge Action</span><strong>evaluate_sealed_clearing (read)</strong></li>
                  <li><span>MCP Tools</span><strong>clear_sealed_pareto_bids, verify_dispatch_receipt, estimate_diesel_offset</strong></li>
                  <li><span>Private Fields Accepted</span><strong>None (0 sly_data inputs)</strong></li>
                  <li><span>Upstream Allow-List</span><strong>clearing_receipt_id, clearing_hash_sha256, sealed_audit_digest</strong></li>
                </ul>
              </section>
              <section id="agent-app" aria-label="ClearGrid Trusted Arbiter Agent">
                <div data-ns-slot="header"></div>
                <div data-ns-slot="chat"></div>
                <div data-ns-slot="agents"></div>
                <div data-ns-slot="settings"></div>
              </section>
            </div>
          </main>
          <script type="module">
            import { boot } from "./runtime/index.js";
            try {
              const res = await fetch("./origins.json");
              if (res.ok) {
                const o = await res.json();
                const link = document.getElementById("back-dispatch");
                if (link && o.dispatch) link.setAttribute("href", o.dispatch);
              }
            } catch {}
            const siteBase = new URL("./", import.meta.url).href;
            await boot("#agent-app", {
              originUrl: siteBase,
              sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
            });
          </script>
        </body>
      </html>
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `node --test --test-reporter=tap tests/frontend-peer-pages.test.mjs tests/solar-coop-site.test.mjs tests/ev-fleet-site.test.mjs tests/arbiter-site.test.mjs`
      Expected: # pass 16
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `feat(frontend-ui): style companion peer origin pages with shared Spade tokens`

---

### Task 6: Playwright visual verification gate (`scripts/verify-ui-visuals.mjs` → `docs/design/build/*.png`)

Visual source: docs/design/frontend-reference.md. Build to it exactly; do not restyle.

**Files:**
- Create: `scripts/verify-ui-visuals.mjs`
- Create: `docs/design/build/dispatch-landing-desktop.png`
- Create: `docs/design/build/dispatch-landing-mobile.png`
- Create: `docs/design/build/dispatch-negotiate-desktop.png`
- Create: `docs/design/build/dispatch-console-desktop.png`
- Create: `docs/design/build/dispatch-console-mobile.png`
- Create: `docs/design/build/solar-coop-desktop.png`
- Create: `docs/design/build/ev-fleet-desktop.png`
- Create: `docs/design/build/arbiter-desktop.png`
- Test: `tests/visual-verification.test.mjs`

**Depends on:** Task 4, Task 5, conformance-and-deploy:1
**Effort:** high
**Provides:** `scripts/verify-ui-visuals.mjs`, `docs/design/build/*.png visual verification gate`
**Requires:** `startLocalMesh(options) -> Promise<LocalMeshHandle>`, `sites/dispatch/index.html (Spade landing + embedded arena)`, `sites/dispatch/console.html (Spade full workbench)`, `styled peer status pages (solar-coop, ev-fleet, arbiter)`

- [ ] **Step 1: Write the failing test**
      ```js
      import test from "node:test";
      import assert from "node:assert/strict";
      import fs from "node:fs";
      import path from "node:path";
      import { CAPTURE_SPECS, captureBuiltScreenshots } from "../scripts/verify-ui-visuals.mjs";

      test("captureBuiltScreenshots renders all desktop and mobile pages of the assembled 4-origin mesh into docs/design/build/", async () => {
        const outDir = "docs/design/build";
        const files = await captureBuiltScreenshots({ outDir });
        assert.equal(files.length, CAPTURE_SPECS.length);
        for (const filePath of files) {
          assert.ok(fs.existsSync(filePath), `Missing screenshot ${filePath}`);
          const buf = fs.readFileSync(filePath);
          assert.ok(buf.length >= 8000, `Screenshot ${filePath} looks blank (${buf.length} bytes)`);
          assert.deepEqual([...buf.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47], `${path.basename(filePath)} is not a valid PNG`);
        }
      });
      ```
- [ ] **Step 2: Run to confirm it fails**
      Run: `node --test --test-reporter=tap tests/visual-verification.test.mjs`
      Expected: # fail 1
- [ ] **Step 3: Minimal implementation**
      Create `scripts/verify-ui-visuals.mjs`:
      ```js
      // @ts-check
      import fs from "node:fs";
      import path from "node:path";
      import { spawnSync } from "node:child_process";
      import { fileURLToPath } from "node:url";
      import { startLocalMesh } from "./serve-mesh.mjs";

      /**
       * @typedef {{
       *   name: string,
       *   originKey: "dispatch" | "solarCoop" | "evFleet" | "arbiter",
       *   route: string,
       *   viewport: string,
       * }} CaptureSpec
       */

      /** @type {readonly CaptureSpec[]} */
      export const CAPTURE_SPECS = Object.freeze([
        { name: "dispatch-landing-desktop.png", originKey: "dispatch", route: "/", viewport: "1440,900" },
        { name: "dispatch-landing-mobile.png", originKey: "dispatch", route: "/", viewport: "390,844" },
        { name: "dispatch-negotiate-desktop.png", originKey: "dispatch", route: "/?peak=17&zeroDiesel=1", viewport: "1440,900" },
        { name: "dispatch-console-desktop.png", originKey: "dispatch", route: "/console.html", viewport: "1440,900" },
        { name: "dispatch-console-mobile.png", originKey: "dispatch", route: "/console.html", viewport: "390,844" },
        { name: "solar-coop-desktop.png", originKey: "solarCoop", route: "/", viewport: "1440,900" },
        { name: "ev-fleet-desktop.png", originKey: "evFleet", route: "/", viewport: "1440,900" },
        { name: "arbiter-desktop.png", originKey: "arbiter", route: "/", viewport: "1440,900" },
      ]);

      /**
       * Launch the assembled local 4-origin mesh and capture full-page Playwright screenshots into outDir.
       * @param {{ outDir?: string }} [options]
       * @returns {Promise<string[]>}
       */
      export async function captureBuiltScreenshots(options = {}) {
        const outDir = options.outDir ?? "docs/design/build";
        fs.mkdirSync(outDir, { recursive: true });
        const mesh = await startLocalMesh({ ephemeralPorts: true });
        /** @type {string[]} */
        const outputs = [];
        try {
          for (const spec of CAPTURE_SPECS) {
            const url = `${mesh.origins[spec.originKey]}${spec.route}`;
            const dest = path.join(outDir, spec.name);
            const rawArgs = [
              "--yes",
              "playwright",
              "screenshot",
              "--browser",
              "chromium",
              "--wait-for-timeout=6000",
              "--full-page",
              `--viewport-size=${spec.viewport}`,
              url,
              dest,
            ];
            // Quote shell metacharacters (&, spaces, etc.) when invoking npx through cmd.exe on Windows
            const args =
              process.platform === "win32"
                ? rawArgs.map((a) => (/[&|<>^\s]/.test(a) ? `"${a}"` : a))
                : rawArgs;
            const res = spawnSync("npx", args, {
              encoding: "utf8",
              shell: process.platform === "win32",
              timeout: 90000,
            });
            if (res.status !== 0) {
              throw new Error(`Playwright screenshot failed for ${spec.name} (${url}): ${res.stderr || res.stdout}`);
            }
            outputs.push(dest);
          }
        } finally {
          await mesh.close();
        }
        return outputs;
      }

      const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
      if (isCli) {
        captureBuiltScreenshots()
          .then((files) => console.log(`Captured ${files.length} screenshots into docs/design/build/`))
          .catch((err) => {
            console.error(err);
            process.exit(1);
          });
      }
      ```
- [ ] **Step 4: Run to confirm it passes**
      Run: `npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; node --test --test-reporter=tap tests/visual-verification.test.mjs`
      Expected: # pass 1
- [ ] **Step 5: Commit (orchestrator-performed — executor skips this)**
      The orchestrator re-runs the gate, scope-checks the worktree against `Files:`, reviews the
      diff, and commits exactly those declared paths with the message below. Executors never touch
      git write commands. This message is the single authored source for `manifest.json`'s `commit`
      field — the two must match byte-for-byte.
      Message: `test(frontend-ui): add Playwright desktop and mobile visual verification gate`
