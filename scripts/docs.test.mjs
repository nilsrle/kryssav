import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { posix } from "node:path";

// Bruk faktisk skrivemåte også på Windows. Publiserte filer og pakker er utenfor dokumentasjonen.
function inventory(dir = ".") {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "node_modules", "_site", ".temp"].includes(entry.name)) continue;
    const path = posix.join(dir, entry.name);
    files.push(path);
    if (entry.isDirectory() && !entry.isSymbolicLink()) files.push(...inventory(path));
  }
  return files;
}

function headings(markdown) {
  const ids = new Set();
  for (const [, title] of markdown.matchAll(/^#{1,6} +(.+)$/gm)) {
    const base = title.trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replaceAll(" ", "-");
    let id = base;
    for (let i = 1; ids.has(id); i++) id = base + "-" + i;
    ids.add(id);
  }
  return ids;
}

function brokenLinks(files, read) {
  const docs = new Map();
  const errors = [];
  for (const path of files) {
    if (!path.endsWith(".md")) continue;
    const content = read(path).replace(/^```[^]*?^```\s*$/gm, "");
    docs.set(path, { content, anchors: headings(content) });
  }
  for (const [path, doc] of docs) {
    for (const [, inline, reference] of doc.content.matchAll(/\]\(([^)\s]+)\)|^\[[^\]]+\]:\s+(\S+)/gm)) {
      const url = inline || reference;
      if (!url || /^(?:[a-z]+:|\/\/)/i.test(url)) continue;
      const [file, anchor] = url.split("#");
      const target = file ? posix.join(posix.dirname(path), decodeURIComponent(file.split("?")[0])).replace(/\/$/, "") : path;
      if (!files.has(target) || (anchor && docs.has(target) && !docs.get(target).anchors.has(decodeURIComponent(anchor)))) {
        errors.push(path + " → " + url);
      }
    }
  }
  return errors;
}

test("Alle Markdown-filer har gyldige lokale lenker og overskriftsankre", () => {
  const errors = brokenLinks(new Set(inventory()), path => readFileSync(path, "utf8"));
  assert.deepEqual(errors, []);
});

test("Lenkekontrollen skiller mellom overskrifter, brutte filer og eksterne adresser", () => {
  const pages = new Map([
    ["README.md", "[OK](docs/bruk.md#første-uke) [Feil](docs/bruk.md#savnet) [Ekstern](https://example.com)"],
    ["docs/bruk.md", "# Første uke\n[Tilbake](../README.md)\n[ref]: ../borte.md"],
  ]);
  assert.deepEqual(brokenLinks(new Set(pages.keys()), path => pages.get(path)), [
    "README.md → docs/bruk.md#savnet", "docs/bruk.md → ../borte.md",
  ]);
});
