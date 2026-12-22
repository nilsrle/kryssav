import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve } from "node:path";
import { chromium } from "playwright-core";
import { buildSite } from "./build-site.mjs";

const out = mkdtempSync(resolve(tmpdir(), "kryssav-browser-"));
const files = new Map();
try {
  for (const path of buildSite(process.cwd(), out)) files.set("/" + path, readFileSync(resolve(out, path)));
} finally {
  rmSync(out, { recursive: true, force: true });
}
// Bare testserveren bruker prøvemodus. Produksjonsfilene forblir urørt.
files.set("/js/config.js", "window.KRYSSAV_CONFIG = {};");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const server = createServer((req, res) => {
  const path = req.url.split("?")[0].replace(/^\/$/, "/index.html");
  if (!files.has(path)) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": types[extname(path)] || "application/octet-stream" }).end(files.get(path));
});

const browser = await chromium.launch({ channel: "chrome" });
try {
  await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
  const origin = "http://127.0.0.1:" + server.address().port;
  const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  const errors = [];
  const login = await browser.newPage({ ...mobile, serviceWorkers: "block" });
  login.on("pageerror", error => errors.push(error.message));
  login.setDefaultTimeout(5000);
  await login.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname !== "/js/config.js") return route.continue();
    return route.fulfill({ contentType: "text/javascript",
      body: 'window.KRYSSAV_CONFIG = {supabaseUrl:"https://test.supabase.co",supabaseAnonKey:"demo"};' });
  });
  for (const [step, role] of [["adult", "forelder"], ["child", "barn"]]) {
    await login.goto(origin);
    await login.locator('[data-step="' + step + '"]').click();
    await login.getByRole("heading", { name: "Logg inn som " + role }).waitFor();
  }
  await login.context().close();

  // Start med et annet cachenavn. Bytt til den faktiske workeren etter lagring.
  const worker = files.get("/sw.js");
  const version = worker.toString().match(/const CACHE = "(kryssav-v\d+)"/)[1];
  files.set("/sw.js", worker.toString().replace(version, "kryssav-v0"));
  const page = await browser.newPage(mobile);
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => errors.push(error.message));
  const click = selector => page.locator(selector).first().click();
  await page.clock.setFixedTime(new Date("2026-12-02T12:00:00Z"));
  await page.goto(origin + "/?dato=2026-12-02");
  await page.getByText("Prøvemodus", { exact: true }).waitFor();
  await click('[data-role="child"]');

  const cap = '[data-action="dress-item"][data-id="cap"]';
  await click('[data-tab="meg"]');
  await click('[data-action="dress-open"]');
  await click('[data-action="dress-slot"][data-id="head"]');
  await click(cap);
  await click('[data-action="dress-save"]');
  await click('[data-tab="oppgaver"]');

  await page.getByRole("button", { name: /Vask badet oppe.*Vis sjekkliste/ }).click();
  for (let i = 0; i < 3; i++) await click('[data-action="criterion"][aria-pressed="false"]');
  await click('[data-action="submit-week"]');
  await click('[data-action="confirm-week"]');
  await click('[data-role="parent"]');
  await click('[data-tab="godkjenning"]');
  await click('[data-form="approve"] button[type="submit"]');
  await click('[data-tab="penger"]');
  page.once("dialog", dialog => /Registrere at .* har betalt/.test(dialog.message()) ? dialog.accept() : dialog.dismiss());
  await click('[data-action="mark-paid"]');
  await page.getByText(/er registrert som betalt/).waitFor();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  assert.ok(await page.evaluate(() => caches.has("kryssav-v0")));
  files.set("/sw.js", worker);
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
  });
  await page.waitForFunction(async name => await caches.has(name) && !(await caches.has("kryssav-v0")), version);
  await page.getByText(/er registrert som betalt/).waitFor();
  await page.context().setOffline(true);
  await page.reload();
  await click('[data-role="parent"]');
  await click('[data-tab="penger"]');
  await page.getByText(/Nils har betalt/).waitFor();
  assert.match(await page.locator("body").innerText(), /Betalt hittil\s+80\s+kr/);
  assert.equal(await page.locator('[data-action="mark-paid"]').count(), 0);
  await click('[data-role="child"]');
  const close = page.locator('[data-action="close-celebrate"]');
  if (await close.isVisible()) await close.click();
  await click('[data-tab="meg"]');
  await click('[data-action="dress-open"]');
  await click('[data-action="dress-slot"][data-id="head"]');
  assert.equal(await page.locator(cap).getAttribute("aria-pressed"), "true");
  assert.deepEqual(errors, []);
  console.log("OK – rollevalg, sjekkliste, innsending, godkjenning, betaling og antrekk etter oppdatering og frakoblet omstart.");
} finally {
  await browser.close();
  server.close();
}
