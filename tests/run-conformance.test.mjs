import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  CONFORMANCE_FILES,
  ensureConformanceSuite,
  runSiteConformance,
} from "../scripts/run-conformance.mjs";
import { startLocalMesh } from "../scripts/serve-mesh.mjs";

test("ensureConformanceSuite caches Cognizant check_site.mjs and links local vendored runtime", async () => {
  assert.equal(CONFORMANCE_FILES.length, 32);
  const checkPath = await ensureConformanceSuite(".cache/agentic-web");
  assert.ok(fs.existsSync(checkPath));
  assert.ok(fs.existsSync(path.join(".cache/agentic-web/skills/agentify-website/runtime/hocon.js")));
  assert.ok(fs.existsSync(path.join(".cache/agentic-web/skills/agentify-website/runtime/remote.js")));
});

test("runSiteConformance --files-only reports filesPassed === true on local WattMesh Dispatch origin", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    const res = await runSiteConformance({
      url: `${mesh.origins.dispatch}/`,
      filesOnly: true,
    });
    assert.equal(res.filesPassed, true, `check_site --files-only failed:\n${res.stdout}\n${res.stderr}`);
    assert.equal(
      /** @type {{ page?: { not_run?: string } }} */ (res.reportJson)?.page?.not_run,
      "files-only",
    );
  } finally {
    await mesh.close();
  }
});

test("runSiteConformance passes local browser check with scriptedOnly: true on WattMesh Dispatch origin", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    const res = await runSiteConformance({
      url: `${mesh.origins.dispatch}/`,
      localSite: true,
      scriptedOnly: true,
    });
    assert.equal(typeof res.platform, "string");
    assert.equal(typeof res.exitCode, "number");
    assert.equal(typeof res.windowsFallbackRecommended, "boolean");
    assert.equal(res.exitCode, 0, `check_site --local-site --scripted-only failed:\n${res.stdout}\n${res.stderr}`);
    assert.equal(res.passed, true, `check_site --local-site --scripted-only failed:\n${res.stdout}\n${res.stderr}`);
    assert.equal(res.filesPassed, true);
  } finally {
    await mesh.close();
  }
});
