import test from "node:test";
import assert from "node:assert/strict";
import { startLocalMesh } from "../scripts/serve-mesh.mjs";
import { runSiteConformance } from "../scripts/run-conformance.mjs";

test("all 4 assembled local origins pass Cognizant check_site.mjs --files-only with 0 errors", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    for (const key of ["dispatch", "solarCoop", "evFleet", "arbiter"]) {
      const res = await runSiteConformance({ url: `${mesh.origins[key]}/`, filesOnly: true });
      assert.equal(res.filesPassed, true, `${key} failed --files-only:\n${res.stdout}\n${res.stderr}`);
    }
  } finally {
    await mesh.close();
  }
});

test("primary dispatch origin passes local browser page check with scriptedOnly: true", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    const res = await runSiteConformance({
      url: `${mesh.origins.dispatch}/`,
      localSite: true,
      scriptedOnly: true,
    });
    assert.equal(res.exitCode, 0, `dispatch page check failed:\n${res.stdout}\n${res.stderr}`);
    assert.equal(res.passed, true, `dispatch page check failed:\n${res.stdout}\n${res.stderr}`);
  } finally {
    await mesh.close();
  }
});

test("solar-coop and ev-fleet peer origins pass local browser check with scriptedOnly: true", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    for (const key of ["solarCoop", "evFleet"]) {
      const res = await runSiteConformance({
        url: `${mesh.origins[key]}/`,
        localSite: true,
        scriptedOnly: true,
      });
      assert.equal(res.exitCode, 0, `${key} page check failed:\n${res.stdout}\n${res.stderr}`);
      assert.equal(res.passed, true, `${key} page check failed:\n${res.stdout}\n${res.stderr}`);
    }
  } finally {
    await mesh.close();
  }
});

test("arbiter origin passes local browser check with live local MCP server bound and scriptedOnly: true", async () => {
  const mesh = await startLocalMesh({ ephemeralPorts: true });
  try {
    const res = await runSiteConformance({
      url: `${mesh.origins.arbiter}/`,
      localSite: true,
      scriptedOnly: true,
    });
    assert.equal(res.exitCode, 0, `arbiter page check failed:\n${res.stdout}\n${res.stderr}`);
    assert.equal(res.passed, true, `arbiter page check failed:\n${res.stdout}\n${res.stderr}`);
  } finally {
    await mesh.close();
  }
});
