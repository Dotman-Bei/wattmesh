// @ts-check
import {
  CITY_PRESETS,
  fetchCityTelemetry,
} from "../../../shared/open-meteo.js";
import {
  clearSealedBids,
  auditBoundary,
  PRIVACY_DISCLOSURE_TEXT,
} from "../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

/**
 * @typedef {import("../../../shared/open-meteo.js").TelemetrySnapshot} TelemetrySnapshot
 * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ParetoClearingResult} ParetoClearingResult
 * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").BoundaryAuditResult} BoundaryAuditResult
 * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ObjectiveWeights} ObjectiveWeights
 * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").SignedDispatchReceipt} SignedDispatchReceipt
 * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ReceiptVerification} ReceiptVerification
 * @typedef {{
 *   originId: string,
 *   providerName: string,
 *   assetType: "solar_battery" | "v2g_fleet",
 *   availableKw: number,
 *   askCentsKwh: number,
 *   carbonKgPerKwh: number,
 *   reserveCommitmentSha256: string,
 * }} PeerOfferEnvelope
 * @typedef {{
 *   cityId: string,
 *   cities: typeof CITY_PRESETS,
 *   telemetry: TelemetrySnapshot | null,
 *   telemetryLoading: boolean,
 *   selectedPeakHour: number | null,
 *   deficitKw: number,
 *   zeroDiesel: boolean,
 *   weights: { costWeight: number, carbonWeight: number, fairnessWeight: number },
 *   privateCeilingCentsKwh: number,
 *   peerOffers: PeerOfferEnvelope[],
 *   clearing: ParetoClearingResult | null,
 *   selectedFrontierId: string | null,
 *   auditLog: BoundaryAuditResult[],
 *   receipt: SignedDispatchReceipt | null,
 *   receiptVerification: ReceiptVerification | null,
 *   privacyDisclosure: string,
 *   lastError: string | null,
 * }} GridStoreState
 */

/**
 * Build deterministic public peer offer envelopes derived from hourly telemetry.
 * @param {TelemetrySnapshot | null} snapshot
 * @param {number} peakHour
 * @returns {PeerOfferEnvelope[]}
 */
export function buildDefaultPeerOffers(snapshot, peakHour) {
  const hourIdx = Math.max(0, Math.min(23, Math.round(peakHour)));
  const point = snapshot?.hourly?.[hourIdx];
  const shortwave = point ? point.shortwaveWm2 : 215;
  const solarAvailableKw = Math.min(130, 68 + Math.round(shortwave * 0.13));
  const dockedBuses = hourIdx >= 15 && hourIdx <= 20 ? 11 : hourIdx >= 10 && hourIdx <= 14 ? 7 : 9;
  const v2gAvailableKw = Math.min(115, dockedBuses * 8);

  return [
    {
      originId: "suncrest_solar_coop",
      providerName: "Suncrest Solar Co-op",
      assetType: "solar_battery",
      availableKw: solarAvailableKw,
      askCentsKwh: 16.5,
      carbonKgPerKwh: 0.02,
      reserveCommitmentSha256: "7f4e9b21c6a04e85d912f1a8c4e30b7a6d5c4b3a2e1f0d9c8b7a6e5f4d3c2b1a",
    },
    {
      originId: "metro_ev_fleet",
      providerName: "Metro EV Fleet Depot",
      assetType: "v2g_fleet",
      availableKw: v2gAvailableKw,
      askCentsKwh: 21.0,
      carbonKgPerKwh: 0.06,
      reserveCommitmentSha256: "3a9c5e71b2d4f6081a2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b",
    },
  ];
}

/**
 * Create the reactive microgrid state store with keyless deterministic Pareto preview.
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   origins?: { dispatch?: string, solarCoop?: string, evFleet?: string, arbiter?: string, mcp?: string },
 * }} [options]
 */
