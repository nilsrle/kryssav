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
    await login.locator('.role-choice [data-step="' + step + '"]').click();
    await login.getByRole("heading", { name: "Logg inn som " + role }).waitFor();
    assert.equal(await login.evaluate(() => document.activeElement?.tagName), "H1");
  }
  await login.goto(origin);
  // Eksempeluken på forsiden: bare godkjente oppgaver teller, og tilstanden er isolert fra localStorage.
  const storageBefore = await login.evaluate(() => JSON.stringify(localStorage));
  assert.equal(await login.locator(".sample-money").textContent(), "120 av 160 kr");
  await login.locator('[data-action="sample-task"][data-id="klaer"]').click();
  assert.equal(await login.locator(".sample-money").textContent(), "120 av 160 kr");
  await login.getByText("Venter på godkjenning").first().waitFor();
  await login.locator('[data-action="sample-role"][data-role="parent"]').click();
  await login.locator('[data-action="sample-task"][data-id="klaer"]').click();
  assert.equal(await login.locator(".sample-money").textContent(), "160 av 160 kr");
  assert.equal(await login.evaluate(() => JSON.stringify(localStorage)), storageBefore);
  await login.locator('[data-action="scroll-about"]').click();
  assert.equal(await login.evaluate(() => document.activeElement?.id), "about-title");

  // Foreldreinnlogging: tom e-post gir feilmelding og ugyldig-markering, tilbake flytter fokus til h1.
  await login.locator(".landing-cta").click();
  await login.getByRole("heading", { name: "Logg inn som forelder" }).waitFor();
  await login.locator('#login-email').focus();
  await login.keyboard.press("Enter");
  await login.locator('#login-email-error').waitFor({ state: "visible" });
  await login.locator('.login-back').click();
  await login.locator(".login-start").waitFor();
  assert.equal(await login.evaluate(() => document.activeElement?.tagName), "H1");

  await login.locator('[data-action="try-demo"]').click();
  await login.getByText("Prøvemodus", { exact: true }).waitFor();
  await login.locator('[data-action="exit-demo"]').click();
  await login.locator('[data-action="try-demo"]').waitFor();
  await login.context().close();

  // Barneinngang med codeLogin: true (Vis kode til en voksen, Jeg har fått en kode, Logg inn med e-post).
  const childLogin = await browser.newPage({ ...mobile, serviceWorkers: "block" });
  childLogin.on("pageerror", error => errors.push(error.message));
  childLogin.setDefaultTimeout(5000);
  await childLogin.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname !== "/js/config.js") return route.continue();
    return route.fulfill({ contentType: "text/javascript",
      body: 'window.KRYSSAV_CONFIG = {supabaseUrl:"https://test.supabase.co",supabaseAnonKey:"demo",codeLogin:true};' });
  });
  await childLogin.goto(origin);
  await childLogin.locator('.role-choice [data-step="child"]').click();
  await childLogin.getByRole("heading", { name: "Hei! Er du klar?" }).waitFor();
  await childLogin.locator(".child-code-details > summary").click();
  await childLogin.locator('[data-form="join-code"] input[name="code"]').waitFor({ state: "visible" });
  await childLogin.locator('[data-step="child-email"]').click();
  await childLogin.getByRole("heading", { name: "Logg inn som barn" }).waitFor();
  await childLogin.locator(".login-back").click();
  await childLogin.getByRole("heading", { name: "Hei! Er du klar?" }).waitFor();
  await childLogin.context().close();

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

  // Eksempel fyller bare utkastet. Beløpet velges av barnet.
  await click('[data-tab="oppdrag"]');
  await click('[data-action="mission-example"]');
  const proposal = page.locator('[data-form="propose-mission"]');
  assert.equal(await proposal.locator('[name="title"]').inputValue(), "Vask sykkelen");
  assert.equal(await proposal.locator('[name="price"]').inputValue(), "");
  await click('[data-tab="oppgaver"]');
  await click('[data-tab="oppdrag"]');
  assert.match(await proposal.locator('[name="solution"]').inputValue(), /såpe og vann/);

  const cap = '[data-action="dress-item"][data-id="cap"]';
  await click('[data-tab="meg"]');
  await click('[data-action="dress-open"]');
  await page.getByText(/\d+ av \d+ plagg åpnet/).waitFor();
  assert.ok(await page.locator('.garments button.locked').count() > 0, "Garderoben markerer låste plagg");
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
  assert.equal(await page.locator(".starter-card").count(), 0);
  assert.equal(await page.locator(".starter-more").count(), 1);
  // Engangsoppgave fra forelder («Ekstrajobb denne uken», 1.70.0) lagt ut felles fra Oversikt.
  await click('[data-tab="oversikt"]');
  await click('[data-action="new-one-off"]');
  const oneOffForm = page.locator('[data-form="add-one-off"]');
  await oneOffForm.waitFor();
  await oneOffForm.locator('[name="title"]').fill("Klipp plenen");
  await oneOffForm.locator('[name="amount"]').fill("60");
  await oneOffForm.locator('input[name="who"][value=""]').check();
  await oneOffForm.locator('[type="submit"]').click();
  await page.getByText(/«Klipp plenen»/).waitFor();
  await click('[data-role="child"]');
  const extraRow = page.locator(".chore", { hasText: "Klipp plenen" });
  await extraRow.waitFor();
  assert.match(await extraRow.innerText(), /Ekstrajobb · Felles/);
  await extraRow.locator(".check").click();
  await click('[data-action="submit-week"]');
  await click('[data-role="parent"]');
  await click('[data-tab="godkjenning"]');
  assert.match(await page.locator('[data-form="approve"]').innerText(), /Klipp plenen[\s\S]*Ekstrajobb/);
  // Hurtigvalg for takk og direkte betalingskort rett etter godkjenning (1.75.0).
  const thanksChip = page.locator('[data-action="thanks-chip"][data-text="Kjempebra jobbet!"]');
  await click(".thanks-field summary");
  await thanksChip.click();
  assert.equal(await thanksChip.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator('[data-form="approve"] textarea[name="thanks"]').inputValue(), "Kjempebra jobbet!");
  await page.locator('[data-form="approve"] [type="submit"]').click();
  await page.getByText(/Godkjent/).waitFor();
  await page.locator(".approve-pay-card", { hasText: "Klar til utbetaling" }).waitFor();
  assert.equal(await page.locator('.approve-pay-card [data-action="open-vipps"]').count(), 1);
  assert.equal(await page.locator('.approve-pay-card [data-action="mark-paid"]').count(), 1);
  // Fleksible sparemål (1.72.0) og kompakt sparemål-stripe på Oppgaver (1.75.0).
  await click('[data-role="child"]');
  const closeAfterExtra = page.locator('[data-action="close-celebrate"]');
  if (await closeAfterExtra.isVisible()) await closeAfterExtra.click();
  await click('[data-tab="meg"]');
  await click(".goal-new summary");
  const goalForm = page.locator('[data-form="set-goal"]');
  await goalForm.locator('[name="title"]').fill("Sparkesykkel");
  await goalForm.locator('[name="target"]').fill("700");
  await goalForm.locator('[name="startKr"]').fill("400");
  await goalForm.locator('[type="submit"]').click();
  await page.locator(".goal", { hasText: "Sparkesykkel" }).waitFor();
  assert.match(await page.locator(".goal").first().innerText(), /400 kr spart fra før/);
  await click('[data-tab="oppgaver"]');
  const strip = page.locator(".goal-strip", { hasText: "Sparkesykkel" });
  await strip.waitFor();
  assert.match(await strip.innerText(), /40 kr igjen/);
  await strip.click();
  await page.locator("#sparemal", { hasText: "Sparkesykkel" }).waitFor();
  await click(".goal-edit summary");
  const editGoal = page.locator('[data-form="set-goal"]');
  await editGoal.locator('[name="startKr"]').fill("500");
  await editGoal.locator('[type="submit"]').click();
  await page.locator(".goal-celebrate", { hasText: "Hurra! Målet er nådd!" }).waitFor();
  await click('[data-action="end-goal"][data-reached="1"]');
  await page.locator(".goal-history summary", { hasText: "Nådde sparemål (1)" }).waitFor();
  await page.reload();
  await click('[data-tab="meg"]');
  await page.locator(".goal-history summary", { hasText: "Nådde sparemål (1)" }).waitFor();
  // Spontan bonus og betaleroppsummering under Penger (1.73.0).
  await click('[data-role="parent"]');
  await click('[data-tab="penger"]');
  await click('[data-action="new-bonus"]');
  const bonusForm = page.locator('[data-form="give-bonus"]');
  await bonusForm.waitFor();
  await bonusForm.locator('[name="reason"]').fill("Hjalp til med middagen");
  await bonusForm.locator('[name="amount"]').fill("35");
  await bonusForm.locator('[name="thanks"]').fill("Tusen takk!");
  await bonusForm.locator('[type="submit"]').click();
  await page.getByText(/Bonus på 35 kr/).waitFor();
  await page.locator(".payer-summary", { hasText: "Fordeling mellom voksne" }).waitFor();
  await page.reload();
  await click('[data-tab="penger"]');
  await page.locator(".payer-summary", { hasText: "Fordeling mellom voksne" }).waitFor();
  // Nytt barn med hurtigvalg for ukeplan og oppgavepakke direkte i skjemaet (1.75.0).
  await click('[data-tab="mer"]');
  await click('[data-action="more-page"][data-page="familien"]');
  await click('[data-action="new-child"]');
  const leoForm = page.locator('[data-form="save-child"]');
  await leoForm.locator('[name="name"]').fill("Leo");
  await leoForm.locator('[data-pack-age]').selectOption("8");
  await leoForm.getByText("Forslag for 8–10 år").waitFor();
  await leoForm.locator("summary", { hasText: "Ukeplan" }).click();
  await leoForm.locator('[data-action="plan-preset"][data-cycle="14"]').click();
  assert.match(await leoForm.locator('[data-child-summary="plan"]').innerText(), /Annenhver uke/);
  await leoForm.locator('[type="submit"]').click();
  await page.getByText(/Leo er lagt til med forslag for 8–10 år/).waitFor();
  await click('[data-tab="oppgaver"]');
  assert.equal(await page.locator('.starter-card').count(), 0);
  // «Se forslag etter alder» for barn som allerede har oppgaver (1.79.0): eksisterende oppgaver og bonus er huket bort på forhånd.
  const morePack = page.locator('.starter-more');
  await morePack.locator('summary').click();
  await morePack.locator('[data-pack-age]').selectOption("11");
  await morePack.getByText("Forslag for 11–13 år").waitFor();
  assert.equal(await morePack.locator('input[name="packBonus"]').isChecked(), false, "Eksisterende ukebonus røres ikke som standard");
  assert.ok(await morePack.locator('.pack-existing').count() > 0, "Eksisterende oppgaver/plikter markeres som allerede på listen");
  await morePack.locator('input[name="packChore"]:checked').evaluateAll((els) => {
    for (let i = 1; i < els.length; i++) els[i].click();
  });
  await morePack.locator('input[name="packDuty"]:checked').evaluateAll((els) => {
    for (const el of els) el.click();
  });
  await morePack.locator('[data-pack-submit]').click();
  await page.getByText(/La til forslag for 11–13 år til Leo/).waitFor();
  // Alderstilpasset barnevisning (1.76.0): bytt til enkel visning uten fugl og tilbake igjen.
  await click('[data-role="child"]');
  const closeBeforeSimple = page.locator('[data-action="close-celebrate"]');
  if (await closeBeforeSimple.isVisible()) await closeBeforeSimple.click();
  await click('[data-tab="meg"]');
  await click('[data-action="settings"]');
  await click('[data-action="bird-hidden"][data-hidden="1"]');
  await page.locator(".streak-card", { hasText: "Ukeoversikt" }).waitFor();
  assert.equal(await page.locator(".bird-card").count(), 0);
  await click('[data-tab="oppgaver"]');
  assert.equal(await page.locator(".top .bird").count(), 0);
  await click('[data-tab="meg"]');
  await click('[data-action="settings"]');
  await click('[data-action="bird-hidden"][data-hidden="0"]');
  await page.locator(".bird-card", { hasText: "Fuglen min" }).waitFor();
  // Delt enhet / barne-modus på forelderens enhet (1.77.0): forelder åpner for Leo, barnet huker av og sender inn, forelder går tilbake med bekreftelse.
  await click('[data-role="parent"]');
  await click('[data-tab="oversikt"]');
  await page.locator('.home-child', { hasText: "Leo" }).locator('[data-action="shared-child"]').click();
  await page.locator(".shared-bar", { hasText: "Leo" }).waitFor();
  await page.locator(".duty .check").first().click();
  assert.equal(await page.locator(".duty .check").first().getAttribute("aria-pressed"), "true");
  await click('[data-tab="meg"]');
  assert.equal(await page.locator(".settings").count(), 0);
  page.once("dialog", dialog => /Gå tilbake til foreldervisning/.test(dialog.message()) ? dialog.accept() : dialog.dismiss());
  await click('[data-action="exit-shared-child"]');
  await page.locator(".overview").waitFor();
  assert.deepEqual(errors, []);
  console.log("OK – rollevalg, sjekkliste, innsending, godkjenning, betaling, antrekk, oppgavepakker, ekstrajobb, sparemål, bonus, hurtigvalg, enkel visning og delt enhet etter oppdatering og frakoblet omstart.");
} finally {
  await browser.close();
  server.close();
}
