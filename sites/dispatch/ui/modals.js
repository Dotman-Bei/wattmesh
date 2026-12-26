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
 *   peerOrigin?: string,
 *   peerLabel?: string,
 *   requestText?: string,
 * }} ConsentRequestInput
 * @typedef {(proposalOrItems: SettlementSummaryInput | unknown[]) => Promise<boolean>} ActionConfirmHandler
 * @typedef {(req: ConsentRequestInput) => Promise<"allow" | "always" | "decline">} ConsentModalHandler
 */

/**
 * Helper to create a text-bearing element safely (Trusted-Types safe, DOM APIs only).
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
      const origin = String(req?.origin ?? req?.peerOrigin ?? "unknown-peer");
      const network = String(req?.network ?? req?.peerLabel ?? "peer_network");
      const rawPreview = String(req?.preview ?? req?.requestText ?? "Request public sealed supply quote.");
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
