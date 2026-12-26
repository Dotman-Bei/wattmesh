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

test("workbench.js never uses innerHTML or data-agent-check=start and styles.css implements Spade landing + arena layout rules", () => {
  const js = fs.readFileSync("sites/dispatch/ui/workbench.js", "utf8");
  const css = fs.readFileSync("sites/dispatch/styles.css", "utf8");
  assert.equal(/innerHTML/.test(js), false);
  assert.equal(/data-agent-check/.test(js), false);
  assert.match(css, /\.wm-nav/);
  assert.match(css, /\.wm-hero/);
  assert.match(css, /\.wm-arena-frame/);
  assert.match(css, /\.wm-audit-console/);
  assert.match(css, /\.wm-receipt-card/);
});

test("mountWattMeshWorkbench loads Austin telemetry in calm monitor mode with #btn-analyze-peak trigger", async () => {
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
  const startBtn = doc.mount.queryAll((n) => n.id === "btn-analyze-peak")[0];
  assert.ok(startBtn);
  assert.equal(startBtn.getAttribute("data-agent-check"), null);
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
  const startBtn = doc.mount.queryAll((n) => n.id === "btn-analyze-peak")[0];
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

test("negotiate-mode CSS preserves dark #090F05 ink on .wm-nav .wm-btn-secondary and .wm-origin-card", () => {
  const tokens = fs.readFileSync("sites/shared/tokens.css", "utf8");
  const styles = fs.readFileSync("sites/dispatch/styles.css", "utf8");
  assert.equal(/\[data-wwaw-mode="negotiate"\]\s+\.wm-btn-secondary\b/.test(tokens), false);
  assert.match(tokens, /\[data-wwaw-mode="negotiate"\]\s+\.wm-arena-frame\s+\.wm-btn-secondary/);
  assert.match(styles, /\[data-wwaw-mode="negotiate"\]\s+\.wm-nav\s+\.wm-btn-secondary[\s\S]*?color:\s*(var\(--wm-text\)|#090F05)/i);
  assert.match(styles, /\[data-wwaw-mode="negotiate"\]\s+\.wm-origin-card[\s\S]*?color:\s*(var\(--wm-text\)|#090F05)/i);
});
