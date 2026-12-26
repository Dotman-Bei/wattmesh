import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("dispatch index.html implements full Spade landing anatomy + light-DOM #agent-app + live workbench mount", () => {
  const html = fs.readFileSync("sites/dispatch/index.html", "utf8");
  assert.match(html, /<link rel="agent-manifest" href="\/agent-manifest\.json">/);
  assert.match(html, /<link rel="stylesheet" href="\.\/tokens\.css">/);
  assert.match(html, /<link rel="stylesheet" href="\.\/styles\.css">/);
  assert.match(html, /class="wm-ribbon"/);
  assert.match(html, /class="wm-ruler-stage"/);
  assert.match(html, /class="wm-forest-slab/);
  assert.match(html, /id="microgrid-workbench"/);
  assert.match(html, /id="agent-app"/);
  assert.match(html, /data-ns-slot="header"/);
  assert.match(html, /data-ns-slot="chat"/);
  assert.match(html, /data-ns-slot="agents"/);
  assert.match(html, /data-ns-slot="settings"/);
  assert.match(html, /href="\.\/console\.html"/);
  assert.match(html, /mountWattMeshWorkbench/);
});

test("dispatch console.html mounts dedicated full-viewport workbench and light-DOM #agent-app sharing Spade tokens", () => {
  const html = fs.readFileSync("sites/dispatch/console.html", "utf8");
  assert.match(html, /<link rel="agent-manifest" href="\/agent-manifest\.json">/);
  assert.match(html, /<link rel="stylesheet" href="\.\/tokens\.css">/);
  assert.match(html, /<link rel="stylesheet" href="\.\/styles\.css">/);
  assert.match(html, /id="microgrid-workbench"/);
  assert.match(html, /id="agent-app"/);
  assert.match(html, /href="\.\/index\.html"/);
  assert.match(html, /mountWattMeshWorkbench/);
});

test("dispatch HTML pages use Cognizant reference driver mode, keep safe Analyze Peak Window button, and contain zero reference brand leakage", () => {
  for (const file of ["sites/dispatch/index.html", "sites/dispatch/console.html"]) {
    const html = fs.readFileSync(file, "utf8");
    assert.equal(html.includes('data-agent-check="start"'), false, `${file} must not emit data-agent-check="start"`);
    assert.match(html, /id="btn-analyze-peak"[^>]*>Analyze Peak Window<\/button>/);
    assert.equal(/id="btn-analyze-peak"[^>]*>(?:[^<]*)(sign in|log in|connect with|pay|buy|checkout|delete|remove)/i.test(html), false);
    assert.equal(/\bSpade\b/i.test(html), false, `Found reference brand name in ${file}`);
  }
});
