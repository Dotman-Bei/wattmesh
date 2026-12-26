import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("all 3 peer index.html pages use shared Spade tokens, corner-notched capability cards, and light-DOM #agent-app", () => {
  const specs = [
    { path: "sites/solar-coop/index.html", net: "suncrest_solar_coop", action: "get_solar_supply_offer" },
    { path: "sites/ev-fleet/index.html", net: "metro_ev_fleet", action: "get_v2g_discharge_offer" },
    { path: "sites/arbiter/index.html", net: "cleargrid_arbiter", action: "evaluate_sealed_clearing" },
  ];
  for (const s of specs) {
    const html = fs.readFileSync(s.path, "utf8");
    assert.match(html, /<link rel="agent-manifest" href="\/agent-manifest\.json">/);
    assert.match(html, /<link rel="stylesheet" href="\.\/tokens\.css">/);
    assert.match(html, /class="wm-ribbon"/);
    assert.match(html, /class="wm-notch-card wm-peer-card"/);
    assert.match(html, /id="agent-app"/);
    assert.match(html, /data-ns-slot="header"/);
    assert.match(html, /data-ns-slot="chat"/);
    assert.match(html, /data-ns-slot="agents"/);
    assert.match(html, /data-ns-slot="settings"/);
    assert.ok(html.includes(s.net), `${s.path} missing network name ${s.net}`);
    assert.ok(html.includes(s.action), `${s.path} missing action name ${s.action}`);
    assert.equal(/\bSpade\b/i.test(html), false);
  }
});
