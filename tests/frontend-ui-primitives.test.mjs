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

  const pRuntimeFields = consentFn({
    peerOrigin: "https://wattmesh-arbiter.pages.dev",
    peerLabel: "cleargrid_arbiter",
    requestText: "Evaluate sealed bids for 17:00 peak",
  });
  const strongTexts = doc.body.queryAll((n) => n.tagName === "STRONG").map((n) => n.textContent);
  assert.ok(strongTexts.includes("https://wattmesh-arbiter.pages.dev"));
  assert.ok(strongTexts.includes("cleargrid_arbiter"));
  const runtimePreviewEl = doc.body.queryAll((n) => n.getAttribute("data-wm-consent-preview") === "true")[0];
  assert.equal(runtimePreviewEl.textContent, "Evaluate sealed bids for 17:00 peak");
  const alwaysBtn = doc.body.queryAll((n) => n.getAttribute("data-wm-consent") === "always")[0];
  alwaysBtn.dispatchEvent({ type: "click" });
  assert.equal(await pRuntimeFields, "always");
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
