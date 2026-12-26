import test from "node:test";
import assert from "node:assert/strict";
import {
  DIESEL_KG_CO2_PER_KWH,
  PRIVATE_FIELD_REGISTRY,
  PRIVACY_DISCLOSURE_TEXT,
  clearSealedBids,
  auditBoundary,
  canonicalStringify,
  sha256Hex,
  createReceiptKeyPair,
  signDispatchReceipt,
  verifyDispatchReceipt,
} from "../packages/wwaw-adaptive-arbiter/wwaw-sealed-arbiter.js";

const SAMPLE_OFFERS = [
  {
    originId: "suncrest_solar_coop",
    providerName: "Suncrest Solar Co-op",
    assetType: "solar_battery",
    availableKw: 95,
    askCentsKwh: 16.5,
    reserveCentsKwh: 14.0,
    carbonKgPerKwh: 0.02,
    reserveCommitmentSha256: "a".repeat(64),
  },
  {
    originId: "metro_ev_fleet",
    providerName: "Metro EV Fleet Depot",
    assetType: "v2g_fleet",
    availableKw: 85,
    askCentsKwh: 21.0,
    reserveCentsKwh: 18.5,
    carbonKgPerKwh: 0.06,
    reserveCommitmentSha256: "b".repeat(64),
  },
];

test("clearSealedBids refuses invalid deficitKw without throwing", () => {
  const res = clearSealedBids({ deficitKw: -10, offers: SAMPLE_OFFERS });
  assert.equal(res.ok, false);
  assert.equal(res.field, "deficitKw");
});

test("clearSealedBids produces non-dominated Pareto frontier and bounded clearing price", () => {
  const res = clearSealedBids({
    deficitKw: 142,
    buyerCeilingCentsKwh: 24,
    zeroDiesel: true,
    weights: { costWeight: 0.4, carbonWeight: 0.4, fairnessWeight: 0.2 },
    offers: SAMPLE_OFFERS,
  });
  assert.equal(res.ok, true);
  assert.ok(res.cleared);
  assert.equal(res.cleared.dieselKw, 0);
  assert.equal(res.cleared.solarKw + res.cleared.v2gKw, 142);
  assert.ok(res.cleared.clearingCentsKwh >= 18.5 && res.cleared.clearingCentsKwh <= 24);
  assert.ok(res.cleared.co2AvoidedKg > 80);
  assert.ok(res.frontier.length >= 2);
  // Never leak raw reserveCentsKwh or buyerCeilingCentsKwh in cleared summary
  assert.equal("buyerCeilingCentsKwh" in res.cleared, false);
  assert.equal("reserveCentsKwh" in res.cleared, false);
  assert.equal(res.cruseChart.kind, "chart");
  assert.equal(res.cruseChart.series.length, 2);
});

test("clearSealedBids works on public sealed envelopes without optional reserveCentsKwh or buyerCeilingCentsKwh", () => {
  const publicOffers = SAMPLE_OFFERS.map(({ reserveCentsKwh: _r, ...pub }) => pub);
  const res = clearSealedBids({
    deficitKw: 120,
    policyMaxCentsKwh: 30,
    zeroDiesel: true,
    offers: publicOffers,
  });
  assert.equal(res.ok, true);
  assert.ok(res.cleared);
  assert.equal(res.cleared.dieselKw, 0);
  assert.ok(res.cleared.clearingCentsKwh <= 30);
});

test("clearSealedBids respects local buyer ceiling by rejecting offers above ceiling", () => {
  const res = clearSealedBids({
    deficitKw: 140,
    buyerCeilingCentsKwh: 17,
    zeroDiesel: false,
    offers: SAMPLE_OFFERS,
  });
  assert.equal(res.ok, true);
  assert.ok(res.cleared);
  assert.equal(res.cleared.v2gKw, 0);
  assert.equal(res.cleared.solarKw, 95);
  assert.equal(res.cleared.dieselKw, 45);
});

test("auditBoundary passes clean payloads and flags leaked private sly_data fields", () => {
  const clean = auditBoundary({
    direction: "outbound",
    targetOrigin: "https://wattmesh-solar.pages.dev",
    payload: { peakHour: 17, deficitKw: 142, request: "Quote solar battery discharge for 17:00 peak." },
    allowedFields: ["peakHour", "deficitKw", "request"],
    privateFields: PRIVATE_FIELD_REGISTRY,
  });
  assert.equal(clean.ok, true);
  assert.equal(clean.leakCount, 0);
  assert.equal(clean.disclosure, PRIVACY_DISCLOSURE_TEXT);

  const leaky = auditBoundary({
    direction: "outbound",
    targetOrigin: "https://wattmesh-solar.pages.dev",
    payload: { request: "Ceiling is max_clearing_cents_kwh=24", member_reserve_cents_kwh: 14 },
    allowedFields: ["request"],
    privateFields: PRIVATE_FIELD_REGISTRY,
  });
  assert.equal(leaky.ok, false);
  assert.equal(leaky.leakCount, 2);
  assert.ok(leaky.leakedFields.includes("max_clearing_cents_kwh"));
  assert.ok(leaky.leakedFields.includes("member_reserve_cents_kwh"));
});

test("canonicalStringify and sha256Hex produce order-independent deterministic digests", async () => {
  const a = canonicalStringify({ b: 2, a: { y: 1, x: 0 } });
  const b = canonicalStringify({ a: { x: 0, y: 1 }, b: 2 });
  assert.equal(a, b);
  const h1 = await sha256Hex(a);
  const h2 = await sha256Hex(b);
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);
});

test("ECDSA P-256 dispatch receipt signs, verifies, and detects payload tampering", async () => {
  const keyPair = await createReceiptKeyPair();
  const cleared = clearSealedBids({ deficitKw: 142, buyerCeilingCentsKwh: 24, zeroDiesel: true, offers: SAMPLE_OFFERS }).cleared;
  assert.ok(cleared);
  const receipt = await signDispatchReceipt({
    settlement: cleared,
    auditSummary: { totalChecks: 3, leakCount: 0 },
    keyPair,
  });
  assert.equal(receipt.algorithm, "ECDSA-P256-SHA256");
  const verified = await verifyDispatchReceipt(receipt);
  assert.equal(verified.valid, true);
  assert.equal(verified.payloadHashMatches, true);
  assert.equal(verified.signatureValid, true);

  const tampered = {
    ...receipt,
    settlement: { ...receipt.settlement, clearedKw: 999 },
  };
  const badVerify = await verifyDispatchReceipt(tampered);
  assert.equal(badVerify.valid, false);
  assert.equal(badVerify.payloadHashMatches, false);
});

test("PRIVACY_DISCLOSURE_TEXT explicitly states protocol-enforced compartments rather than TEE/MPC secrecy", () => {
  assert.equal(DIESEL_KG_CO2_PER_KWH, 0.625);
  assert.match(PRIVACY_DISCLOSURE_TEXT, /protocol-level `sly_data` compartments/);
  assert.match(PRIVACY_DISCLOSURE_TEXT, /not server-side TEE\/MPC secrecy/);
});
