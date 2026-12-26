// @ts-check
import { setDispatchActionBridge } from "../site-actions.js";
import {
  auditBoundary,
  createReceiptKeyPair,
  signDispatchReceipt,
  verifyDispatchReceipt,
  PRIVACY_DISCLOSURE_TEXT,
} from "../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

/**
 * @typedef {import("./grid-store.js").GridStoreState} GridStoreState
 * @typedef {ReturnType<import("./grid-store.js").createGridStore>} GridStore
 * @typedef {import("./morph-bridge.js").MorphBridge} MorphBridge
 * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ClearingCandidate} ClearingCandidate
 * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").SignedDispatchReceipt} SignedDispatchReceipt
 * @typedef {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ReceiptVerification} ReceiptVerification
 * @typedef {{
 *   origin: string,
 *   network?: string,
 *   preview?: string,
 * }} ConsentRequest
 * @typedef {{
 *   status: "succeeded",
 *   receipt: SignedDispatchReceipt,
 *   verification: ReceiptVerification,
 * } | {
 *   status: "cancelled" | "failed",
 *   receipt: null,
 *   reason: string,
 * }} SettlementOutcome
 */

/**
 * Create the WWAW runtime & cryptographic settlement bridge for WattMesh Dispatch.
 * @param {{ gridStore: GridStore, morphBridge: MorphBridge, cryptoImpl?: Crypto }} deps
 */
