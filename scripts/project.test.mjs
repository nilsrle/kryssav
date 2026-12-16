import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { projectStatus } from "./project.mjs";
import { verify } from "./verify-production.mjs";

test("prosjektstatus følger utgaven, skjemaet, cachen og planen", () => {
  assert.equal(readFileSync("docs/status.md", "utf8"), projectStatus(), "Kjør npm run status:write");
});

test("startfil og sentrale veivisere peker på eksisterende filer", () => {
  for (const file of ["AGENTS.md", "docs/status.md", "docs/kodekart.md", "docs/publisering.md", "docs/prosjektplan.md"]) {
    for (const [, path] of readFileSync(file, "utf8").matchAll(/\]\(([^)#]+)/g)) {
      if (!path.startsWith("https://")) assert.ok(existsSync(join(dirname(file), path)), file + " → " + path);
    }
  }
});

const files = new Map([["index.html", Buffer.from("side")], ["sw.js", Buffer.from("kode")], ["ikon", Buffer.from([255,0])]]);
const good = path => files.get(path || "index.html");

test("produksjonskontrollen prøver bare avvik på nytt", async () => {
  const calls = [];
  await verify(files, path => {
    calls.push(path);
    if (path === "sw.js" && calls.length <= 3) return Buffer.from("gammel");
    return good(path);
  }, [0]);
  assert.deepEqual(calls, ["", "index.html", "sw.js", "ikon", "sw.js"]);
});

test("kontrollen avviser manglende bygg, feil forside, HTTP-feil og endret binærfil", async () => {
  await assert.rejects(verify(new Map(), good, []), /Ufullstendig/);
  await assert.rejects(verify(files, path => {
    if (path === "sw.js") throw new Error("404");
    return path === "index.html" ? good(path) : Buffer.from([255,1]);
  }, []), error => ["/,", "/sw.js", "/ikon"].every(name => error.message.includes(name)));
});
