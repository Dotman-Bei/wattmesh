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
 * Create a DOM element with optional class and text (Trusted-Types safe, zero raw HTML sinks).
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
      controller.toggleZeroDiesel(undefined);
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
