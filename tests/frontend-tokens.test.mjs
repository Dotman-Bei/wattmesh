import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { assembleSites } from "../scripts/assemble-sites.mjs";

test("sites/shared/tokens.css defines exact observed Spade hex tokens and typography stacks", () => {
  const css = fs.readFileSync("sites/shared/tokens.css", "utf8");
  for (const hex of ["#FFFFFF", "#F4FAED", "#18280E", "#090F05", "#B2EB76", "#3F7308", "#4A5B38", "#C9753D", "#F2DFAC", "#333109"]) {
    assert.ok(css.includes(hex), `Missing observed Spade hex ${hex} in tokens.css`);
  }
  assert.match(css, /DM Sans/);
  assert.match(css, /IBM Plex Mono/);
  assert.match(css, /prefers-reduced-motion/);
});

test("sites/shared/tokens.css defines monitor, negotiate, and settled data-wwaw-mode morph custom properties", () => {
  const css = fs.readFileSync("sites/shared/tokens.css", "utf8");
  assert.match(css, /\[data-wwaw-mode="monitor"\]/);
  assert.match(css, /\[data-wwaw-mode="negotiate"\]/);
  assert.match(css, /\[data-wwaw-mode="settled"\]/);
  assert.match(css, /\.wm-forest-slab/);
  assert.match(css, /\.wm-notch-card/);
  assert.match(css, /\.wm-ruler-stage/);
});

test("sites/shared/theme.json declares Spade deep forest primary and assembleSites injects tokens + theme across all 4 origins", async () => {
  const theme = JSON.parse(fs.readFileSync("sites/shared/theme.json", "utf8"));
  assert.equal(theme.primary, "#18280E");

  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "wattmesh-tokens-"));
  const summary = await assembleSites({ mode: "local", outDir });
  assert.equal(summary.usedFallbackTokens, false);
  for (const site of ["dispatch", "solar-coop", "ev-fleet", "arbiter"]) {
    const copied = fs.readFileSync(path.join(outDir, site, "tokens.css"), "utf8");
    assert.ok(copied.includes("#F4FAED"), `Missing Spade tokens in dist/${site}/tokens.css`);
    const manifest = JSON.parse(fs.readFileSync(path.join(outDir, site, "agent-manifest.json"), "utf8"));
    assert.equal(manifest.theme?.primary, "#18280E");
  }
});
