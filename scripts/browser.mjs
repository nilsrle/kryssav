import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { testSite } from "./browser-site.mjs";

const { server, files } = testSite();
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
  await login.goto(origin);
  await login.locator('[data-action="try-demo"]').click();
  await login.getByText("Prøvemodus", { exact: true }).waitFor();
  await login.locator('[data-action="exit-demo"]').click();
  await login.locator('[data-action="try-demo"]').waitFor();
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
  const closeSent = page.locator('[data-action="close-celebrate"]');
  if (await closeSent.isVisible()) await closeSent.click();
  await click('[data-role="parent"]');
  await click('[data-tab="godkjenning"]');
  await click('[data-form="approve"] button[type="submit"]');
  await click('[data-role="child"]');
  if (await closeSent.isVisible()) await closeSent.click();
  await page.getByRole("button", { name: /Vask og rydd skogangen.*Vis sjekkliste/ }).click();
  for (let i = 0; i < 2; i++) await click('[data-action="criterion"][aria-pressed="false"]');
  await click('[data-action="submit-week"]');
  if (await closeSent.isVisible()) await closeSent.click();
  await click('[data-role="parent"]');
  await click('[data-tab="godkjenning"]');
  await page.getByText(/samlet 150\s*kr for uken/).waitFor();
  await click('[data-form="approve"] button[type="submit"]');
  await click('[data-tab="penger"]');
  assert.equal(await page.locator('[data-action="mark-paid"]').count(), 1);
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
  assert.match(await page.locator("body").innerText(), /Betalt hittil\s+150\s+kr/);
  assert.equal(await page.locator('[data-action="mark-paid"]').count(), 0);
  await click('[data-role="child"]');
  const close = page.locator('[data-action="close-celebrate"]');
  if (await close.isVisible()) await close.click();
  await click('[data-tab="meg"]');
  await click('[data-action="dress-open"]');
  await click('[data-action="dress-slot"][data-id="head"]');
  assert.equal(await page.locator(cap).getAttribute("aria-pressed"), "true");
  await click('[data-action="dress-cancel"]');
  await click('[data-role="parent"]');
  await click('[data-tab="oppgaver"]');
  await click('[data-action="edit-chore"]');
  const form = page.locator('[data-form="save-chore"]');
  const amount = form.locator('[name="amount"]');
  const submit = form.locator('[type="submit"]');
  assert.ok(await submit.isDisabled());
  const initial = await amount.inputValue();
  await amount.fill("125");
  assert.ok(await submit.isEnabled());
  assert.match(await form.locator("output").innerText(), /125/);
  await amount.fill(initial);
  assert.ok(await submit.isDisabled());
  await click('[data-action="close-screen"]');
  await click('[data-tab="mer"]');
  await click('[data-action="more-page"][data-page="familien"]');
  await click('[data-action="new-child"]');
  const childForm = page.locator('[data-form="save-child"]');
  await childForm.locator('[name="name"]').fill("Maja");
  await childForm.locator('[type="submit"]').click();
  await click('[data-tab="oppgaver"]');
  await click('[data-action="pick-child"]:has-text("Maja")');
  const packForm = page.locator('[data-form="apply-starter-pack"]');
  await packForm.waitFor();
  await packForm.locator('[data-pack-age]').selectOption("11");
  await packForm.getByText("Forslag for 11–13 år").waitFor();
  assert.match(await packForm.locator('[data-pack-summary]').innerText(), /130\s*kr\/uke/);
  await packForm.locator('input[name="packChore"][value="bad"]').uncheck();
  assert.match(await packForm.locator('[data-pack-summary]').innerText(), /95\s*kr\/uke/);
  await packForm.locator('[data-pack-submit]').click();
  await page.getByText(/La til forslag for 11–13 år/).waitFor();
  assert.equal(await packForm.count(), 0);
  assert.deepEqual(errors, []);
  console.log("OK – rollevalg, sjekkliste, innsending, godkjenning, betaling, antrekk og aldersbaserte oppgavepakker etter oppdatering og frakoblet omstart.");
} finally {
  await browser.close();
  server.close();
}
