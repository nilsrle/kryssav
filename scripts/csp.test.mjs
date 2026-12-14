// Sikkerhetsreglene for siden (SEC-09, SEC-14) og festede actions (CI-03). Testene feiler når en endring
// ville gjort at CSP-en stopper appen, eller at en action kan byttes ut uten at koden endres.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const index = read("index.html");
const privacy = read("personvern.html");

function policy(html) {
  const match = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  assert.ok(match, "siden mangler CSP");
  return Object.fromEntries(match[1].split(";").map((part) => part.trim().split(/\s+/)).map(([name, ...values]) => [name, values]));
}

test("CSP-hashen i index.html passer importkartet", () => {
  const map = index.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1];
  const hash = createHash("sha256").update(map).digest("base64");
  assert.ok(
    policy(index)["script-src"].includes(`'sha256-${hash}'`),
    `Importkartet er endret. Bytt hashen i script-src i index.html til 'sha256-${hash}'`,
  );
});

test("CSP står før alt den skal gjelde for", () => {
  for (const html of [index, privacy]) {
    const csp = html.indexOf('http-equiv="Content-Security-Policy"');
    const first = html.search(/<script|<link rel="stylesheet"|<link rel="modulepreload"|<style/);
    assert.ok(csp > 0 && csp < first, "CSP-en må stå før skript og stilark");
  }
});

test("CSP-en slipper til Supabase fra config.js og Turnstile, og ikke noe mer", () => {
  const rules = policy(index);
  const url = read("js/config.js").match(/supabaseUrl:\s*"([^"]*)"/)[1];
  if (url) {
    const host = new URL(url).host;
    assert.ok(rules["connect-src"].includes(`https://${host}`), `connect-src mangler https://${host}`);
    assert.ok(rules["connect-src"].includes(`wss://${host}`), `connect-src mangler wss://${host} (sanntid)`);
  }
  assert.ok(!rules["connect-src"].includes("https://ntfy.sh"), "ntfy er fjernet fra 1.29.0");
  assert.ok(rules["script-src"].includes("https://challenges.cloudflare.com"));
  assert.deepEqual(rules["frame-src"], ["https://challenges.cloudflare.com"]);
  assert.deepEqual(rules["default-src"], ["'self'"]);
  assert.deepEqual(rules["style-src"], ["'self'"]);
  assert.deepEqual(rules["object-src"], ["'none'"]);
  assert.deepEqual(rules["base-uri"], ["'none'"]);
  for (const values of Object.values(rules)) {
    assert.ok(!values.includes("'unsafe-inline'") && !values.includes("'unsafe-eval'") && !values.includes("*"));
  }
});

test("personvern.html har CSP uten skript", () => {
  assert.deepEqual(policy(privacy)["script-src"], ["'none'"]);
  assert.doesNotMatch(privacy, /<script/);
});

// style-src 'self' stopper style="" i HTML, og script-src stopper onclick="" og skript i siden.
test("ingen stil, hendelser eller skript i HTML-en", () => {
  const files = ["index.html", "personvern.html", ...readdirSync(new URL("../js/", import.meta.url))
    .filter((name) => name.endsWith(".js") && !name.endsWith(".test.js") && name !== "config.js")
    .map((name) => `js/${name}`)];
  for (const file of files) {
    const source = read(file);
    assert.doesNotMatch(source, /\sstyle\s*=\s*["'`$]/, `${file} har style="". Bruk en klasse i css/app.css.`);
    assert.doesNotMatch(source, /\son[a-z]+\s*=\s*["'`]/, `${file} har en hendelse i HTML-en. Bruk data-action.`);
  }
  const inline = [...index.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>/g)].map((match) => match[1].trim());
  assert.deepEqual(inline, ['type="importmap"'], "index.html kan bare ha importkartet som skript i siden");
});

test("alle actions er festet til en commit, og Dependabot holder dem oppdatert", () => {
  const dir = new URL("../.github/workflows/", import.meta.url);
  for (const name of readdirSync(dir)) {
    const source = readFileSync(new URL(name, dir), "utf8");
    for (const [, action] of source.matchAll(/uses:\s*(\S+)/g)) {
      assert.match(action, /^[\w.-]+\/[\w.-]+(\/[\w./-]+)?@[0-9a-f]{40}$/, `${name}: ${action} er ikke festet til en commit`);
    }
    for (const line of source.split("\n").filter((item) => /uses:/.test(item))) {
      assert.match(line, /# v\d/, `${name}: skriv versjonen som kommentar etter SHA-en`);
    }
  }
  const dependabot = read(".github/dependabot.yml");
  assert.match(dependabot, /package-ecosystem: github-actions/);
});
