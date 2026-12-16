import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { prepareAssets } from "./assets.mjs";
import { buildSite } from "./build-site.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

test("publiserte filer, importkart, CSP og hurtigbuffer har samme versjon", () => {
  assert.deepEqual(prepareAssets().changed, [], "Kjør npm run assets og ta med de oppdaterte filene");
});

test("bare endringer i publiserte filer gir ny versjon, og gjentatt kjøring er stabil", t => {
  const dir = mkdtempSync(join(tmpdir(), "kryssav-assets-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  buildSite(root, dir);
  const initial = prepareAssets(dir);
  writeFileSync(join(dir, "README.md"), "Lokal dokumentasjon");
  assert.equal(prepareAssets(dir).version, initial.version);
  for (const file of ["js/logic.js", "css/app.css", "icons/icon-192.png", "personvern.html", "sw.js"]) {
    const before = prepareAssets(dir);
    appendFileSync(join(dir, file), "\n");
    const after = prepareAssets(dir);
    assert.notEqual(after.version, before.version, file);
    assert.equal(after.changed.length, 3);
    for (const name of after.changed) writeFileSync(join(dir, name), after.output[name]);
    assert.deepEqual(prepareAssets(dir).changed, []);
  }
  writeFileSync(join(dir, "index.html"), "<html></html>");
  assert.throws(() => prepareAssets(dir), /Forventet ett treff/);
});
