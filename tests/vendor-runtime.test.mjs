import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PINNED_COMMIT, RUNTIME_FILES } from "../scripts/fetch-cognizant-runtime.mjs";

test("RUNTIME_FILES lists all 39 pinned Cognizant WWAW runtime files", () => {
  assert.equal(PINNED_COMMIT, "2775370b561495317472a1edaf879d1dbf28f353");
  assert.equal(RUNTIME_FILES.length, 39);
});

test("all 39 vendored Cognizant runtime files exist and are non-empty", () => {
  for (const rel of RUNTIME_FILES) {
    const full = `vendor/wwaw-runtime/${rel}`;
    assert.ok(fs.existsSync(full), `Missing vendored runtime file: ${full}`);
    assert.ok(fs.statSync(full).size > 0, `Empty vendored runtime file: ${full}`);
  }
});

test("vendored index.js exports boot and runner.js includes Cognizant website_* patch", () => {
  const idx = fs.readFileSync("vendor/wwaw-runtime/index.js", "utf8");
  const runner = fs.readFileSync("vendor/wwaw-runtime/runner.js", "utf8");
  assert.match(idx, /export async function boot/);
  assert.match(runner, /website_/);
});
