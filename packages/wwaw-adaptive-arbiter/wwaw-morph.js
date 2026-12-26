// @ts-check
/**
 * wwaw-morph.js — Zero-dependency WWAW Spec §7 adaptive UI mode & CRUSE controller.
 * Translates implied user context and render_cruse payloads into deterministic,
 * Trusted-Types-safe DOM attribute morphs without mutating innerHTML.
 */

/** @readonly */
export const MORPH_MODES = Object.freeze({
  MONITOR: /** @type {const} */ ("monitor"),
  NEGOTIATE: /** @type {const} */ ("negotiate"),
  SETTLED: /** @type {const} */ ("settled"),
});

const ALLOWED_CRUSE_KINDS = new Set([
  "form",
  "choice",
  "table",
  "chart",
  "info",
  "report",
  "html",
  "confirm",
  "action",
]);

const MAX_CHART_SERIES = 8;
const MAX_CHART_LABELS = 120;

/**
 * @typedef {"monitor" | "negotiate" | "settled"} MorphMode
 * @typedef {{
 *   selectedPeakHour: number | null,
 *   deficitKw: number,
 *   zeroDiesel: boolean,
 *   hasSettledReceipt: boolean,
 *   activeCruseCount: number,
 * }} MorphSignals
 * @typedef {{
 *   mode: MorphMode,
 *   reason: string,
 *   suggestedPanels: string[],
 * }} MorphDecision
 * @typedef {{
 *   id: string,
 *   kind: string,
 *   [key: string]: unknown,
 * }} NormalizedCruseComponent
 * @typedef {{
 *   version: 1,
 *   components: NormalizedCruseComponent[],
 * }} NormalizedCrusePayload
 * @typedef {{
 *   prevMode: MorphMode,
 *   nextMode: MorphMode,
 *   reason: string,
 *   suggestedPanels: string[],
 *   timestamp: string,
 * }} MorphTransition
 * @typedef {{
 *   mode: MorphMode,
 *   reason: string,
 *   suggestedPanels: string[],
 *   signals: MorphSignals,
 *   cruseComponents: NormalizedCruseComponent[],
 *   transitionCount: number,
 *   lastTransition: MorphTransition | null,
 * }} MorphSnapshot
 */

/**
 * Strip disallowed tags and inline event handlers from CRUSE html components.
 * @param {string} rawHtml
 * @returns {string}
 */
function sanitizeCruseHtml(rawHtml) {
  return String(rawHtml)
    .replace(/<\s*(script|style|iframe|object|embed|svg|form|img)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|svg|form|img)\b[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

/**
 * Infer the target adaptive UI mode from implied user behavior and runtime state.
 * @param {Partial<MorphSignals>} [signals]
 * @returns {MorphDecision}
 */
export function inferMorphMode(signals = {}) {
  const selectedPeakHour = typeof signals.selectedPeakHour === "number" ? signals.selectedPeakHour : null;
  const deficitKw = typeof signals.deficitKw === "number" && Number.isFinite(signals.deficitKw) ? Math.max(0, signals.deficitKw) : 0;
  const zeroDiesel = Boolean(signals.zeroDiesel);
  const hasSettledReceipt = Boolean(signals.hasSettledReceipt);
  const activeCruseCount = typeof signals.activeCruseCount === "number" && Number.isFinite(signals.activeCruseCount) ? Math.max(0, signals.activeCruseCount) : 0;

  if (hasSettledReceipt) {
    return {
      mode: MORPH_MODES.SETTLED,
      reason: "Verifiable dispatch settlement receipt confirmed.",
      suggestedPanels: ["telemetry", "pareto", "audit", "receipt"],
    };
  }

  const triggers = [];
  if (selectedPeakHour !== null) triggers.push(`peak hour ${String(selectedPeakHour).padStart(2, "0")}:00 selected`);
  if (deficitKw > 0) triggers.push(`${Math.round(deficitKw)} kW feeder deficit active`);
  if (zeroDiesel) triggers.push("Zero Diesel priority enabled");
  if (activeCruseCount > 0) triggers.push(`${activeCruseCount} CRUSE card(s) emitted`);

  if (triggers.length > 0) {
    return {
      mode: MORPH_MODES.NEGOTIATE,
      reason: `Morphed to negotiation arena: ${triggers.join("; ")}.`,
      suggestedPanels: ["telemetry", "peers", "pareto", "audit"],
    };
  }

  return {
    mode: MORPH_MODES.MONITOR,
    reason: "Monitoring live feeder irradiance and hourly load.",
    suggestedPanels: ["telemetry"],
  };
}

/**
 * Validate and clamp a WWAW CRUSE v1 payload for safe client rendering.
 * @param {unknown} payload
 * @returns {NormalizedCrusePayload}
 */
export function normalizeCrusePayload(payload) {
  if (!payload || typeof payload !== "object") {
    return { version: 1, components: [] };
  }
  const raw = /** @type {{ components?: unknown }} */ (payload);
  const list = Array.isArray(raw.components) ? raw.components : [];
  /** @type {NormalizedCruseComponent[]} */
  const components = [];

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item || typeof item !== "object") continue;
    const comp = /** @type {Record<string, unknown>} */ (item);
    const kind = typeof comp.kind === "string" ? comp.kind : "";
    if (!ALLOWED_CRUSE_KINDS.has(kind)) continue;

    const id = typeof comp.id === "string" && comp.id.trim() ? comp.id.trim() : `cruse-${i}`;
    if (kind === "chart") {
      const labels = Array.isArray(comp.labels)
        ? comp.labels.slice(0, MAX_CHART_LABELS).map((l) => String(l))
        : [];
      const rawSeries = Array.isArray(comp.series) ? comp.series.slice(0, MAX_CHART_SERIES) : [];
      const series = rawSeries
        .filter((s) => s && typeof s === "object")
        .map((s, sIdx) => {
          const entry = /** @type {Record<string, unknown>} */ (s);
          const vals = Array.isArray(entry.values)
            ? entry.values.slice(0, MAX_CHART_LABELS).map((v) => (typeof v === "number" && Number.isFinite(v) ? v : 0))
            : [];
          return {
            name: typeof entry.name === "string" ? entry.name : `Series ${sIdx + 1}`,
            values: vals,
          };
        });
      components.push({
        ...comp,
        id,
        kind: "chart",
        chartType: comp.chartType === "line" ? "line" : "bar",
        labels,
        series,
      });
      continue;
    }

    if (kind === "html") {
      components.push({
        ...comp,
        id,
        kind: "html",
        html: sanitizeCruseHtml(typeof comp.html === "string" ? comp.html : ""),
      });
      continue;
    }

    components.push({ ...comp, id, kind });
  }

  return { version: 1, components };
}

