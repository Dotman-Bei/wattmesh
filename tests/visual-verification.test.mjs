import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { CAPTURE_SPECS, captureBuiltScreenshots } from "../scripts/verify-ui-visuals.mjs";

test("captureBuiltScreenshots renders all desktop and mobile pages of the assembled 4-origin mesh into docs/design/build/", async () => {
  const outDir = "docs/design/build";
  const files = await captureBuiltScreenshots({ outDir });
  assert.equal(files.length, CAPTURE_SPECS.length);
  for (const filePath of files) {
    assert.ok(fs.existsSync(filePath), `Missing screenshot ${filePath}`);
    const buf = fs.readFileSync(filePath);
    assert.ok(buf.length >= 8000, `Screenshot ${filePath} looks blank (${buf.length} bytes)`);
    assert.deepEqual([...buf.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47], `${path.basename(filePath)} is not a valid PNG`);
  }
});