export function createRuntimeBridge({ gridStore, morphBridge, cryptoImpl = globalThis.crypto }) {
  /** @type {import("../../../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js").ReceiptKeyPair | null} */
  let keyPair = null;

  /**
   * Ensure an ephemeral browser ECDSA P-256 signing key pair is ready.
   */
  async function ensureKeyPair() {
    if (!keyPair) {
      keyPair = await createReceiptKeyPair(cryptoImpl);
    }
    return keyPair;
  }

  /**
   * Sign and store settlement after explicit confirmation has succeeded.
   * @param {ClearingCandidate} cleared
   * @param {number} peakHour
   * @returns {Promise<{ receipt: SignedDispatchReceipt, verification: ReceiptVerification }>}
   */
  async function finalizeSettlement(cleared, peakHour) {
    const audit = auditBoundary({
      direction: "outbound",
      targetOrigin: "local-settlement",
      payload: cleared,
      allowedFields: ["solarKw", "v2gKw", "dieselKw", "clearedKw", "clearingCentsKwh", "totalCostUsd", "co2AvoidedKg"],
    });
    gridStore.recordAuditEntry(audit);
    const kp = await ensureKeyPair();
    const receipt = await signDispatchReceipt({
      settlement: cleared,
      auditSummary: {
        peakHour,
        totalAuditEntries: gridStore.getState().auditLog.length,
        leakCount: gridStore.getState().auditLog.reduce((sum, e) => sum + e.leakCount, 0),
      },
      keyPair: kp,
      cryptoImpl,
    });
    const verification = await verifyDispatchReceipt(receipt, cryptoImpl);
    gridStore.setReceipt(receipt, verification);
    return { receipt, verification };
  }

  // Bind site-actions.js to this live controller so WWAW agent tool calls drive live state
  setDispatchActionBridge({
    getPublicState() {
      const s = gridStore.getState();
      const m = morphBridge.getSnapshot();
      return {
        ok: true,
        mode: m.mode,
        cityId: s.cityId,
        peakHour: s.selectedPeakHour ?? s.telemetry?.recommendedPeakHour ?? 17,
        deficitKw: s.deficitKw,
        zeroDiesel: s.zeroDiesel,
        hasReceipt: Boolean(s.receipt),
        privacyDisclosure: PRIVACY_DISCLOSURE_TEXT,
      };
    },
    async setFocus(args) {
      if (args.cityId && args.cityId !== gridStore.getState().cityId) {
        await gridStore.loadTelemetry(args.cityId);
      }
      if (args.peakHour !== undefined) gridStore.selectPeakHour(args.peakHour);
      if (args.deficitKw !== undefined) gridStore.setDeficitKw(args.deficitKw);
      if (args.zeroDiesel !== undefined) gridStore.toggleZeroDiesel(args.zeroDiesel);
      return {
        ok: true,
        mode: morphBridge.getSnapshot().mode,
        cityId: gridStore.getState().cityId,
        deficitKw: gridStore.getState().deficitKw,
        zeroDiesel: gridStore.getState().zeroDiesel,
      };
    },
    runPreview(args) {
      if (args.deficitKw !== undefined) gridStore.setDeficitKw(args.deficitKw);
      if (args.zeroDiesel !== undefined) gridStore.toggleZeroDiesel(args.zeroDiesel);
      return gridStore.runKeylessParetoPreview();
    },
    async commitSettlement(args) {
      if (args.peakHour !== undefined) gridStore.selectPeakHour(args.peakHour);
      if (args.deficitKw !== undefined) gridStore.setDeficitKw(args.deficitKw);
      if (args.zeroDiesel !== undefined) gridStore.toggleZeroDiesel(args.zeroDiesel);
      const clearing = gridStore.getState().clearing ?? gridStore.runKeylessParetoPreview();
      if (!clearing.ok) {
        return { ok: false, reason: clearing.reason, field: clearing.field };
      }
      const { receipt, verification } = await finalizeSettlement(
        clearing.cleared,
        gridStore.getState().selectedPeakHour ?? 17,
      );
      return {
        ok: true,
        receipt,
        verified: verification.valid,
        sly_data: {
          clearing_receipt_id: receipt.receiptId,
          clearing_hash_sha256: receipt.payloadHashSha256,
          sealed_audit_digest: receipt.auditDigestSha256.slice(0, 16),
        },
      };
    },
  });

  return {
    /**
     * Request user browser confirmation (P4) before committing keyless workbench settlement.
     * @param {(proposal: ClearingCandidate) => Promise<boolean>} confirmHandler
     * @returns {Promise<SettlementOutcome>}
     */
    async requestSettlement(confirmHandler) {
      const clearing = gridStore.getState().clearing ?? gridStore.runKeylessParetoPreview();
      if (!clearing.ok) {
        return { status: "failed", receipt: null, reason: clearing.reason };
      }
      let approved = false;
      try {
        approved = Boolean(await confirmHandler(clearing.cleared));
      } catch {
        approved = false;
      }
      if (!approved) {
        return { status: "cancelled", receipt: null, reason: "Visitor declined dispatch settlement confirmation." };
      }
      const { receipt, verification } = await finalizeSettlement(
        clearing.cleared,
        gridStore.getState().selectedPeakHour ?? 17,
      );
      return { status: "succeeded", receipt, verification };
    },

    /**
     * Re-verify the active settlement receipt cryptographically via Web Crypto.
     * @returns {Promise<ReceiptVerification>}
     */
    async verifyCurrentReceipt() {
      const receipt = gridStore.getState().receipt;
      if (!receipt) {
        return {
          valid: false,
          payloadHashMatches: false,
          signatureValid: false,
          keyFingerprint: "",
          reason: "No confirmed settlement receipt is active.",
        };
      }
      const verification = await verifyDispatchReceipt(receipt, cryptoImpl);
      gridStore.setReceipt(receipt, verification);
      return verification;
    },

    /**
     * Boot Cognizant's patched WWAW 0.3 browser runtime and attach P4/P5 modal hooks & sly_data auditing.
     * @param {string} rootSelector
     * @param {{
     *   originUrl?: string,
     *   sandboxWorkerUrl?: string,
     *   bootImpl?: (sel: string, opts: Record<string, unknown>) => Promise<{ engine: Record<string, unknown>, trace?: { subscribe?: (cb: (ev: Record<string, unknown>) => void) => () => void } }>,
     *   onActionConfirm: (items: unknown[]) => Promise<boolean>,
     *   onConsent: (req: ConsentRequest) => Promise<"allow" | "always" | "decline">,
     * }} hooks
     */
    async bootAgentRuntime(rootSelector, hooks) {
      const originUrl = hooks.originUrl ?? (typeof globalThis.location !== "undefined" ? new URL("./", globalThis.location.href).href : "http://127.0.0.1:4101/");
      const sandboxWorkerUrl = hooks.sandboxWorkerUrl ?? new URL("runtime/sandbox-worker.js", originUrl).href;
      let bootFn = hooks.bootImpl;
      if (!bootFn) {
        // Widened string prevents tsc --checkJs from crawling verbatim vendored runtime JS while assemble-sites.mjs still rewrites this path to ../runtime/index.js
        /** @type {string} */
        const runtimePath = "../../../vendor/wwaw-runtime/index.js";
        const runtimeMod = await import(runtimePath);
        bootFn = runtimeMod.boot;
      }
      if (typeof bootFn !== "function") {
        throw new Error("WWAW runtime boot function unavailable.");
      }
      const booted = await bootFn(rootSelector, { originUrl, sandboxWorkerUrl });
      const engine = booted.engine;

      engine.onActionConfirm = async (/** @type {unknown[]} */ items) => {
        try {
          return Boolean(await hooks.onActionConfirm(items));
        } catch {
          return false;
        }
      };

      engine.onConsent = async (/** @type {ConsentRequest} */ req) => {
        const audit = auditBoundary({
          direction: "outbound",
          targetOrigin: String(req?.origin ?? "unknown-peer"),
          payload: { preview: String(req?.preview ?? "").slice(0, 140), network: req?.network ?? "" },
          allowedFields: ["preview", "network"],
        });
        gridStore.recordAuditEntry(audit);
        try {
          const choice = await hooks.onConsent(req);
          return choice === "allow" || choice === "always" ? choice : "decline";
        } catch {
          return "decline";
        }
      };

      if (booted.trace && typeof booted.trace.subscribe === "function") {
        booted.trace.subscribe((ev) => {
          if (ev && typeof ev === "object" && ev.cruse) {
            morphBridge.ingestRuntimeCruse(ev.cruse);
          }
        });
      }

      return booted;
    },
  };
}