/**
 * Create a stateful Spec §7 adaptive UI morph controller.
 * @param {{
 *   initialSignals?: Partial<MorphSignals>,
 *   onMorph?: (transition: MorphTransition) => void,
 * }} [options]
 */
export function createMorphController(options = {}) {
  /** @returns {MorphSignals} */
  const makeDefaultSignals = () => ({
    selectedPeakHour: typeof options.initialSignals?.selectedPeakHour === "number" ? options.initialSignals.selectedPeakHour : null,
    deficitKw: typeof options.initialSignals?.deficitKw === "number" ? Math.max(0, options.initialSignals.deficitKw) : 0,
    zeroDiesel: Boolean(options.initialSignals?.zeroDiesel),
    hasSettledReceipt: Boolean(options.initialSignals?.hasSettledReceipt),
    activeCruseCount: typeof options.initialSignals?.activeCruseCount === "number" ? Math.max(0, options.initialSignals.activeCruseCount) : 0,
  });

  let signals = makeDefaultSignals();
  let decision = inferMorphMode(signals);
  /** @type {NormalizedCruseComponent[]} */
  let cruseComponents = [];
  let transitionCount = 0;
  /** @type {MorphTransition | null} */
  let lastTransition = null;
  /** @type {Set<(snapshot: MorphSnapshot) => void>} */
  const listeners = new Set();

  /** @returns {MorphSnapshot} */
  const getSnapshot = () => ({
    mode: decision.mode,
    reason: decision.reason,
    suggestedPanels: [...decision.suggestedPanels],
    signals: { ...signals },
    cruseComponents: cruseComponents.map((c) => ({ ...c })),
    transitionCount,
    lastTransition: lastTransition ? { ...lastTransition, suggestedPanels: [...lastTransition.suggestedPanels] } : null,
  });

  const notify = () => {
    const snap = getSnapshot();
    for (const listener of listeners) {
      listener(snap);
    }
  };

  const recompute = () => {
    const prevMode = decision.mode;
    const nextDecision = inferMorphMode(signals);
    decision = nextDecision;
    if (prevMode !== nextDecision.mode) {
      transitionCount += 1;
      lastTransition = {
        prevMode,
        nextMode: nextDecision.mode,
        reason: nextDecision.reason,
        suggestedPanels: [...nextDecision.suggestedPanels],
        timestamp: new Date().toISOString(),
      };
      options.onMorph?.(lastTransition);
    }
    notify();
    return getSnapshot();
  };

  return {
    getSnapshot,
    /**
     * @param {Partial<MorphSignals>} partial
     * @returns {MorphSnapshot}
     */
    recordSignal(partial) {
      signals = { ...signals, ...partial };
      return recompute();
    },
    /**
     * @param {unknown} payload
     * @returns {MorphSnapshot}
     */
    ingestCruse(payload) {
      const normalized = normalizeCrusePayload(payload);
      cruseComponents = normalized.components;
      signals = { ...signals, activeCruseCount: cruseComponents.length };
      return recompute();
    },
    /**
     * @param {(snapshot: MorphSnapshot) => void} listener
     * @returns {() => void}
     */
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /**
     * Safely reflect morph mode and active panels onto a DOM element via data-* attributes.
     * @param {unknown} element
     * @returns {() => void}
     */
    bindRoot(element) {
      const target = /** @type {{ setAttribute?: (name: string, value: string) => void } | null} */ (element);
      const apply = (/** @type {MorphSnapshot} */ snap) => {
        if (!target || typeof target.setAttribute !== "function") return;
        target.setAttribute("data-wwaw-mode", snap.mode);
        target.setAttribute("data-wwaw-panels", snap.suggestedPanels.join(","));
        target.setAttribute("data-wwaw-reason", snap.reason);
        target.setAttribute("aria-live", "polite");
      };
      apply(getSnapshot());
      return this.subscribe(apply);
    },
    /** @returns {MorphSnapshot} */
    reset() {
      signals = {
        selectedPeakHour: null,
        deficitKw: 0,
        zeroDiesel: false,
        hasSettledReceipt: false,
        activeCruseCount: 0,
      };
      cruseComponents = [];
      return recompute();
    },
  };
}