export function createGridStore(options = {}) {
  const origins = {
    solarCoop: options.origins?.solarCoop ?? "https://wattmesh-solar.pages.dev",
    evFleet: options.origins?.evFleet ?? "https://wattmesh-evfleet.pages.dev",
    arbiter: options.origins?.arbiter ?? "https://wattmesh-arbiter.pages.dev",
  };

  /** @type {GridStoreState} */
  let state = {
    cityId: "austin",
    cities: CITY_PRESETS,
    telemetry: null,
    telemetryLoading: false,
    selectedPeakHour: null,
    deficitKw: 0,
    zeroDiesel: false,
    weights: { costWeight: 0.4, carbonWeight: 0.4, fairnessWeight: 0.2 },
    privateCeilingCentsKwh: 24,
    peerOffers: buildDefaultPeerOffers(null, 17),
    clearing: null,
    selectedFrontierId: null,
    auditLog: [],
    receipt: null,
    receiptVerification: null,
    privacyDisclosure: PRIVACY_DISCLOSURE_TEXT,
    lastError: null,
  };

  /** @type {Set<(s: GridStoreState) => void>} */
  const listeners = new Set();

  const getState = () => ({
    ...state,
    weights: { ...state.weights },
    peerOffers: state.peerOffers.map((o) => ({ ...o })),
    auditLog: [...state.auditLog],
  });

  const emit = () => {
    const snapshot = getState();
    for (const listener of listeners) listener(snapshot);
  };

  /**
   * Record outbound peer boundary audits (proving 0 private fields crossed origins).
   * @param {number} peakHour
   * @param {number} deficitKw
   * @param {boolean} zeroDiesel
   */
  const appendPreviewAudits = (peakHour, deficitKw, zeroDiesel) => {
    const publicQuery = { cityId: state.cityId, peakHour, deficitKw, zeroDiesel };
    const entries = [
      auditBoundary({
        direction: "outbound",
        targetOrigin: origins.solarCoop,
        payload: publicQuery,
        allowedFields: ["cityId", "peakHour", "deficitKw", "zeroDiesel"],
      }),
      auditBoundary({
        direction: "outbound",
        targetOrigin: origins.evFleet,
        payload: { peakHour, deficitKw },
        allowedFields: ["peakHour", "deficitKw"],
      }),
      auditBoundary({
        direction: "outbound",
        targetOrigin: origins.arbiter,
        payload: { deficitKw, zeroDiesel, offerCount: state.peerOffers.length },
        allowedFields: ["deficitKw", "zeroDiesel", "offerCount"],
      }),
    ];
    state = {
      ...state,
      auditLog: [...entries, ...state.auditLog].slice(0, 24),
    };
  };

  /**
   * Recompute deterministic Pareto clearing for current store parameters.
   * @returns {ParetoClearingResult}
   */
  const runKeylessParetoPreview = () => {
    const hour = state.selectedPeakHour ?? state.telemetry?.recommendedPeakHour ?? 17;
    const activeDeficit = state.deficitKw > 0 ? state.deficitKw : (state.telemetry?.hourly?.[hour]?.netDeficitKw || state.telemetry?.peakDeficitKw || 142);
    const offers = buildDefaultPeerOffers(state.telemetry, hour);
    const result = clearSealedBids({
      deficitKw: activeDeficit,
      buyerCeilingCentsKwh: state.privateCeilingCentsKwh,
      zeroDiesel: state.zeroDiesel,
      weights: state.weights,
      offers,
    });
    state = {
      ...state,
      deficitKw: activeDeficit,
      peerOffers: offers,
      clearing: result,
      selectedFrontierId: result.ok ? result.cleared.id : null,
      lastError: result.ok ? null : result.reason,
    };
    appendPreviewAudits(hour, activeDeficit, state.zeroDiesel);
    emit();
    return result;
  };

  return {
    getState,
    /**
     * @param {(s: GridStoreState) => void} listener
     * @returns {() => void}
     */
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /**
     * Load live Open-Meteo telemetry (with offline fallback).
     * @param {string} [cityId]
     * @returns {Promise<TelemetrySnapshot>}
     */
    async loadTelemetry(cityId) {
      const targetCity = cityId ?? state.cityId;
      state = { ...state, cityId: targetCity, telemetryLoading: true, lastError: null };
      emit();
      const telemetry = await fetchCityTelemetry(targetCity, { fetchImpl: options.fetchImpl });
      const offers = buildDefaultPeerOffers(telemetry, state.selectedPeakHour ?? telemetry.recommendedPeakHour);
      state = {
        ...state,
        cityId: telemetry.city.id,
        telemetry,
        telemetryLoading: false,
        peerOffers: offers,
      };
      emit();
      return telemetry;
    },
    /**
     * @param {number} hour
     * @returns {ParetoClearingResult}
     */
    selectPeakHour(hour) {
      const clamped = Math.max(0, Math.min(23, Math.round(hour)));
      const hourDeficit = state.telemetry?.hourly?.[clamped]?.netDeficitKw || 142;
      state = { ...state, selectedPeakHour: clamped, deficitKw: hourDeficit, receipt: null, receiptVerification: null };
      return runKeylessParetoPreview();
    },
    /**
     * @param {number} kw
     * @returns {ParetoClearingResult}
     */
    setDeficitKw(kw) {
      const clamped = Math.max(1, Math.min(5000, Math.round(kw)));
      state = { ...state, deficitKw: clamped, receipt: null, receiptVerification: null };
      return runKeylessParetoPreview();
    },
    /**
     * @param {boolean} [enabled]
     * @returns {ParetoClearingResult}
     */
    toggleZeroDiesel(enabled) {
      const nextVal = enabled === undefined ? !state.zeroDiesel : Boolean(enabled);
      state = { ...state, zeroDiesel: nextVal, receipt: null, receiptVerification: null };
      return runKeylessParetoPreview();
    },
    /**
     * @param {ObjectiveWeights} weights
     * @returns {ParetoClearingResult}
     */
    setObjectiveWeights(weights) {
      state = {
        ...state,
        weights: {
          costWeight: typeof weights.costWeight === "number" ? weights.costWeight : state.weights.costWeight,
          carbonWeight: typeof weights.carbonWeight === "number" ? weights.carbonWeight : state.weights.carbonWeight,
          fairnessWeight: typeof weights.fairnessWeight === "number" ? weights.fairnessWeight : state.weights.fairnessWeight,
        },
        receipt: null,
        receiptVerification: null,
      };
      return runKeylessParetoPreview();
    },
    /**
     * Update browser-local private buyer ceiling (sly_data only; never crosses origins).
     * @param {number} centsPerKwh
     * @returns {ParetoClearingResult}
     */
    setPrivateCeiling(centsPerKwh) {
      const clamped = Math.max(10, Math.min(60, Number(centsPerKwh)));
      state = { ...state, privateCeilingCentsKwh: clamped, receipt: null, receiptVerification: null };
      return runKeylessParetoPreview();
    },
    runKeylessParetoPreview,
    /**
     * Store a confirmed cryptographic receipt and verification outcome.
     * @param {SignedDispatchReceipt | null} receipt
     * @param {ReceiptVerification | null} verification
     */
    setReceipt(receipt, verification) {
      state = { ...state, receipt, receiptVerification: verification };
      emit();
    },
    /**
     * Append a runtime boundary audit entry.
     * @param {BoundaryAuditResult} entry
     */
    recordAuditEntry(entry) {
      state = { ...state, auditLog: [entry, ...state.auditLog].slice(0, 24) };
      emit();
    },
    /**
     * Reset active negotiation and receipt back to calm monitor state.
     */
    resetArena() {
      state = {
        ...state,
        selectedPeakHour: null,
        deficitKw: 0,
        zeroDiesel: false,
        clearing: null,
        selectedFrontierId: null,
        receipt: null,
        receiptVerification: null,
        lastError: null,
      };
      emit();
    },
  };
}
