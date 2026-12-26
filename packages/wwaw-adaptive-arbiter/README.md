<!-- readme-schema: R8-minimal v1 -->
# wwaw-adaptive-arbiter

Zero-dependency browser ES modules for WWAW Spec §7 adaptive UI morphing, sealed-bid Pareto clearing, `sly_data` boundary auditing, and Web Crypto receipts.

## Demo

See the root [WattMesh README](../../README.md#demo) for the live 4-origin deployment URLs and `< 2:00` browser demo video showcasing `wwaw-morph.js` and `wwaw-sealed-arbiter.js` in production.

## What it does

Open Agentic Web (WWAW MVP Profile 0.3) sites often remain static chat widgets because builders lack lightweight, browser-native primitives for Spec §7 adaptive interfaces and deterministic multi-party arbitration. `wwaw-adaptive-arbiter` packages two standalone zero-dependency ES modules (`wwaw-morph.js` and `wwaw-sealed-arbiter.js`) that drop directly into any static WWAW site with zero bundler and zero runtime dependencies. It translates implied user context and CRUSE payloads into Trusted-Types-safe DOM morphs, clears sealed multi-objective Pareto bids deterministically, audits cross-origin payloads against `sly_data` private compartments, and signs/verifies Web Crypto ECDSA P-256 + SHA-256 settlement receipts.

## Quickstart

```js
import {
  createMorphController,
  clearSealedBids,
  auditBoundary,
  createReceiptKeyPair,
  signDispatchReceipt,
  verifyDispatchReceipt,
} from "./packages/wwaw-adaptive-arbiter/index.js";

const morph = createMorphController();
morph.recordSignal({ selectedPeakHour: 17, deficitKw: 142, zeroDiesel: true });

const result = clearSealedBids({
  deficitKw: 142,
  buyerCeilingCentsKwh: 24,
  zeroDiesel: true,
  offers: [
    { originId: "suncrest_solar_coop", providerName: "Suncrest Solar Co-op", assetType: "solar_battery", availableKw: 95, askCentsKwh: 16.5, carbonKgPerKwh: 0.02 },
    { originId: "metro_ev_fleet", providerName: "Metro EV Fleet Depot", assetType: "v2g_fleet", availableKw: 85, askCentsKwh: 21.0, carbonKgPerKwh: 0.06 },
  ],
});

const audit = auditBoundary({
  direction: "outbound",
  targetOrigin: "https://wattmesh-solar.pages.dev",
  payload: { deficitKw: 142, zeroDiesel: true },
  allowedFields: ["deficitKw", "zeroDiesel"],
});

const keyPair = await createReceiptKeyPair();
const receipt = await signDispatchReceipt({
  settlement: result.cleared,
  auditSummary: { leakCount: audit.leakCount },
  keyPair,
});
const verified = await verifyDispatchReceipt(receipt);
console.log(verified.valid, result.cleared.label);
```

Run unit tests from the repository root:

```powershell
node --test --test-reporter=tap tests/wwaw-morph.test.mjs tests/wwaw-sealed-arbiter.test.mjs tests/oss-toolkit-exports.test.mjs
```

## Built at Open Agentic Web Challenge

- **Event:** Open Agentic Web Challenge (Cognizant AI Labs, Nov 2026 – Jan 2027)
- **Target:** Unified Main Competition (1st Place Overall) — reusable community open-source deliverable supporting Stage 2 **Potential Impact**
- **Built during the event:** Both modules (`wwaw-morph.js`, `wwaw-sealed-arbiter.js`), strict `index.d.ts` declarations, and the full Node v22 test suite were authored from scratch for WattMesh during the competition window.

## How it works

### `wwaw-morph.js` (Spec §7 Adaptive UI & CRUSE)
- `inferMorphMode(signals)` maps implied user interaction (`selectedPeakHour`, `deficitKw`, `zeroDiesel`, `activeCruseCount`, `hasSettledReceipt`) to `"monitor"`, `"negotiate"`, or `"settled"`.
- `normalizeCrusePayload(payload)` validates WWAW CRUSE v1 components, clamps charts to ≤ 8 series and ≤ 120 labels, and strips unsafe tags/attributes.
- `createMorphController().bindRoot(el)` updates `data-wwaw-mode`, `data-wwaw-panels`, `data-wwaw-reason`, and `aria-live` attributes only — 100% Trusted-Types safe with zero `innerHTML` writes.

### `wwaw-sealed-arbiter.js` (Pareto Clearing, `sly_data` Audit & Receipts)
- `clearSealedBids(input)` computes the exact non-dominated Pareto frontier across cost (`¢/kWh`), avoided diesel emissions (`0.625 kg CO₂/kWh`), and asset utilization fairness, accepting either public sealed offer envelopes (over MCP/LLM) or browser-local buyer ceiling bounds.
- `auditBoundary(input)` inspects outbound and inbound payloads for accidental disclosure of private `sly_data` field names (`max_clearing_cents_kwh`, `critical_feeder_id`, `utility_budget_cap_usd`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`).
- **Privacy scope:** Under WWAW MVP 0.3, peer agent networks execute client-side inside the visitor's browser. Private fields (`max_clearing_cents_kwh`, `critical_feeder_id`, `member_reserve_cents_kwh`, `route_schedule_ids`, `min_soc_floor_pct`) are enforced as protocol-level `sly_data` compartments—never serialized into cross-origin bridge returns, peer request prompts, published manifests, or `to_upstream`/`from_downstream` allow-lists, and never exposed to LLM model contexts. This is protocol-enforced agent isolation, not server-side TEE/MPC secrecy against a visitor inspecting their own browser DevTools.
- `createReceiptKeyPair()`, `signDispatchReceipt()`, and `verifyDispatchReceipt()` use standard Web Crypto (`crypto.subtle`) SHA-256 canonical digests and ECDSA P-256 signatures.

## License

Licensed under the **Apache License, Version 2.0** — see [LICENSE](./LICENSE).
