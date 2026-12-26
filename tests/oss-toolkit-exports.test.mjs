import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as toolkit from "../packages/wwaw-adaptive-arbiter/index.js";

test("barrel exports all wwaw-morph and wwaw-sealed-arbiter symbols", () => {
  const expected = [
    "MORPH_MODES",
    "inferMorphMode",
    "normalizeCrusePayload",
    "createMorphController",
    "DIESEL_KG_CO2_PER_KWH",
    "PRIVATE_FIELD_REGISTRY",
    "PRIVACY_DISCLOSURE_TEXT",
    "clearSealedBids",
    "auditBoundary",
    "canonicalStringify",
    "sha256Hex",
    "createReceiptKeyPair",
    "signDispatchReceipt",
    "verifyDispatchReceipt",
  ];
  for (const name of expected) {
    assert.ok(name in toolkit, `Missing barrel export: ${name}`);
  }
});

test("index.d.ts declares matching public symbols with zero any casts", () => {
  const dts = fs.readFileSync("packages/wwaw-adaptive-arbiter/index.d.ts", "utf8");
  assert.match(dts, /export declare function createMorphController/);
  assert.match(dts, /export declare function clearSealedBids/);
  assert.match(dts, /export declare function auditBoundary/);
  assert.match(dts, /export declare function verifyDispatchReceipt/);
  assert.equal(/\bas any\b/.test(dts), false);
});

test("end-to-end barrel flow morphs, clears Pareto split, audits sly_data, and verifies receipt", async () => {
  const morph = toolkit.createMorphController();
  morph.recordSignal({ selectedPeakHour: 17, deficitKw: 130, zeroDiesel: true });
  assert.equal(morph.getSnapshot().mode, toolkit.MORPH_MODES.NEGOTIATE);

  const clearing = toolkit.clearSealedBids({
    deficitKw: 130,
    buyerCeilingCentsKwh: 24,
    zeroDiesel: true,
    offers: [
      { originId: "solar", providerName: "Suncrest", assetType: "solar_battery", availableKw: 80, askCentsKwh: 16, carbonKgPerKwh: 0.02 },
      { originId: "ev", providerName: "Metro EV", assetType: "v2g_fleet", availableKw: 70, askCentsKwh: 20, carbonKgPerKwh: 0.06 },
    ],
  });
  assert.equal(clearing.ok, true);
  assert.ok(clearing.cleared);

  const audit = toolkit.auditBoundary({
    direction: "outbound",
    targetOrigin: "https://wattmesh-solar.pages.dev",
    payload: { deficitKw: 130, zeroDiesel: true },
    allowedFields: ["deficitKw", "zeroDiesel"],
  });
  assert.equal(audit.leakCount, 0);

  const kp = await toolkit.createReceiptKeyPair();
  const receipt = await toolkit.signDispatchReceipt({ settlement: clearing.cleared, auditSummary: { leakCount: audit.leakCount }, keyPair: kp });
  const check = await toolkit.verifyDispatchReceipt(receipt);
  assert.equal(check.valid, true);
});
