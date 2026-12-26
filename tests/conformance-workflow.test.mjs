import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("conformance workflow targets ubuntu-latest with Node 22 and Chromium", () => {
  const yml = fs.readFileSync(".github/workflows/conformance.yml", "utf8");
  assert.match(yml, /runs-on:\s*ubuntu-latest/);
  assert.match(yml, /node-version:\s*["']?22["']?/);
  assert.match(yml, /chromium|google-chrome/i);
});

test("conformance workflow runs typecheck, unit tests, and 4-origin check_site suite", () => {
  const yml = fs.readFileSync(".github/workflows/conformance.yml", "utf8");
  assert.match(yml, /npm run typecheck/);
  assert.match(yml, /npm test/);
  assert.match(yml, /mesh-conformance-e2e\.test\.mjs/);
});

test("conformance workflow never embeds literal API keys", () => {
  const yml = fs.readFileSync(".github/workflows/conformance.yml", "utf8");
  assert.equal(/(otk_|sk-[A-Za-z0-9]|AIza)/.test(yml), false);
});
