import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("root package.json declares ESM, Node >=22, and local typescript + @types/node + wrangler devDependencies", () => {
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  assert.equal(pkg.type, "module");
  assert.equal(pkg.engines?.node, ">=22.0.0");
  assert.ok(pkg.devDependencies?.typescript, "typescript must be a local devDependency");
  assert.ok(pkg.devDependencies?.["@types/node"], "@types/node must be a local devDependency for checkJs");
  assert.ok(pkg.devDependencies?.wrangler, "wrangler must be a local devDependency");
});

test("tsconfig.json enables strict mode, checkJs, allowJs, and excludes vendor/dist", () => {
  const cfg = JSON.parse(fs.readFileSync("tsconfig.json", "utf8"));
  assert.equal(cfg.compilerOptions?.strict, true);
  assert.equal(cfg.compilerOptions?.checkJs, true);
  assert.equal(cfg.compilerOptions?.allowJs, true);
  assert.equal(cfg.compilerOptions?.noEmit, true);
  assert.ok(Array.isArray(cfg.exclude) && cfg.exclude.includes("vendor"));
});

test("packages/wwaw-adaptive-arbiter declares zero runtime deps and Apache-2.0 LICENSE", () => {
  const pkg = JSON.parse(fs.readFileSync("packages/wwaw-adaptive-arbiter/package.json", "utf8"));
  assert.equal(pkg.name, "wwaw-adaptive-arbiter");
  assert.equal(pkg.license, "Apache-2.0");
  assert.equal(pkg.type, "module");
  assert.deepEqual(pkg.dependencies ?? {}, {});
  const lic = fs.readFileSync("packages/wwaw-adaptive-arbiter/LICENSE", "utf8");
  assert.match(lic, /Apache License/);
  assert.match(lic, /Version 2\.0/);
});
