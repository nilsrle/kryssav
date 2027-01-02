import assert from "node:assert/strict";
import test from "node:test";
import { addDays, addOneOffChore, approveMission, approvePending, blankState as freshState, childrenOf, counterMission, giveBonus, instanceSort, markPaid, materialize, pickChore, proposeMission, rejectMission, sendBack, setGoal, setPause, submitWeek, toggleCriterion, toggleDuty, toggleInstance, withdrawMission } from "./logic.js";
import { ADD_WAYS, HISTORY_SHOWN, MORE_PAGES, childSummaries, createAppView, earnedBoxes, escapeHtml, initialSampleWeek, inviteMessage, onboardingSteps, planText, renderApp, renderFramed, resendLabel, sampleWeekSummary, starterPackPreviewMarkup, toggleSampleTask, weekLine } from "./render.js";
import { packForAge } from "./starter-packs.js";

// Testene bruker en fast, oppdiktet ukeplan, så datoene i testene ikke avhenger av når de kjøres.
// Prøvemodus starter i dag med én uke om gangen (DEMO-01).
const TEST_PLAN = { anchorDate: "2026-11-27", cycleDays: 14, stayDays: 7 };
const blankState = () => {
  const state = freshState();
  state.children = state.children.map((child) => ({ ...child, ...TEST_PLAN }));
  return state;
};

// Fritekst fra databasen kan inneholde hva som helst en forelder eller et barn har skrevet.
// Alt skal vises som tekst, aldri som HTML (TEST-01). EVIL prøver å bryte ut av både tekst og attributter.
const EVIL = `"><img src=x onerror=alert(1)>'<script>alert(2)</script>`;
const DAY = "2026-12-15";

function evilState() {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const week = state.instances.filter((item) => item.periodId === period.id);
  toggleInstance(state, week[0].id);
  toggleInstance(state, week[1].id);
  assert.equal(submitWeek(state, period.id, DAY).ok, true);
  assert.equal(approvePending(state, period.id, DAY, `${DAY}T18:00:00Z`, "Takk").ok, true);
  // Én oppgave venter på godkjenning, med punkter og en beskjed fra forrige gang.
  Object.assign(week[2], { status: "pending", checked: true, submittedOn: DAY });
  const proposed = proposeMission(state, "fugl", { title: "Rydd boden", problem: "Rotete", solution: "Sortere", priceKr: 50 });
  assert.equal(proposed.ok, true);

  state.familyName = EVIL;
  for (const child of childrenOf(state)) Object.assign(child, { name: EVIL });
  for (const adult of state.adults) Object.assign(adult, { name: EVIL });
  for (const chore of state.chores) {
    Object.assign(chore, { title: EVIL, instructions: EVIL, doneCriteria: [EVIL], instructionImage: "javascript:alert(3)" });
  }
  state.chores[0].choiceGroup = EVIL;
  for (const duty of state.duties) duty.title = EVIL;
  for (const instance of state.instances) {
    Object.assign(instance, {
      title: EVIL,
      instructions: EVIL,
      doneCriteria: [EVIL],
      criteriaDone: [EVIL],
      reviewNote: EVIL,
      instructionImage: "javascript:alert(3)",
    });
  }
  for (const payout of state.payouts) {
    payout.thanks = EVIL;
    payout.detail = payout.detail.map((item) => ({ ...item, title: EVIL }));
  }
  for (const mission of state.missions) Object.assign(mission, { title: EVIL, problem: EVIL, solution: EVIL, parentNote: EVIL });
  state.allowedEmails = [{ email: EVIL, role: "parent", displayName: EVIL, childId: null }];
  assert.equal(setGoal(state, "fugl", { title: "Sykkel", targetKr: 500 }, `${DAY}T08:00:00Z`).ok, true);
  state.goals[0].title = EVIL;
  period.feedback = EVIL;
  return { state, period, week };
}

function viewModel(state, overrides = {}) {
  return {
    mode: "cloud",
    role: "parent",
    today: DAY,
    state,
    child: childrenOf(state)[0],
    children: childrenOf(state),
    tab: "oppgaver",
    screen: null,
    notice: EVIL,
    error: EVIL,
    dbWarning: EVIL,
    reminderRanAt: EVIL,
    celebrate: null,
    preview: false,
    expandedId: null,
    reorder: false,
    helpOpen: new Set(),
    authView: "app",
    email: EVIL,
    memberName: EVIL,
    codeSent: true,
    pendingEmail: EVIL,
    missionDraft: { title: EVIL, problem: EVIL, solution: EVIL, priceKr: EVIL },
    install: { standalone: false, canPrompt: false, apple: true },
    ...overrides,
  };
}

// Bryter teksten ut av et attributt eller blir HTML, står <img src=x eller <script rått i svaret.
function assertSafe(html, label) {
  assert.ok(!html.includes("<img src=x"), `${label}: <img> fra teksten ble HTML`);
  assert.ok(!html.includes("<script"), `${label}: <script> fra teksten ble HTML`);
  assert.ok(!/(src|href)="\s*javascript:/i.test(html), `${label}: javascript:-adresse i src eller href`);
}

test("escapeHtml gjør alle de fem tegnene om til tekst", () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(0), "0");
});

test("fritekst blir tekst på alle skjermene til barnet", () => {
  const { state, week } = evilState();
  for (const tab of ["oppgaver", "oppdrag", "meg"]) {
    const html = renderApp(viewModel(state, { role: "child", tab, expandedId: week[3].id }));
    assertSafe(html, `barn, ${tab}`);
    assert.ok(html.includes(escapeHtml(EVIL)), `barn, ${tab}: teksten vises`);
    if (tab === "meg") assert.ok(html.includes("Tidligere uker og betalinger") && html.includes(`«${escapeHtml(EVIL)}»`), "takken står i historikken");
  }
  const celebrate = renderApp(viewModel(state, { role: "child", celebrate: { title: EVIL, text: EVIL, quote: EVIL } }));
  assertSafe(celebrate, "feiringen");
});

test("fritekst blir tekst på alle skjermene til forelderen", () => {
  const { state } = evilState();
  for (const tab of ["oversikt", "oppgaver", "godkjenning", "penger", "uker", "mer"]) {
    const html = renderApp(viewModel(state, { tab, helpOpen: new Set(["week-rules", "bonus", "streak"]) }));
    assertSafe(html, `forelder, ${tab}`);
    assert.ok(html.includes(escapeHtml(EVIL)), `forelder, ${tab}: teksten vises`);
  }
  const [chore] = state.chores;
  for (const screen of [
    { type: "chore", chore },
    { type: "duty", duty: state.duties[0] },
    { type: "child", child: childrenOf(state)[0] },
  ]) {
    assertSafe(renderApp(viewModel(state, { screen })), `skjema ${screen.type}`);
  }
  assertSafe(renderApp(viewModel(state, { preview: true })), "forhåndsvisning");
});

test("«Til utbetaling» har «Kopier beløp» og «Åpne Vipps» og viser hvor lenge en utbetaling har ventet", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const week = state.instances.filter((item) => item.periodId === period.id);
  toggleInstance(state, week[0].id);
  submitWeek(state, period.id, DAY);
  approvePending(state, period.id, DAY, "2026-12-10T12:00:00Z");
  const html = renderApp(viewModel(state, { tab: "penger", notice: "", error: "", dbWarning: "" }));
  const kr = state.payouts[0].amountKr;
  assert.ok(html.includes(`data-action="copy-amount" data-amount="${kr}"`));
  assert.ok(html.includes(`data-action="open-vipps" data-amount="${kr}"`));
  assert.ok(html.includes("Ubetalt i 5 dager"));
  const next = renderApp(viewModel(state, { tab: "penger", today: "2026-12-11", notice: "", error: "", dbWarning: "" }));
  assert.ok(next.includes("Ubetalt i 1 dag<"));
  const fresh = renderApp(viewModel(state, { tab: "penger", today: "2026-12-10", notice: "", error: "", dbWarning: "" }));
  assert.ok(!fresh.includes("Ubetalt i"));
});

test("foreldrene kan laste ned og se hva appen lagrer, og barnet ser hva appen vet", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const parent = renderApp(viewModel(state, { tab: "mer", morePage: "konto", notice: "", error: "", dbWarning: "" }));
  assert.ok(parent.includes('data-action="export-data"'));
  assert.ok(parent.includes('data-action="export-payouts"'));
  assert.ok(parent.includes("Hva appen lagrer"));
  assert.ok(parent.includes("For voksne og barn som har slått på varsler: adressen telefonen får varsler på"), "Varsler på telefonen står i listen (1.30.0, barna fra 1.31.0)");
  const child = renderApp(viewModel(state, { role: "child", tab: "meg", notice: "", error: "", dbWarning: "" }));
  assert.ok(child.includes("Dette vet appen om meg"));
  assert.ok(child.includes("Har du slått på varsler: adressen telefonen din får varsler på."), "Barnet ser at adressen lagres (1.31.0)");
  assert.ok(!child.includes('data-action="export-data"'));
});

test("foreldrene ser under Varsler når påminnelsen kjørte sist (OPS-03)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { tab: "mer", morePage: "varsler", notice: "", error: "", dbWarning: "" };
  const ran = renderApp(viewModel(state, { ...quiet, reminderRanAt: "2026-12-05T13:08:00Z" }));
  assert.ok(ran.includes("Påminnelsen kjørte sist 5. desember kl. 14.08."));
  for (const unknown of [null, "", "tull"]) {
    assert.ok(!renderApp(viewModel(state, { ...quiet, reminderRanAt: unknown })).includes("Påminnelsen kjørte sist"));
  }
});

test("innlogging og avvist konto viser e-post og feil som tekst", () => {
  const { state } = evilState();
  assertSafe(renderApp(viewModel(state, { authView: "login" })), "innlogging");
  assertSafe(renderApp(viewModel(state, { authView: "denied" })), "avvist");
  assertSafe(renderApp(viewModel(state, { mode: "local", role: "child" })), "prøvemodus");
});

test("barnet lager et sparemål på Meg og ser fremdriften, og forelderen ser det under Penger", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "" };
  const empty = renderApp(viewModel(state, { role: "child", tab: "meg", ...quiet }));
  assert.ok(empty.includes('data-form="set-goal"') && empty.includes("Lag sparemål"));
  assert.ok(!renderApp(viewModel(state, { tab: "penger", ...quiet })).includes("Sparemål:"));

  setGoal(state, "fugl", { title: "Sykkel", targetKr: 500 }, "2026-12-01T08:00:00Z");
  state.payouts.push({ id: "p-1", childId: "fugl", periodId: "x", amountKr: 120, bonusKr: 0, choreKr: 120, payer: "nils", detail: [], paid: false, createdAt: "2026-12-10T08:00:00Z" });
  const child = renderApp(viewModel(state, { role: "child", tab: "meg", ...quiet }));
  assert.ok(child.includes("<h3>Sykkel</h3>"));
  assert.ok(child.includes('<progress max="500" value="120"'));
  assert.ok(child.includes("380 kr igjen"));
  assert.ok(child.includes("Endre målet") && child.includes('data-action="end-goal"'));
  assert.ok(!child.includes("Lag et nytt mål"));
  const parent = renderApp(viewModel(state, { tab: "penger", ...quiet }));
  assert.ok(parent.includes("Sparemål: Sykkel"));
  assert.ok(!parent.includes('data-form="set-goal"'));

  state.payouts[0].amountKr = 600;
  const reached = renderApp(viewModel(state, { role: "child", tab: "meg", ...quiet }));
  assert.ok(reached.includes("Nådd!"));
  assert.ok(reached.includes("Hurra! Målet er nådd!"));
  assert.ok(reached.includes("goal-reached"));
  assert.ok(reached.includes('<progress max="500" value="500"'));
  assert.ok(reached.includes('data-action="end-goal" data-reached="1"'));
  // I forhåndsvisningen kan forelderen se, men ikke endre.
  const preview = renderApp(viewModel(state, { role: "parent", preview: true, tab: "meg", ...quiet }));
  assert.ok(/data-action="end-goal" data-reached="1" disabled/.test(preview));

  // Allerede spart og historikk for nådde sparemål (1.72.0).
  state.goals[0].endedAt = "2026-12-12T10:00:00Z";
  setGoal(state, "fugl", { title: "Hodetelefoner", targetKr: 800, startKr: 250 }, "2026-12-13T08:00:00Z");
  state.payouts.push({ id: "p-2", childId: "fugl", periodId: "x2", amountKr: 150, bonusKr: 0, choreKr: 150, payer: "nils", detail: [], paid: false, createdAt: "2026-12-14T08:00:00Z" });
  const withStart = renderApp(viewModel(state, { role: "child", tab: "meg", ...quiet }));
  assert.ok(withStart.includes('name="startKr"'));
  assert.ok(withStart.includes("400 av 800 kr"));
  assert.ok(withStart.includes("50 %"));
  assert.ok(withStart.includes("250 kr spart fra før og 150 kr tjent i KryssAv"));
  assert.ok(withStart.includes("Nådde sparemål (1)"));
  assert.ok(withStart.includes("Sykkel"));
  const parentWithStart = renderApp(viewModel(state, { tab: "penger", ...quiet }));
  assert.ok(parentWithStart.includes("Sparemål: Hodetelefoner"));
  assert.ok(parentWithStart.includes("250 kr spart fra før og 150 kr tjent siden målet ble satt"));
  assert.ok(parentWithStart.includes("Nådde sparemål for Fugl (1)"));
});

test("koder, nye familier og bytte av familie viser navn og koder som tekst", () => {
  const { state } = evilState();
  const extra = {
    codeLogin: true,
    codeOpen: true,
    openFamilies: true,
    families: [{ id: EVIL, name: EVIL, role: "parent" }, { id: "f-2", name: EVIL, role: "child" }],
    familyId: EVIL,
    joinCode: { code: EVIL, role: "child", label: EVIL, until: EVIL },
    codeMembers: [{ userId: EVIL, childId: "fugl", since: "2026-12-05" }],
  };
  assertSafe(renderApp(viewModel(state, { authView: "login", ...extra })), "innlogging med kode");
  assertSafe(renderApp(viewModel(state, { authView: "denied", ...extra })), "avvist med kode");
  for (const morePage of [null, ...MORE_PAGES]) assertSafe(renderApp(viewModel(state, { tab: "mer", morePage, ...extra })), `Mer ${morePage} med koder`);
  assertSafe(renderApp(viewModel(state, { role: "child", tab: "meg", ...extra })), "Meg med familier");
});

test("barnet logger inn med kode, og foreldrene lager koder og ser telefonene", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "", email: "nils@example.com", codeSent: false, pendingEmail: "", missionDraft: null };

  // Barnets steg viser koden bare når config.js har codeLogin: true. Ellers sendes barnet til e-posten.
  const noCodes = renderApp(viewModel(state, { authView: "login", loginStep: "child", ...quiet }));
  assert.ok(!noCodes.includes('data-form="join-code"') && noCodes.includes('data-form="send-code"') && noCodes.includes('Logg inn som barn'));
  const login = renderApp(viewModel(state, { authView: "login", loginStep: "child", codeLogin: true, ...quiet }));
  // 1.22.0 + redesign: barnet viser kode til en voksen (start-pairing). Koden ligger under «Jeg har fått en kode».
  assert.ok(login.includes('data-action="start-pairing"') && login.includes("Vis kode til en voksen") && login.includes("6-sifret tall"));
  assert.ok(login.includes("Jeg har fått en kode") && login.includes("10-tegnskoden") && login.includes('data-form="join-code"'));
  assert.ok(login.indexOf('data-action="start-pairing"') < login.indexOf('data-form="join-code"'), "Tallet først");
  assert.ok(login.includes(">Logg inn med e-post</button>"));

  // Den som ikke er med i en familie, kan bruke en kode, og opprette en familie når det er åpnet.
  const denied = renderApp(viewModel(state, { authView: "denied", ...quiet }));
  assert.ok(denied.includes('data-form="join-code"'));
  assert.ok(!denied.includes('data-form="create-family"'));
  assert.ok(renderApp(viewModel(state, { authView: "denied", openFamilies: true, ...quiet })).includes('data-form="create-family"'));
  const phone = renderApp(viewModel(state, { authView: "denied", openFamilies: true, anonymous: true, ...quiet, email: "" }));
  assert.ok(phone.includes("Innlogget uten e-post"));
  assert.ok(!phone.includes('data-form="create-family"'), "En telefon uten e-post kan ikke opprette en familie");

  // Forelderen lager en kode for en voksen under Konto, og ser telefonene som er med.
  const codeMembers = [{ userId: "u-1", childId: "fugl", role: "child", since: "2026-12-05" }];
  const mer = renderApp(viewModel(state, { tab: "mer", morePage: "familien", inviteAdultId: "new", addWay: "code", ...quiet, codeLogin: true, codeMembers }));
  assert.ok(mer.includes('data-form="make-code"') && mer.includes('<input type="hidden" name="who" value="parent">'));
  assert.ok(!mer.includes('name="who" value="fugl"'), "Koden i foreldrepanelet er bare for en forelder");
  assert.ok(!mer.includes('data-action="remove-code-member" data-user="u-1"'), "Barnets telefon administreres på barnet");
  // Koden for et barn lages på kortet «Telefonen til …» under Barna (fra 1.34.0).
  const kid = renderApp(viewModel(state, {
    tab: "mer",
    morePage: "familien",
    screen: { type: "child", child: childrenOf(state)[0] },
    addWay: "code",
    ...quiet,
    codeLogin: true,
    codeMembers,
    joinCode: { code: "ABCDE-12345", role: "child", label: "Fugl", until: "18:15" },
  }));
  assert.ok(kid.includes('<input type="hidden" name="who" value="fugl">') && kid.includes(">Lag en kode for Fugl</button>"));
  assert.ok(kid.includes(">ABCDE-12345<") && kid.includes("Gjelder til kl. 18:15"));
  assert.ok(kid.includes("telefonen til Fugl, trykk «Jeg er barn» og «Jeg har fått en kode»"));
  assert.ok(kid.includes('data-action="remove-code-member" data-user="u-1" data-name="Fugl"'));
  assert.ok(renderApp(viewModel(state, { tab: "mer", morePage: "konto", ...quiet })).includes("Bli med i en annen familie med kode"));
  assert.ok(!mer.includes('data-form="switch-family"'), "Valget vises bare for den som er med i flere familier");
  assert.ok(!mer.includes("Opprett en ny familie"));
  assert.ok(renderApp(viewModel(state, { tab: "mer", morePage: "konto", ...quiet, openFamilies: true })).includes("Opprett en ny familie"));
  const adultCode = renderApp(viewModel(state, { tab: "mer", morePage: "familien", inviteAdultId: "new", addWay: "code", ...quiet, joinCode: { code: "ABCDE-12345", role: "parent", label: "en voksen", until: "18:15" } }));
  assert.ok(adultCode.includes("Forelderen må logge inn med sin egen bekreftede e-postadresse."));
  assert.ok(adultCode.includes("Skriv familiekoden under «Bli med i en familie»") && adultCode.includes("Mer → Konto og personvern"));
  // SEC-11: en kode for en voksen har en advarsel. En kode for et barn har det ikke.
  assert.ok(adultCode.includes("Den som skriver koden, blir forelder"));
  assert.ok(!kid.includes("Den som skriver koden, blir forelder"));

  // Den som er med i flere familier, bytter på Mer eller Meg.
  const families = [{ id: "f-1", name: "Familie", role: "parent" }, { id: "f-2", name: "Berg", role: "child" }];
  const switcher = renderApp(viewModel(state, { tab: "mer", ...quiet, families, familyId: "f-1" }));
  assert.ok(switcher.includes('data-form="switch-family"'));
  assert.ok(switcher.includes('<option value="f-1" selected>Familie · forelder</option>'));
  assert.ok(switcher.includes('<option value="f-2" >Berg · barn</option>'));
  const child = renderApp(viewModel(state, { role: "child", tab: "meg", ...quiet, families, familyId: "f-2", anonymous: true, email: "" }));
  assert.ok(child.includes('data-form="switch-family"'));
  assert.ok(child.includes("Innlogget med kode · Fugl"));
  const preview = renderApp(viewModel(state, { role: "parent", preview: true, tab: "meg", ...quiet, families, familyId: "f-1" }));
  assert.ok(!preview.includes('data-form="switch-family"') && !preview.includes('data-form="join-code"'));
});

test("invitasjoner, sletting og innloggingen viser navn som tekst", () => {
  const { state } = evilState();
  const invites = [{ familyId: EVIL, familyName: EVIL, role: "child", childName: EVIL }, { familyId: "f-2", familyName: EVIL, role: "parent", childName: "" }];
  assertSafe(renderApp(viewModel(state, { invites })), "invitasjon i appen");
  assertSafe(renderApp(viewModel(state, { authView: "denied", invites })), "invitasjon uten familie");
  const deletedFamilies = [{ familyId: EVIL, familyName: EVIL, deletedBy: EVIL, purgeDay: "2026-12-12" }];
  assertSafe(renderApp(viewModel(state, { deletedFamilies })), "slettet familie i appen");
  assertSafe(renderApp(viewModel(state, { authView: "denied", deletedFamilies })), "slettet familie uten familie");
  const child = childrenOf(state)[0];
  assertSafe(renderApp(viewModel(state, { tab: "mer", screen: { type: "child", child } })), "slett barnet");
  assertSafe(renderApp(viewModel(state, { tab: "mer", morePage: "konto" })), "slett familien");
});

test("den som er invitert, svarer ja eller nei, og ingen blir med av seg selv", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "", email: "nils@example.com", codeSent: false, pendingEmail: "", missionDraft: null };
  const invites = [{ familyId: "f-2", familyName: "Berg", role: "child", childName: "Ola" }, { familyId: "f-3", familyName: "Dal", role: "parent", childName: "" }];
  const denied = renderApp(viewModel(state, { authView: "denied", ...quiet, invites }));
  assert.ok(denied.includes("<h2>Invitasjoner</h2>"));
  assert.ok(denied.includes("<strong>Berg</strong> vil ha deg med som Ola."));
  assert.ok(denied.includes("<strong>Dal</strong> vil ha deg med som forelder."));
  assert.ok(denied.includes('data-action="accept-invite" data-family="f-2" data-name="Berg"'));
  assert.ok(denied.includes('data-action="decline-invite" data-family="f-3" data-name="Dal"'));
  const app = renderApp(viewModel(state, { ...quiet, invites: invites.slice(0, 1) }));
  assert.ok(app.includes("<h2>Invitasjon</h2>") && app.includes('data-action="accept-invite"'));
  assert.ok(!renderApp(viewModel(state, { ...quiet })).includes('data-action="accept-invite"'));
  assert.ok(!renderApp(viewModel(state, { ...quiet, invites, preview: true, role: "parent" })).includes('data-action="accept-invite"'), "Ikke i forhåndsvisningen");
  assert.ok(!renderApp(viewModel(state, { ...quiet, invites, mode: "local" })).includes('data-action="accept-invite"'), "Ikke i prøvemodus");
});

test("en forelder sletter et barn eller hele familien, kan angre i sju dager, og innloggingen sier hva appen er", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "", email: "nils@example.com", codeSent: false, pendingEmail: "", missionDraft: null };
  const [only] = childrenOf(state);
  const alone = renderApp(viewModel(state, { ...quiet, tab: "mer", screen: { type: "child", child: only } }));
  assert.ok(!alone.includes('data-action="delete-child"'));
  assert.ok(alone.includes("Det siste barnet kan ikke slettes alene"));
  const two = [only, { ...only, id: "ola", name: "Ola" }];
  const many = renderApp(viewModel(state, { ...quiet, tab: "mer", children: two, screen: { type: "child", child: two[1] } }));
  assert.ok(many.includes('data-action="delete-child" data-id="ola"') && many.includes("Slett Ola for godt"));
  const newChild = renderApp(viewModel(state, { ...quiet, tab: "mer", children: two, screen: { type: "child", child: null } }));
  assert.ok(!newChild.includes('data-action="delete-child"'), "Et nytt barn har ingenting å slette");

  const mer = renderApp(viewModel(state, { ...quiet, tab: "mer", morePage: "konto" }));
  assert.ok(mer.includes('data-form="delete-family"') && mer.includes("Skriv «Familie» for å slette familien"));
  assert.ok(mer.includes('href="./personvern.html"'));
  assert.ok(!renderApp(viewModel(state, { ...quiet, tab: "mer", morePage: "konto", mode: "local" })).includes('data-form="delete-family"'), "Prøvemodus har ingen familie i skyen");

  assert.ok(mer.includes("En forelder i familien kan angre i sju dager") && mer.includes(">Slett familien</button>"));

  const deletedFamilies = [{ familyId: "f-2", familyName: "Berg", deletedBy: "Sol", purgeDay: "2026-12-12" }];
  const deleted = renderApp(viewModel(state, { ...quiet, authView: "denied", deletedFamilies }));
  assert.ok(deleted.includes("<h1>Familien er slettet</h1>") && deleted.includes("<h2>Slettet familie</h2>"));
  assert.ok(deleted.includes("<strong>Berg</strong> er slettet av Sol. Alt slettes for godt 12. desember."));
  assert.ok(deleted.includes('data-action="restore-family" data-family="f-2" data-name="Berg"'));
  const nameless = renderApp(viewModel(state, { ...quiet, deletedFamilies: [{ familyId: "f-3", familyName: "", deletedBy: "", purgeDay: "" }] }));
  assert.ok(nameless.includes("<strong>Familien</strong> er slettet. Alt slettes for godt om sju dager."), "Uten navn og dato");
  assert.ok(!renderApp(viewModel(state, { ...quiet, deletedFamilies, mode: "local" })).includes('data-action="restore-family"'), "Ikke i prøvemodus");
  assert.ok(!renderApp(viewModel(state, { ...quiet, deletedFamilies, preview: true, role: "parent" })).includes('data-action="restore-family"'), "Ikke i forhåndsvisningen");

  const login = renderApp(viewModel(state, { ...quiet, authView: "login" }));
  const slogan = login.indexOf('<h1 class="login-lead" tabindex="-1">Små oppgaver.<br>Stor <em>mestring.</em></h1>');
  const description = login.indexOf("Fordel oppgaver, følg med på lommepengene og spar til noe gøy.");
  assert.ok(slogan >= 0 && slogan < description && description < login.indexOf("Jeg er forelder"));
  assert.ok(!login.includes("pilotfasen"), "Forsiden skal ikke lenger ha pilotfase-forbehold");
  assert.match(login, /Jeg er barn[\s\S]*data-action="try-demo"[\s\S]*Prøv uten konto[\s\S]*Data lagret i EU[\s\S]*Personvern/);
  assert.ok(login.includes('class="sample-panel"') && login.includes("Eksempeluke") && !login.includes('class="hero-preview" aria-hidden="true"'));
  assert.ok(login.includes('href="./personvern.html"'));

  const noDemo = renderApp(viewModel(state, { ...quiet, authView: "login", canDemo: false }));
  assert.ok(!noDemo.includes('data-action="try-demo"'));

  const demoBanner = renderApp(viewModel(state, { ...quiet, mode: "local", canLeaveDemo: true }));
  assert.ok(demoBanner.includes('data-action="exit-demo">Logg inn</button>'));
  const localOnlyBanner = renderApp(viewModel(state, { ...quiet, mode: "local", canLeaveDemo: false }));
  assert.ok(!localOnlyBanner.includes('data-action="exit-demo"'));
});

test("Slik fungerer KryssAv og Vanlige spørsmål vises direkte på forsiden og dekker oppgaver, betaling, sparing og to hjem", () => {
  const html = renderApp(viewModel(blankState(), { authView: "login" }));
  const about = html.match(/<section class="about landing-section"[\s\S]*?<\/section>/)?.[0];
  assert.ok(about && html.indexOf(about) > html.indexOf("Jeg er barn"));
  assert.ok(about.includes(">Slik fungerer KryssAv</h2>"));
  assert.equal(about.match(/<li>/g)?.length, 3);
  for (const text of ["Fordel oppgavene", "Kryss av underveis", "Godkjenn og betal",
    "sparemålet sitt", "Vipps eller nettbank", "merk beløpet som betalt"]) {
    assert.ok(about.includes(text), text);
  }
  assert.ok(html.includes("Vanlige spørsmål"));
  for (const text of ["Trenger barnet egen e-post?", "to hjem", "oppgaver uten betaling", "hverdagsplikter uten lønn", "Kom i gang gratis"]) {
    assert.ok(html.includes(text), text);
  }
  for (const badge of ["Gratis", "Ingen reklame", "Ingen sporing"]) {
    assert.ok(html.includes(`<li>${badge}</li>`), badge);
  }
});

test("eksempeluken på forsiden beregner bare godkjente oppgaver, lar aldri barnet godkjenne og deler tilstand mellom fanene", () => {
  const initial = initialSampleWeek();
  const childInit = sampleWeekSummary(initial);
  assert.equal(childInit.approvedKr, 120);
  assert.equal(childInit.totalKr, 160);
  assert.equal(childInit.percent, 75);
  assert.equal(childInit.waitingCount, 0);

  // Samme beløp og prosent i begge roller ved oppstart.
  const parentInit = sampleWeekSummary({ ...initial, role: "parent" });
  assert.equal(parentInit.approvedKr, 120);
  assert.equal(parentInit.percent, 75);

  // Når barnet krysser av «Brett klær» (40 kr), venter den på godkjenning og beløpet forblir 120 kr (75 %).
  const afterChildCheck = toggleSampleTask(initial, "klaer");
  const childWaiting = sampleWeekSummary(afterChildCheck);
  assert.equal(childWaiting.approvedKr, 120);
  assert.equal(childWaiting.percent, 75);
  assert.equal(childWaiting.waitingCount, 1);
  assert.equal(childWaiting.items[2].done, true);
  assert.equal(childWaiting.items[2].approved, false);

  const waitingHtml = renderApp(viewModel(blankState(), { authView: "login", sampleWeek: afterChildCheck }));
  assert.ok(waitingHtml.includes("120 av 160 kr") && waitingHtml.includes("75 %") && waitingHtml.includes("Venter på godkjenning"));

  // Forelderen godkjenner oppgaven som venter -> 160 av 160 kr og 100 % i begge roller.
  const afterParentApprove = toggleSampleTask({ ...afterChildCheck, role: "parent" }, "klaer");
  const parentApproved = sampleWeekSummary(afterParentApprove);
  assert.equal(parentApproved.approvedKr, 160);
  assert.equal(parentApproved.percent, 100);
  assert.equal(parentApproved.waitingCount, 0);
  assert.equal(sampleWeekSummary({ ...afterParentApprove, role: "child" }).approvedKr, 160);

  // Forelderen kan ikke godkjenne en ugjort oppgave.
  const parentTriesUndone = toggleSampleTask({ ...initial, role: "parent" }, "klaer");
  assert.equal(sampleWeekSummary(parentTriesUndone).approvedKr, 120);

  // Barnet kan ikke godkjenne ved å krysse av en oppgave på nytt.
  const unchecked = toggleSampleTask(initial, "oppvask");
  const rechecked = toggleSampleTask(unchecked, "oppvask");
  assert.equal(sampleWeekSummary(rechecked).items[0].approved, false);
  assert.equal(sampleWeekSummary(rechecked).items[0].waiting, true);
});

// Innloggingen i steg (1.21.0): forsiden, de voksne, koden fra e-posten og barnet.
test("innloggingen spør om du er voksen eller barn, og de voksne logger inn uten passord", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "", email: "", pendingEmail: "", missionDraft: null, codeLogin: true, resendIn: 0, busy: false };
  const android = { standalone: false, canPrompt: false, apple: false };
  const iphoneApp = { standalone: true, canPrompt: false, apple: true };

  const start = renderApp(viewModel(state, { ...quiet, authView: "login", install: android }));
  assert.match(start, /data-action="login-step" data-step="adult"[\s\S]*?<strong>Jeg er forelder<\/strong>/);
  assert.match(start, /data-action="login-step" data-step="child"[\s\S]*?<strong>Jeg er barn<\/strong>/);
  assert.ok(start.includes(">Slik fungerer KryssAv</h2>"));
  assert.ok(!start.includes('id="login-email"'), "E-posten kommer først etter «Jeg er forelder»");
  assert.equal(renderApp(viewModel(state, { ...quiet, authView: "login", loginStep: "start", install: android })), start);

  const adult = renderApp(viewModel(state, { ...quiet, authView: "login", loginStep: "adult", install: android }));
  assert.ok(adult.indexOf("Fortsett med Google") < adult.indexOf('data-form="send-code"'), "Google øverst");
  assert.ok(adult.indexOf("e-postadressen du ble invitert med") < adult.indexOf("Fortsett med Google"), "Invitasjonsråd før innloggingsmetode");
  assert.ok(adult.includes("eller bruk e-post") && adult.includes(">Send kode på e-post</button>"));
  assert.ok(adult.includes('placeholder="navn@eksempel.no"') && !adult.includes("gmail"));
  assert.ok(adult.includes('type="email" required autocomplete="email"'));
  assert.ok(adult.includes("data-captcha-slot"));
  assert.ok(adult.includes("Du trenger ikke passord"));
  assert.ok(adult.includes("<summary>Har du fått en invitasjon?</summary>"));
  assert.ok(adult.includes('data-action="login-step" data-step="start"'), "Tilbake til forsiden");
  assert.ok(!adult.includes("google-hint"));
  const busy = renderApp(viewModel(state, { ...quiet, authView: "login", loginStep: "adult", install: android, busy: true }));
  assert.ok(busy.includes('type="submit" disabled>Sender …</button>'));

  // Fra hjemskjermen på iPhone kan Google åpne Safari. Da står e-posten først.
  const ios = renderApp(viewModel(state, { ...quiet, authView: "login", loginStep: "adult", install: iphoneApp }));
  assert.ok(ios.indexOf('data-form="send-code"') < ios.indexOf("Fortsett med Google"));
  assert.ok(ios.includes("google-hint") && ios.includes("Bruk e-posten."));

  const code = renderApp(viewModel(state, { ...quiet, authView: "login", loginStep: "code", pendingEmail: "ola@example.com", resendIn: 42, install: android }));
  assert.ok(code.includes("<h1 tabindex=\"-1\">Sjekk e-posten</h1>") && code.includes("<strong>ola@example.com</strong>"));
  assert.ok(code.includes('data-form="verify-code" novalidate') && code.includes('autocomplete="one-time-code"') && code.includes('inputmode="numeric"'));
  assert.ok(code.includes('aria-describedby="login-code-hint login-code-error"') && code.includes('id="login-code-error"'));
  assert.ok(code.includes('data-action="resend-code" disabled>Send ny kode om 42 s</button>'));
  assert.ok(code.includes('data-action="login-step" data-step="adult"') && code.includes("Bruk en annen e-post"));
  assert.ok(code.includes("søppelposten"));
  const ready = renderApp(viewModel(state, { ...quiet, authView: "login", loginStep: "code", pendingEmail: "ola@example.com", resendIn: 0, install: android }));
  assert.ok(ready.includes('data-action="resend-code" >Send ny kode</button>'));
  assert.equal(resendLabel(0), "Send ny kode");
  assert.equal(resendLabel(9), "Send ny kode om 9 s");
  // Uten e-post finnes det ingen kode å skrive. Da vises forsiden.
  assert.ok(renderApp(viewModel(state, { ...quiet, authView: "login", loginStep: "code", install: android })).includes("Jeg er forelder"));

  // Feilen står i steget, ikke øverst på siden, og markerer feltet ugyldig.
  const failed = renderApp(viewModel(state, { ...quiet, authView: "login", loginStep: "code", pendingEmail: "ola@example.com", error: "Koden stemte ikke.", install: android }));
  assert.ok(failed.indexOf('<div class="note" role="alert">Koden stemte ikke.</div>') > failed.indexOf("Sjekk e-posten"));
  assert.ok(failed.includes('aria-invalid="true"'));

  for (const loginStep of ["start", "adult", "code", "child", "child-email"]) {
    assertSafe(renderApp(viewModel(state, { authView: "login", loginStep, codeLogin: true })), `innlogging, ${loginStep}`);
  }
});

test("barn beholder innloggingsvalget gjennom e-post, kode og velkomst", () => {
  const state = blankState();
  const show = options => renderApp(viewModel(state, {
    authView: "login", childLogin: true, codeLogin: true, openFamilies: true,
    email: "barn@example.com", pendingEmail: "", error: "", notice: "", ...options,
  }));
  const child = show({ loginStep: "child" });
  assert.ok(child.includes('data-step="child-email"') && child.includes("Koden fra en forelder"));
  const email = show({ loginStep: "child-email" });
  assert.ok(email.includes('data-step="child"') && email.includes("Logg inn som barn"));
  assert.ok(email.indexOf('data-form="send-code"') < email.indexOf("Fortsett med Google"));
  assert.ok(!email.includes("oppretter den") && !email.includes("familiekode"));
  const code = show({ loginStep: "code", pendingEmail: "barn@example.com" });
  assert.ok(code.includes('data-step="child-email"') && code.includes("Innloggingskoden fra e-posten"));
  const noCodes = show({ loginStep: "child-email", codeLogin: false });
  assert.ok(noCodes.includes('data-step="start"') && !noCodes.includes('data-step="child"'));
  const welcome = show({ authView: "denied" });
  assert.ok(welcome.includes('name="family-choice" open') && welcome.includes("Be en forelder"));
  assert.ok(!welcome.includes("create-family") && !welcome.includes("Opprett en ny familie"));
  const invited = show({ authView: "denied", invites: [{ familyId: "f-2", familyName: "Berg", role: "child", childName: "Mia" }] });
  assert.ok(invited.includes("som Mia") && invited.includes('data-action="accept-invite"'));
  assert.ok(!invited.includes("create-family") && !invited.includes('name="family-choice" open'));
});

test("foreldre ser rollevalget før installasjon og får råd om invitert adresse og familiekode", () => {
  const state = blankState();
  const show = loginStep => renderApp(viewModel(state, {
    authView: "login", loginStep, install: { standalone: false, canPrompt: true, apple: false },
  }));
  const start = show("start");
  assert.ok(start.indexOf("Jeg er barn") < start.indexOf("Slik fungerer KryssAv"));
  assert.ok(start.indexOf("Slik fungerer KryssAv") < start.indexOf("Installer KryssAv"));
  assert.ok(start.indexOf("Installer KryssAv") < start.indexOf("Personvern"));
  const parent = show("adult");
  assert.ok(parent.includes("Logg inn som forelder") && parent.includes("e-postadressen du ble invitert med"));
  assert.ok(parent.includes("familiekode") && parent.includes("etter innlogging"));
  assert.ok(parent.includes('aria-describedby="login-email-error"') && parent.includes('id="login-email-error"'));
});

test("installasjonsruten gir riktig veiledning og forsvinner i installert app", () => {
  const state = blankState();
  const start = install => renderApp(viewModel(state, { authView: "login", install }));
  const ios = start({ device: "ios" });
  assert.match(ios, /icon-192.png.*Få KryssAv på hjemskjermen.*før du logger inn.*Vis hvordan.*Safari.*Åpne som nettapp.*Ikke nå/s);
  assert.ok(!ios.includes('data-action="install"'));
  assert.match(start({ device: "mac" }), /Legg KryssAv i Dock.*Fil.*Legg til i Dock/s);
  const android = start({ device: "android", canPrompt: true });
  assert.match(android, /hjemskjermen.*ett trykk.*Installer KryssAv.*Ikke nå/s);
  assert.ok(!android.includes("Vis hvordan"));
  assert.match(start({ device: "desktop", canPrompt: true }), /datamaskinen.*ett klikk.*Installer KryssAv/s);
  assert.match(start({ device: "android", outcome: "failed" }), /role="alert".*data-guide.*Chrome/s);
  assert.match(start({ device: "desktop", outcome: "dismissed" }), /Du avbrøt.*Vis hvordan/s);
  for (const install of [{ standalone: true, apple: true }, { installed: true }, { dismissed: true, apple: true }]) {
    assert.ok(!start(install).includes("Ikke nå"));
  }
});

test("Ikke nå skjuler forslag, både Mer og Meg beholder installasjon", () => {
  const state = materialize(blankState(), DAY);
  for (const options of [{ tab: "mer" }, { tab: "meg", role: "child", settingsOpen: true }]) {
    const page = extra => renderApp(viewModel(state, { ...options, install: { dismissed: true, ...extra } }));
    assert.ok(page({ canPrompt: true }).includes("Installer KryssAv"));
    assert.ok(!page({ canPrompt: true }).includes("Ikke nå"));
    assert.match(page({ device: "ios" }), /logge inn på nytt.*Vis hvordan/s);
    assert.ok(!page({ device: "ios" }).includes("før du logger inn"));
    assert.ok(page({ device: "android" }).includes("startskjermen"));
    assert.ok(!page({ standalone: true, canPrompt: true }).includes("Installer KryssAv"));
  }
});

test("et sent installasjonstilbud oppdaterer bare ruten", () => {
  const vm = viewModel(blankState(), { authView: "login", install: { device: "desktop" } });
  const slot = { dataset: { installSlot: "start" } };
  let writes = 0;
  const view = createAppView({
    set innerHTML(value) { writes++; },
    querySelector(selector) { return selector === "[data-install-slot]" ? slot : null; },
  });
  view.show(vm);
  vm.install = { ...vm.install, canPrompt: true };
  view.updateInstall(vm);
  assert.match(slot.outerHTML, /Installer KryssAv/);
  vm.install = { ...vm.install, dismissed: true };
  view.updateInstall(vm);
  assert.ok(!slot.outerHTML.includes("Installer KryssAv"));
  assert.equal(view.show(vm, true), false);
  assert.equal(writes, 1);
});

test("den som ikke er med i en familie, får en velkomst og kan starte en familie når det er åpnet", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "", email: "kim@example.com", pendingEmail: "", missionDraft: null };

  const open = renderApp(viewModel(state, { ...quiet, authView: "denied", openFamilies: true }));
  assert.ok(open.includes("<h1>Velkommen til KryssAv</h1>") && !open.includes("Ikke med ennå"));
  assert.ok(open.includes("Innlogget som kim@example.com"));
  assert.ok(open.includes('<form class="stack" data-form="create-family">') && open.includes("Opprett en ny familie"));
  assert.ok(open.indexOf("Opprett en ny familie") < open.indexOf("Bli med i en familie"));
  assert.match(open, /name="family-choice" open>\s*<summary>Opprett en ny familie/);
  assert.match(open, /name="family-choice">\s*<summary>Bli med i en familie/);
  assert.ok(open.includes("e-postadressen du ble invitert med") && open.includes("Familiekode"));
  assert.ok(open.includes('data-action="recheck"') && open.includes('data-form="join-code"'));
  assert.ok(!open.includes("ikke åpnet for nye familier"));
  assert.ok(!open.includes('role="alert"'), "Ingen feil bare fordi kontoen er ny");

  const closed = renderApp(viewModel(state, { ...quiet, authView: "denied", openFamilies: false }));
  assert.ok(!closed.includes('data-form="create-family"'));
  assert.ok(closed.includes("Det er ikke åpnet for nye familier ennå.") && closed.includes('data-action="recheck"'));

  // Med en invitasjon står den først, og en ny familie ligger lukket under.
  const invites = [{ familyId: "f-2", familyName: "Berg", role: "parent", childName: "" }];
  const invited = renderApp(viewModel(state, { ...quiet, authView: "denied", openFamilies: true, invites }));
  assert.ok(invited.indexOf('data-action="accept-invite"') < invited.indexOf("Bli med i en familie"));
  assert.ok(invited.includes("Opprett en ny familie") && !invited.includes('name="family-choice" open'));

  // En telefon som logget inn med kode, har ingen e-post og kan bare bruke en ny kode.
  const phone = renderApp(viewModel(state, { ...quiet, authView: "denied", openFamilies: true, anonymous: true, email: "" }));
  assert.ok(phone.includes('<h1 tabindex="-1">Nesten inne</h1>') && phone.includes('data-form="join-code"'));
  assert.ok(!phone.includes('data-form="create-family"') && !phone.includes('data-action="recheck"'));

  // En feil fra koden eller den nye familien står i velkomsten.
  const failed = renderApp(viewModel(state, { ...quiet, authView: "denied", openFamilies: true, error: "Koden virket ikke." }));
  assert.ok(failed.includes('<div class="note" role="alert">Koden virket ikke.</div>'));
  assertSafe(renderApp(viewModel(state, { authView: "denied", openFamilies: true, invites })), "velkomst");
  assertSafe(renderApp(viewModel(state, { authView: "denied", openFamilies: true, anonymous: true })), "velkomst med kode");
});

// Designprofilen (1.17.0): oppgaveraden er referansen. Se docs/designprofil.md.
function rowOf(html, id) {
  return html.split("<article").find((part) => part.includes(`data-id="${id}"`)) || "";
}

test("barnet ser hva som er neste, hva som er huket av og hva som er sendt inn", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const open = state.instances.filter((item) => item.periodId === period.id && item.status === "open").sort(instanceSort);
  toggleInstance(state, open[0].id);
  state.duties = [{ id: "seng", title: "Re opp sengen", childId: "fugl", position: 0, active: true }];
  toggleDuty(state, "seng", DAY, "fugl");
  const quiet = { notice: "", error: "", dbWarning: "", missionDraft: null };
  const html = renderApp(viewModel(state, { ...quiet, role: "child" }));

  const done = rowOf(html, open[0].id);
  assert.match(done, /class="chore row-item open checked/, "Raden er grønn");
  assert.match(done, /class="check checklist complete"/);
  assert.ok(done.includes(`aria-label="Ferdig: ${open[0].title}. Vis sjekkliste"`), "Skjermleseren hører at den er ferdig");
  const next = rowOf(html, open[1].id);
  assert.match(next, /aria-expanded="false"/);
  assert.ok(next.includes(`aria-label="Ikke ferdig: ${open[1].title}. Vis sjekkliste"`));
  assert.ok(next.includes('<span class="next-tag">Neste</span>'), "Den første som ikke er huket av, er neste");
  assert.equal(html.split('class="next-tag"').length - 1, 1, "Bare én er neste");
  // Avkrysningen og detaljene er to knapper ved siden av hverandre.
  assert.match(next, /data-action="checklist"[\s\S]*<\/button>\s*<button class="row-main" type="button" data-action="expand"/);
  assert.ok(html.includes('<article class="duty done">'), "En fullført plikt er grønn");
  assert.ok(!renderApp(viewModel(state, { ...quiet, role: "child", reorder: true })).includes('class="next-tag"'), "Ingen «Neste» mens rekkefølgen endres");

  // På nettbrett står uken til venstre og listen til høyre. På mobil er det samme rekkefølge.
  assert.ok(html.includes('<div class="split two">'));
  assert.ok(html.indexOf('class="split-side"') < html.indexOf("<progress") && html.indexOf("<progress") < html.indexOf('class="split-main"'));

  assert.equal(submitWeek(state, period.id, DAY).ok, true);
  const sent = renderApp(viewModel(state, { ...quiet, role: "child" }));
  const sentRow = rowOf(sent, open[0].id);
  assert.ok(sentRow.includes('<span class="check is-static" aria-hidden="true">') && !sentRow.includes('data-action="toggle"'), "Innsendt har haken, men ikke som knapp");
  assert.ok(sentRow.includes('<span class="pill wait">Til godkjenning</span>'), "Merkelappen sier det med ord");
});

test("tom uke gir en tom tilstand hos barnet og forelderen", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  state.instances = state.instances.filter((item) => item.periodId !== period.id);
  state.chores = [];
  const quiet = { notice: "", error: "", dbWarning: "", missionDraft: null };
  assert.ok(renderApp(viewModel(state, { ...quiet, role: "child" })).includes("<strong>Ingen oppgaver denne uken</strong>"));
  assert.ok(renderApp(viewModel(state, { ...quiet, tab: "uker" })).includes('<p class="empty">Ingen oppgaver denne uken.</p>'));
});

test("forelderen ser «Denne uken» øverst under Uker med det som gjenstår først (1.24.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const open = state.instances.filter((item) => item.periodId === period.id && item.status === "open").sort(instanceSort);
  toggleInstance(state, open[0].id);
  const quiet = { notice: "", error: "", dbWarning: "", missionDraft: null };
  const html = renderApp(viewModel(state, { ...quiet, tab: "uker" }));
  assert.ok(html.includes("<h3>Denne uken</h3>"));
  const left = open.length - 1;
  assert.ok(html.includes(`<p class="week-left">${left} oppgaver gjenstår</p>`));
  assert.ok(html.includes(`<span class="tiny">1 av ${open.length} gjort</span>`));
  const items = html.split('<li class="week-item').slice(1);
  assert.equal(items.length, open.length);
  assert.ok(items.slice(0, left).every((item) => item.includes('<span class="week-status">Gjenstår</span>')), "Det som gjenstår, står først");
  assert.ok(items[left].startsWith(' done"') && items[left].includes(">Huket av<") && items[left].includes(open[0].title));
  assert.ok(html.indexOf("<h3>Denne uken</h3>") < html.indexOf('Betaling denne uken'), "Oversikten står før betalingen");
  for (const tab of ["oppgaver", "godkjenning", "penger", "mer"]) {
    assert.ok(!renderApp(viewModel(state, { ...quiet, tab })).includes("<h3>Denne uken</h3>"), `Ikke under ${tab}`);
  }
});

test("logoene og fuglen er bilder, ikke knapper, og ingen sier «Du er en fugl!»", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "", missionDraft: null, codeSent: false, pendingEmail: "" };
  const login = renderApp(viewModel(state, { ...quiet, authView: "login" }));
  assert.ok(login.includes('<img class="login-logo" src="./icons/logo-liggende.png" alt="KryssAv"'), "Appens navn står i logoen på forsiden");
  assert.ok(login.includes('<h1 class="login-lead" tabindex="-1">Små oppgaver.<br>Stor <em>mestring.</em></h1>'));
  const parent = renderApp(viewModel(state, { ...quiet }));
  assert.ok(parent.includes('<img class="logo-wide" src="./icons/logo-liggende.png" alt="KryssAv"'), "Appens navn står bare i logoen");
  assert.ok(parent.includes("<h1>Familie</h1>"));
  const child = renderApp(viewModel(state, { ...quiet, role: "child" }));
  assert.ok(!child.includes("logo-"), "Barnet har fuglen ved hilsenen, ikke en logo i tillegg");
  assert.ok(child.includes('<svg class="bird calm" viewBox="0 0 220 200" aria-hidden="true">'), "Fuglen i toppen er pynt");
  for (const html of [login, parent, child]) {
    assert.ok(!html.includes("Du er en fugl"));
    assert.ok(!html.includes("bird-hello"));
    assert.ok(!html.includes("bird-hit"));
  }
});

test("fanen heter Ekstra, og inni ser barnet «ekstra oppgave», «forslag» og «ny pris», ikke «oppdrag», «anbud» og «motbud» (1.23.0)", () => {
  const fresh = () => materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { role: "child", notice: "", error: "", dbWarning: "", missionDraft: null };
  // Bare teksten barnet ser. Koden sier fortsatt «oppdrag» (data-tab og help), men det står ikke i teksten.
  // Fra 1.23.0 heter fanen Ekstra, så menyen nederst sjekkes også. «Arbeidsoppgave» er byttet ut.
  const visible = (html) => html.replace(/<[^>]*>/g, " ");
  const words = { test: (html) => /anbud|motbud|oppdrag/i.test(visible(html)) };
  const propose = (state, title) => proposeMission(state, "fugl", { title, problem: "Den er løs", solution: "Skru den fast", priceKr: 50 }).mission;

  // Før det første forslaget: skjemaet med eksemplene.
  const empty = renderApp(viewModel(fresh(), { ...quiet, tab: "oppdrag" }));
  assert.ok(empty.includes("Foreslå en ekstraoppgave") && empty.includes("Send forslaget") && empty.includes("Hvor mange kroner vil du ha?"));
  assert.match(empty, /data-tab="oppdrag"[^>]*><svg class="dock-icon"[^>]*aria-hidden="true"[\s\S]*?<\/svg><span>Ekstra<\/span>/, "Fanen heter Ekstra og har et ikon");
  assert.equal((empty.match(/class="dock-icon"/g) || []).length, 3, "Alle tre fanene har ikon");
  assert.ok(!words.test(empty), "Skjemaet sier ikke anbud");

  // Alle utfallene: venter, ny pris, nei, trukket og godkjent.
  const state = fresh();
  propose(state, "Knotten");
  const offered = propose(state, "Bilen");
  assert.equal(counterMission(state, offered.id, "40", "Bare utsiden.").ok, true);
  const refused = propose(state, "Gjerdet");
  assert.equal(rejectMission(state, refused.id, "Ikke nå.").ok, true);
  const pulled = propose(state, "Boden");
  assert.equal(withdrawMission(state, pulled.id).ok, true);
  const yes = propose(state, "Hylla");
  assert.equal(approveMission(state, yes.id, DAY).ok, true);
  const tab = renderApp(viewModel(state, { ...quiet, tab: "oppdrag" }));
  assert.ok(tab.includes(">Ny pris<"), "Merket for motbud heter Ny pris");
  assert.ok(tab.includes("Vil du gjøre det for <strong>40 kr</strong> i stedet?"));
  assert.ok(tab.includes("Dine ekstraoppgaver") && tab.includes("En voksen ser på forslaget ditt.") && tab.includes("Du trakk tilbake forslaget."));
  assert.ok(tab.includes("Den ligger i listen din under Oppgaver."));
  assert.ok(tab.includes("Svar fra en voksen:"));
  assert.ok(!words.test(tab), "Innholdet sier ikke oppdrag, anbud eller motbud");

  // Fem som venter: beskjeden i stedet for skjemaet.
  const full = fresh();
  for (const n of [1, 2, 3, 4, 5]) propose(full, `Jobb ${n}`);
  const fullTab = renderApp(viewModel(full, { ...quiet, tab: "oppdrag" }));
  assert.ok(fullTab.includes("Du har 5 forslag som venter på svar."));
  assert.ok(!words.test(fullTab));

  // «Dette vet appen om meg» på Meg, og raden i listen under Oppgaver.
  assert.ok(!words.test(renderApp(viewModel(state, { ...quiet, tab: "meg" }))), "Meg sier ikke oppdrag eller anbud");
  const list = renderApp(viewModel(state, { ...quiet, tab: "oppgaver" }));
  assert.ok(list.includes("Din ekstraoppgave"), "Raden er merket Din ekstraoppgave");
  assert.ok(!words.test(list), "Oppgaver sier ikke oppdrag");

  // Foreldrene ser hva barnet foreslår og kan foreslå en annen pris.
  const withBid = fresh();
  propose(withBid, "Knotten");
  const approve = renderApp(viewModel(withBid, { notice: "", error: "", dbWarning: "", tab: "godkjenning" }));
  assert.ok(approve.includes("Forslag fra") && approve.includes(">Foreslå pris</button>"));

  // Fra 1.25.0: et anbud uten «Hva er galt?» viser bare løsningen. Et eldre anbud viser begge.
  const noProblem = fresh();
  proposeMission(noProblem, "fugl", { title: "Grillen", solution: "Vaske risten.", priceKr: 50 });
  proposeMission(noProblem, "fugl", { title: "Hylla", problem: "Den henger skjevt.", solution: "Skru den fast.", priceKr: 30 });
  const answers = renderApp(viewModel(noProblem, { notice: "", error: "", dbWarning: "", tab: "godkjenning" }));
  const grill = answers.slice(answers.indexOf("<h3>Grillen</h3>"), answers.indexOf("</form>", answers.indexOf("<h3>Grillen</h3>")));
  assert.ok(!grill.includes("Problemet:") && grill.includes("<strong>Løsningen:</strong> Vaske risten."));
  assert.ok(answers.includes("<strong>Problemet:</strong> Den henger skjevt."));
});

test("Ekstra: svarene og forslagene først, skjemaet bak «Foreslå noe nytt» (1.23.3)", () => {
  const fresh = () => materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { role: "child", notice: "", error: "", dbWarning: "", missionDraft: null, missionFormOpen: false };
  const form = (html) => html.includes('data-form="propose-mission"');
  const button = (html) => html.includes('data-action="open-mission-form"');

  // Før det første forslaget: skjemaet med eksemplene, uten Avbryt og uten knappen.
  const empty = renderApp(viewModel(fresh(), { ...quiet, tab: "oppdrag" }));
  assert.ok(form(empty) && !button(empty));
  assert.ok(empty.includes('class="examples"') && !empty.includes('data-action="close-mission-form"'));

  // Med forslag: knappen står der skjemaet var, og forslagene står over og under den.
  const state = fresh();
  const asked = proposeMission(state, "fugl", { title: "Bilen", problem: "Den er skitten", solution: "Vaske den", priceKr: 50 }).mission;
  assert.equal(counterMission(state, asked.id, "40", "Bare utsiden.").ok, true);
  proposeMission(state, "fugl", { title: "Hylla", problem: "Den er løs", solution: "Skru den fast", priceKr: 30 });
  const closed = renderApp(viewModel(state, { ...quiet, tab: "oppdrag" }));
  assert.ok(button(closed) && !form(closed), "Skjemaet er lukket");
  assert.match(closed, /<button class="primary new-mission" type="button" data-action="open-mission-form">Foreslå noe nytt<\/button>/);
  assert.ok(closed.includes("Vil du gjøre det for") && closed.indexOf("Vil du gjøre det for") < closed.indexOf("Foreslå noe nytt"), "Svaret fra en voksen står over knappen");
  assert.ok(closed.indexOf("Foreslå noe nytt") < closed.indexOf("Dine ekstraoppgaver"));

  // Åpnet: skjemaet uten eksemplene, med to linjer per tekstfelt og Avbryt.
  const opened = renderApp(viewModel(state, { ...quiet, tab: "oppdrag", missionFormOpen: true }));
  assert.ok(form(opened) && !button(opened));
  assert.ok(!opened.includes('class="examples"'), "Eksemplene vises bare før det første forslaget");
  assert.ok(opened.includes('data-action="close-mission-form">Avbryt</button>'));
  // Fra 1.25.0 er «Hva er galt?» borte. Tittelen sier det samme.
  assert.equal((opened.match(/<textarea name="solution" rows="2"/g) || []).length, 1);
  assert.ok(!opened.includes("Hva er galt?") && !opened.includes('name="problem"'), "Feltet for problemet er borte");
  assert.ok(opened.includes("Hva vil du gjøre?") && opened.includes("Hvordan vil du gjøre det?") && opened.includes("Hvor mange kroner vil du ha?"));
  assert.ok(!opened.includes("hva som er galt"), "Hjelpeteksten spør ikke om hva som er galt");

  // Noe som ikke kom frem, holder skjemaet åpent med teksten i.
  const draft = renderApp(viewModel(state, { ...quiet, tab: "oppdrag", missionDraft: { title: "Grillen", problem: "", solution: "", priceKr: "" } }));
  assert.ok(form(draft) && draft.includes('value="Grillen"'));

  // Fem som venter: beskjeden, ikke knappen og ikke skjemaet.
  const full = fresh();
  for (const n of [1, 2, 3, 4, 5]) proposeMission(full, "fugl", { title: `Jobb ${n}`, problem: "Løs", solution: "Fast", priceKr: 10 });
  const fullTab = renderApp(viewModel(full, { ...quiet, tab: "oppdrag", missionFormOpen: true }));
  assert.ok(fullTab.includes("Du har 5 forslag som venter på svar.") && !form(fullTab) && !button(fullTab));
});

// PERF-07 (1.20.0): bildet ligger bare på oppgaven i katalogen. Uken har ingen kopi, men viser bildet derfra.
test("uken viser bildet fra katalogen, og en gammel kopi bare når oppgaven er borte", () => {
  const PICTURE = "data:image/jpeg;base64,QUJD";
  const OLD = "data:image/jpeg;base64,R0FNTUVM";
  const state = blankState();
  state.chores[0].instructionImage = PICTURE;
  materialize(state, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const item = state.instances.find((other) => other.periodId === period.id && other.choreId === state.chores[0].id);
  assert.equal(item.instructionImage, null, "uken har ingen kopi av bildet");
  const html = renderApp(viewModel(state, { role: "child", expandedId: item.id, notice: "", error: "", dbWarning: "" }));
  assert.ok(html.includes(PICTURE), "barnet ser bildet fra katalogen");

  // En uke fra før 1.20.0 har en kopi. Den vises bare når oppgaven ikke lenger står i katalogen.
  item.instructionImage = OLD;
  const shown = renderApp(viewModel(state, { role: "child", expandedId: item.id, notice: "", error: "", dbWarning: "" }));
  assert.ok(shown.includes(PICTURE) && !shown.includes(OLD), "katalogen går foran kopien");
  state.chores = state.chores.filter((chore) => chore.id !== item.choreId);
  const gone = renderApp(viewModel(state, { role: "child", expandedId: item.id, notice: "", error: "", dbWarning: "" }));
  assert.ok(gone.includes(OLD), "kopien vises når oppgaven er borte fra katalogen");
});

// PERF-10 (fra 1.20.0): Uker og utbetalingene viser de siste, og resten bak «Vis eldre».
function longHistory() {
  let state = blankState();
  let day = TEST_PLAN.anchorDate;
  for (let step = 0; step < 40; step += 1) {
    materialize(state, day);
    day = addDays(day, 7);
  }
  materialize(state, day);
  const child = childrenOf(state)[0];
  for (let index = 0; index < HISTORY_SHOWN + 3; index += 1) {
    state.payouts.push({ id: `u-${index}`, childId: child.id, periodId: null, amountKr: 10, bonusKr: 0, paid: true, paidAt: "2026-01-01T00:00:00Z", payer: null, detail: [], createdAt: `2026-01-${String(index + 1).padStart(2, "0")}T12:00:00Z` });
  }
  state.payouts.push({ id: "u-apen", childId: child.id, periodId: null, amountKr: 10, bonusKr: 0, paid: false, payer: null, detail: [], createdAt: "2025-06-01T12:00:00Z" });
  return { state, day };
}

test("Uker viser de siste 12 tidligere ukene, og resten bak «Vis eldre uker»", () => {
  const { state, day } = longHistory();
  const quiet = { notice: "", error: "", dbWarning: "", today: day, tab: "uker" };
  const html = renderApp(viewModel(state, quiet));
  const total = Object.values(state.periods).filter((period) => period.end < day).length;
  const history = page => page.slice(page.indexOf("<h3>Tidligere uker</h3>"));
  assert.equal(html.split("Betaling denne uken").length, 2);
  assert.ok(total > HISTORY_SHOWN, `${total} uker`);
  assert.equal((history(html).match(/<details>/g) || []).length, HISTORY_SHOWN);
  assert.match(html, new RegExp(`data-action="show-older" data-list="weeks">Vis eldre uker \\(${total - HISTORY_SHOWN}\\)`));
  const all = renderApp(viewModel(state, { ...quiet, showOlder: new Set(["weeks"]) }));
  assert.equal((history(all).match(/<details>/g) || []).length, total);
  assert.ok(!all.includes("Vis eldre uker"));
  assert.equal((all.match(/data-older-start="weeks"/g) || []).length, 1);
});

test("Penger viser alt som ikke er betalt, og de siste 12 som er betalt", () => {
  const { state, day } = longHistory();
  const quiet = { notice: "", error: "", dbWarning: "", today: day, tab: "penger" };
  const html = renderApp(viewModel(state, quiet));
  assert.ok(html.includes("Til utbetaling"), "den som ikke er betalt, er med selv om den er eldst");
  assert.equal((html.match(/>Betalt</g) || []).length, HISTORY_SHOWN);
  assert.match(html, /data-list="payouts">Vis eldre utbetalinger \(3\)/);
  const all = renderApp(viewModel(state, { ...quiet, showOlder: new Set(["payouts"]) }));
  assert.equal((all.match(/>Betalt</g) || []).length, HISTORY_SHOWN + 3);
  assert.ok(!all.includes("Vis eldre utbetalinger"));
  assert.match(all, /data-older-start="payouts"/);
});

// SEC-14: i en annen side vises bare en lenke som åpner appen i en egen fane.
test("appen i en ramme viser bare en lenke til en egen fane", () => {
  const html = renderFramed(`https://eksempel.test/kryssav/${EVIL}`);
  assert.match(html, /Åpne KryssAv i et eget vindu/);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /<img|<script|"><|data-action|<form|<button/);
});

// 1.22.0: KryssAv sender ingen e-post når en adresse legges inn. Forelderen sender invitasjonen selv.
test("invitasjonen sier hvem, hvilken familie og hva de skal trykke", () => {
  const url = "https://eksempel.test/kryssav/";
  const parent = inviteMessage({ familyName: "Berg", email: "ola@example.com", role: "parent", displayName: "Ola", url, codeLogin: true });
  assert.equal(parent.title, "Invitasjon til KryssAv");
  assert.match(parent.text, /^Hei, Ola! Du er invitert som forelder i «Berg» i KryssAv/);
  assert.ok(parent.text.includes("trykk «Jeg er forelder» og logg inn med ola@example.com"));
  assert.ok(parent.text.includes("trykker «Bli med»"));
  assert.ok(!parent.text.includes(url), "Lenken sendes for seg, så delingsmenyen ikke viser den to ganger");
  assert.equal(parent.full, `${parent.text}\n\n${url}`);

  const child = inviteMessage({ familyName: "", email: "fugl@example.com", role: "child", displayName: "", url, codeLogin: false });
  assert.match(child.text, /^Hei! Du er invitert i familien vår i KryssAv/);
  assert.ok(child.text.includes("trykk «Jeg er barn» og logg inn med"));
  const phone = inviteMessage({ familyName: "Berg", email: "fugl@example.com", role: "child", displayName: "Fugl", url, codeLogin: true });
  assert.ok(phone.text.includes("trykk «Jeg er barn» og så «Logg inn med e-post»"));
});

test("Del står på ventende invitasjoner, og boksen vises etter Lag invitasjon", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Berg" }, DAY);
  state.allowedEmails = [
    { email: "nils@example.com", role: "parent", displayName: "Nils", childId: null },
    { email: "ola@example.com", role: "parent", displayName: "Ola", childId: null },
  ];
  const quiet = { tab: "mer", morePage: "familien", inviteAdultId: "new", parentEmails: ["nils@example.com"], notice: "", error: "", dbWarning: "", email: "Nils@Example.com", appUrl: "https://eksempel.test/kryssav/" };
  const list = renderApp(viewModel(state, quiet));
  assert.ok(list.includes('data-action="share-invite" data-email="ola@example.com"'));
  assert.ok(!list.includes('data-action="share-invite" data-email="nils@example.com"'), "Ikke Del på sin egen e-post");
  assert.ok(!list.includes("invite-share"), "Boksen vises bare rett etter Legg til");

  const phone = renderApp(viewModel(state, { ...quiet, invite: "ola@example.com", canShare: true }));
  assert.ok(phone.includes("<strong>Ola</strong> er invitert som forelder."));
  assert.ok(phone.includes("KryssAv sender ingen e-post om det."));
  assert.ok(phone.includes('<button class="primary" type="button" data-action="share-invite" data-email="ola@example.com">Del invitasjonen</button>'));
  assert.ok(phone.includes('data-action="copy-invite" data-email="ola@example.com"'));

  const desktop = renderApp(viewModel(state, { ...quiet, invite: "ola@example.com", canShare: false }));
  assert.ok(!desktop.includes('class="primary" type="button" data-action="share-invite"'), "Uten delingsmeny: bare kopier og e-post");
  const href = desktop.match(/href="(mailto:[^"]+)"/)[1].replaceAll("&amp;", "&");
  const mail = new URL(href);
  assert.equal(decodeURIComponent(mail.pathname), "ola@example.com");
  const message = inviteMessage({ familyName: "Berg", email: "ola@example.com", role: "parent", displayName: "Ola", url: quiet.appUrl, codeLogin: false });
  assert.equal(mail.searchParams.get("subject"), message.title);
  assert.equal(mail.searchParams.get("body"), message.full);

  // En adresse som er fjernet, eller som ikke finnes, gir ingen boks.
  assert.ok(!renderApp(viewModel(state, { ...quiet, invite: "borte@example.com", canShare: true })).includes("invite-share"));
});

test("invitasjonen gjør fritekst til tekst", () => {
  const { state } = evilState();
  state.allowedEmails.push({ email: "ola@example.com", role: "child", displayName: EVIL, childId: childrenOf(state)[0].id });
  for (const invite of [EVIL, "ola@example.com"]) {
    for (const canShare of [true, false]) {
      assertSafe(renderApp(viewModel(state, { tab: "mer", morePage: "familien", inviteAdultId: "new", invite, canShare, appUrl: `https://eksempel.test/${EVIL}` })), `invitasjon ${canShare}`);
    }
  }
});

// 1.22.0: paringstall. Telefonen viser tallet, spør om familien stemmer, eller gir et nytt tall.
test("telefonen til barnet viser tallet og spør om familien stemmer", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "", email: "", authView: "denied", anonymous: true, codeLogin: true, pendingEmail: "", missionDraft: null };
  const fresh = renderApp(viewModel(state, quiet));
  assert.ok(fresh.includes('data-action="new-pairing">Vis et tall</button>') && fresh.includes('data-form="join-code"'));

  const waiting = renderApp(viewModel(state, { ...quiet, pairing: { number: "048213", until: "18:15", status: "waiting" } }));
  assert.ok(waiting.includes('<p class="pair-number" aria-label="Tallet er 0 4 8 2 1 3">048 213</p>'));
  assert.ok(waiting.includes("Venter på en voksen") && waiting.includes("Tallet gjelder til kl. 18:15."));
  assert.ok(waiting.includes("Den voksne skriver tallet inn på sin telefon."));
  assert.ok(waiting.includes("For voksne: åpne Mer → Familien → Barn, velg barnets navn og trykk «Skriv inn tall fra barnets telefon»."), "Tallet skrives på kortet til barnet (1.34.0)");
  assert.ok(waiting.includes('data-action="new-pairing">Nytt tall</button>') && waiting.includes('data-form="join-code"'));
  assert.ok(!waiting.includes('data-action="confirm-pairing"'), "Ingen ja før en voksen har skrevet tallet");

  const offered = renderApp(viewModel(state, { ...quiet, pairing: { number: "048213", status: "offered", familyName: "Berg", childName: "Mia", parentName: "Kari" } }));
  assert.ok(offered.includes('<h1 tabindex="-1">Er dette familien din?</h1>'));
  assert.ok(offered.includes("<strong>Kari</strong> vil koble telefonen til <strong>Berg</strong> som <strong>Mia</strong>."));
  assert.ok(offered.includes('data-action="confirm-pairing">Ja, det stemmer</button>') && offered.includes('data-action="decline-pairing">Nei</button>'));
  assert.ok(!offered.includes("048 213"), "Tallet trengs ikke lenger");
  const anonymousParent = renderApp(viewModel(state, { ...quiet, pairing: { status: "offered", familyName: "Berg", childName: "Mia", parentName: "" } }));
  assert.ok(anonymousParent.includes("En voksen vil koble telefonen til <strong>Berg</strong>"));

  const expired = renderApp(viewModel(state, { ...quiet, pairing: { number: "048213", status: "expired" } }));
  assert.ok(expired.includes("Tallet virker ikke lenger") && expired.includes('data-action="new-pairing">Nytt tall</button>'));

  // Uten codeLogin finnes ikke tallet. Da gjelder bare koden.
  const noCodes = renderApp(viewModel(state, { ...quiet, codeLogin: false, pairing: { number: "048213", status: "waiting" } }));
  assert.ok(!noCodes.includes("pair-number") && !noCodes.includes("new-pairing") && noCodes.includes('data-form="join-code"'));

  for (const status of ["waiting", "offered", "expired"]) {
    const pairing = { number: EVIL, until: EVIL, status, familyName: EVIL, childName: EVIL, parentName: EVIL };
    assertSafe(renderApp(viewModel(state, { ...quiet, pairing })), `tall ${status}`);
  }
});

test("forelderen skriver tallet på kortet til barnet under Barna (1.34.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const child = childrenOf(state)[0];
  const quiet = { tab: "mer", morePage: "familien", screen: { type: "child", child }, notice: "", error: "", dbWarning: "", email: "nils@example.com" };
  const without = renderApp(viewModel(state, { ...quiet, addWay: "number" }));
  assert.ok(!without.includes('data-form="pair-phone"') && !without.includes('data-way="number"'), "Bare når innlogging uten e-post er slått på");
  assert.ok(!without.includes('data-form="add-email"') && !without.includes('data-form="make-code"'), "Et ukjent valg gir ingen skjema");
  const mer = renderApp(viewModel(state, { ...quiet, codeLogin: true, addWay: "number" }));
  assert.ok(mer.includes('<form class="stack" data-form="pair-phone">'));
  assert.ok(mer.includes(`<input type="hidden" name="childId" value="${child.id}">`), "Barnet er valgt");
  assert.ok(mer.includes(`<span>Tallet på telefonen til ${child.name}</span><input name="number" required inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="123 456">`));
  const card = mer.slice(mer.indexOf('id="child-phone"'), mer.indexOf("</section>", mer.indexOf('id="child-phone"')));
  assert.ok(card.includes('data-form="pair-phone"') && !card.includes("<select"), "Ingen «Hvilket barn?»");
  assert.ok(mer.indexOf('data-way="number"') < mer.indexOf('data-way="code"'), "Tallet før koden");
  assert.ok(!mer.includes('data-form="make-code"') && !mer.includes('data-form="add-email"'), "Bare ett skjema om gangen");
  assert.ok(!mer.includes("Nå står familien på telefonen"));
  const paired = renderApp(viewModel(state, { ...quiet, codeLogin: true, addWay: "number", paired: { childName: "Mia", count: 0 } }));
  assert.ok(paired.includes("Nå står familien på telefonen til <strong>Mia</strong>. Trykk «Ja, det stemmer» der."));
  assert.ok(paired.includes("Når det er gjort, kommer telefonen i listen over."));
  // Under Konto er tallet borte. Det er bare for et barn.
  const account = renderApp(viewModel(state, { ...quiet, screen: null, morePage: "konto", codeLogin: true, addWay: "number" }));
  assert.ok(!account.includes('data-form="pair-phone"') && !account.includes('data-way="number"'));
  const { state: evil } = evilState();
  assertSafe(renderApp(viewModel(evil, { tab: "mer", screen: { type: "child", child: childrenOf(evil)[0] }, addWay: "number", codeLogin: true, paired: { childName: EVIL, count: 0 } })), "tall under Barna");
});

// 1.69.0: løpende godkjenning – barnet kan sende inn ferdige oppgaver uten å stenge resten av uken.
test("Send inn: ingen knapp før noe er huket av, tydelig hovedknapp med melding om åpen uke (1.69.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const week = state.instances.filter((item) => item.periodId === period.id && item.status === "open");
  assert.ok(week.length > 2 && period.end > DAY, "Testen trenger en uke med flere oppgaver som ikke er over");
  const child = (today) => renderApp(viewModel(state, { role: "child", notice: "", error: "", dbWarning: "", today }));
  const submit = (html) => html.match(/<button class="([^"]*)" type="button" data-action="submit-week"[^>]*>([\s\S]*?)<\/button>/);

  const none = child(DAY);
  assert.equal(submit(none), null, "Ingen knapp før noe er huket av");
  assert.ok(!none.includes("Huk av det du har gjort"), "Den grå knappen er borte");
  assert.match(none, /class="card week-help"[\s\S]*Slik virker uken/, "Reglene for uken står under Oppgaver");

  toggleInstance(state, week[0].id);
  const early = submit(child(DAY));
  assert.ok(early, "Knappen kommer når noe er huket av");
  assert.equal(early[1], "primary sticky above-dock");
  assert.match(early[2], /Send 1 oppgave til godkjenning/);
  assert.match(early[2], /Resten av uken forblir åpen/);
  assert.doesNotMatch(child(DAY), /class="week-confirm"/);

  for (const item of week.slice(1)) toggleInstance(state, item.id);
  const ready = submit(child(DAY));
  assert.equal(ready[1], "primary sticky above-dock", "Når alt er huket av, er den fast over menyen");
  assert.match(ready[2], /^Send til godkjenning · /);
  assert.doesNotMatch(ready[2], /Resten av uken forblir åpen/);
});

test("Meg: fuglen, pengene og sparemålet, og resten under en lukket Innstillinger nederst (1.23.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const meg = (overrides = {}) => renderApp(viewModel(state, { role: "child", notice: "", error: "", dbWarning: "", tab: "meg", ...overrides }));
  const closed = meg();
  assert.ok(!closed.includes("Slik virker uken"), "Reglene for uken står under Oppgaver, ikke på Meg");
  assert.ok(closed.includes('<details class="card settings">'), "Innstillinger er lukket");
  const at = closed.indexOf('class="card settings"');
  for (const part of ["Til utbetaling", "Lag sparemål"]) assert.ok(closed.includes(part) && closed.indexOf(part) < at, `${part} står over Innstillinger`);
  for (const part of ["Påminn meg", "Dette vet appen om meg", "Logg ut", "Innlogget som"]) {
    assert.ok(closed.indexOf(part) > at, `${part} ligger under Innstillinger`);
  }
  assert.ok(meg({ settingsOpen: true }).includes('<details class="card settings" open>'), "Står åpen når den er åpnet");
});

test("Beskjeden etter «Lagre påminnelse» står ved knappen nederst, ikke øverst på siden (1.23.1)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const meg = (overrides = {}) => renderApp(viewModel(state, { role: "child", notice: "", error: "", dbWarning: "", tab: "meg", settingsOpen: true, ...overrides }));
  const placed = meg({ notice: "Påminnelsen er lagret.", notePlace: "reminder" });
  const save = placed.indexOf('data-action="save-reminder"');
  const note = placed.indexOf('<div class="note ok placed" role="status">Påminnelsen er lagret.</div>');
  assert.ok(save > 0 && note > save, "Beskjeden står etter knappen, i kortet");
  assert.equal(placed.split("Påminnelsen er lagret.").length - 1, 1, "Beskjeden står bare ett sted");
  const failed = meg({ error: "Kunne ikke lagre.", notePlace: "reminder" });
  assert.ok(failed.indexOf('<div class="note placed" role="alert">Kunne ikke lagre.</div>') > failed.indexOf('data-action="save-reminder"'), "En feil står også ved knappen");
  const top = meg({ notice: "Du er med i familien." });
  assert.ok(top.indexOf("Du er med i familien.") < top.indexOf("Til utbetaling"), "Uten sted står beskjeden øverst som før");
  assert.ok(!top.includes("placed"));
});

test("Oppgaver: uken på én linje, og «Endre rekkefølge» under oppgavene (1.23.2)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const html = (overrides = {}) => renderApp(viewModel(state, { role: "child", notice: "", error: "", dbWarning: "", ...overrides }));
  const one = html();
  assert.match(one, /<p class="week-line">Siste dag [^<]+<\/p>/, "Siste dag står på én linje");
  assert.ok(!one.includes("denne uken</strong>"), "«Du er hos … denne uken» står ikke over listen");
  const progress = one.slice(one.indexOf('<section class="progress">'), one.indexOf("</section>", one.indexOf('<section class="progress">')));
  assert.ok(!progress.includes("reorder"), "«Endre rekkefølge» står ikke ved fremdriften");
  const rows = [...one.matchAll(/<article class="chore/g)];
  const button = one.indexOf('data-action="reorder"');
  assert.ok(button > rows.at(-1).index, "«Endre rekkefølge» står etter oppgavene");
  assert.match(html({ families: [{ id: "f-1" }, { id: "f-2" }] }), /<p class="week-line">Hos [^<]+ · siste dag [^<]+<\/p>/, "Med flere familier står hjemmet med");
  assert.match(html({ today: period.end }), /<p class="week-line">Siste dag i dag<\/p>/);
});

test("Oppgaver: like kopier på én rad med én boks per gang, og en egen sjekkliste per gang", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const week = () => state.instances.filter((item) => item.periodId === period.id);
  const html = (overrides = {}) => renderApp(viewModel(state, { role: "child", notice: "", error: "", dbWarning: "", ...overrides }));
  const rowOf = (page, title) => {
    const at = page.indexOf(`<span class="row-title">${title}</span>`);
    return page.slice(page.lastIndexOf("<article", at), page.indexOf("</article>", at));
  };
  const dishes = week().filter((item) => item.title === "Ta ut av oppvaskmaskin").sort(instanceSort);

  const one = html();
  assert.equal((one.match(/<article class="chore/g) || []).length, 5, "Sju oppgaver på fem rader");
  assert.ok(!one.includes("(1/2)") && !one.includes("(2/2)"), "Barnet ser ikke (1/2)");
  assert.ok(one.includes("2 punkter") && !one.includes("0 av 2 punkter"));
  const row = rowOf(one, "Ta ut av oppvaskmaskin");
  assert.match(row, /class="chore row-item open copies /);
  assert.equal((row.match(/data-action="checklist"/g) || []).length, 2, "Én boks per gang");
  assert.ok(row.includes('<span class="checks">'));
  assert.ok(row.includes('<strong class="row-kr">50 kr per gang</strong> · <span class="part">0 av 2 ganger</span>'));
  assert.ok(row.includes('aria-label="Ikke ferdig: Ta ut av oppvaskmaskin, 1. gang. Vis sjekkliste"') && row.includes('aria-label="Ikke ferdig: Ta ut av oppvaskmaskin, 2. gang. Vis sjekkliste"'));
  assert.ok(row.includes(`data-id="${dishes[0].id}"`) && row.includes(`data-id="${dishes[1].id}"`), "Hver boks er sin egen oppgave");

  // Én gang er gjort: raden er ikke ferdig, og punktene i den åpnede raden gjelder 2. gang.
  toggleInstance(state, dishes[0].id);
  const half = rowOf(html({ expandedId: dishes[1].id }), "Ta ut av oppvaskmaskin");
  assert.ok(half.includes("1 av 2 ganger") && !half.includes(" checked "), "Raden er hvit til begge er gjort");
  assert.ok(half.includes('<p class="criteria-turn">2. gang · Kryss av hvert punkt</p>'));
  assert.match(half, new RegExp(`data-action="criterion" data-id="${dishes[1].id}"[^>]*aria-pressed="false"[^>]*><span class="box" aria-hidden="true"></span><span>Alt er tatt ut</span>`), "Punktet har en tom boks");
  toggleCriterion(state, dishes[1].id, "Alt er tatt ut");
  const started = rowOf(html({ expandedId: dishes[1].id }), "Ta ut av oppvaskmaskin");
  const first = rowOf(html({ expandedId: dishes[0].id }), "Ta ut av oppvaskmaskin");
  assert.ok(first.includes("1. gang · Kryss av hvert punkt"));
  assert.equal(first.split('aria-pressed="true"').length - 1, 2);
  assert.ok(started.includes("1 av 2 punkter"), "Punktene vises når barnet har begynt");
  assert.match(started, /class="on"[^>]*aria-pressed="true"[^>]*><span class="box" aria-hidden="true"><\/span><span>Alt er tatt ut<\/span>/);
  assert.ok(!started.includes("✓"), "Haken er i boksen, ikke i teksten");
  toggleCriterion(state, dishes[1].id, "Bestikk i skuffen");
  const both = rowOf(html(), "Ta ut av oppvaskmaskin");
  assert.ok(both.includes("2 av 2 ganger") && both.includes(" checked ") && !both.includes("punkter"));

  // «Endre rekkefølge»: pilene flytter hele raden, uten bokser.
  const moving = rowOf(html({ reorder: true }), "Ta ut av oppvaskmaskin");
  assert.equal((moving.match(/data-action="up"/g) || []).length, 1);
  assert.ok(!moving.includes('data-action="toggle"'));

  // En kopi med et annet beløp står alene, med «2. gang av 2» under navnet.
  dishes[1].amountKr = 60;
  const apart = html();
  assert.equal((apart.match(/<article class="chore/g) || []).length, 6);
  assert.ok(apart.includes('<strong class="row-kr">60 kr</strong> · <span class="part">2. gang av 2</span>'));
  dishes[1].amountKr = 50;

  // Sendt inn: samme rad under Venter, med to haker til å se på.
  assert.equal(submitWeek(state, period.id, DAY).ok, true);
  const sent = rowOf(html(), "Ta ut av oppvaskmaskin");
  assert.ok(sent.includes("Til godkjenning") && sent.includes("2 ganger"));
  assert.equal((sent.match(/class="check is-static"/g) || []).length, 2);
});

test("Meg: lommeboken viser «Til utbetaling» og resten bak «Se mer» (1.23.2)", () => {
  const { state, week } = (() => {
    const s = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
    const p = Object.values(s.periods).find((item) => item.start <= DAY && item.end >= DAY);
    return { state: s, week: s.instances.filter((item) => item.periodId === p.id && item.status === "open") };
  })();
  const meg = (overrides = {}) => renderApp(viewModel(state, { role: "child", notice: "", error: "", dbWarning: "", tab: "meg", ...overrides }));
  const closed = meg();
  const wallet = closed.slice(closed.indexOf('<section class="card wallet child-wallet"'), closed.indexOf("</section>", closed.indexOf("child-wallet")));
  assert.match(wallet, /<h3>Til utbetaling<\/h3>/);
  assert.doesNotMatch(wallet, /Reiret|class="nest"/);
  assert.match(wallet, /aria-expanded="false" aria-controls="help-lommebok">Se mer<\/button>/);
  assert.match(wallet, /id="help-lommebok" hidden>[\s\S]*Godkjent[\s\S]*totalt/, "Godkjent beløp og totalen står bak «Se mer»");
  assert.ok(!wallet.includes("Til godkjenning"), "Ingenting venter");
  const open = meg({ helpOpen: new Set(["lommebok"]) });
  assert.match(open, /aria-expanded="true" aria-controls="help-lommebok">Se mindre<\/button>/);
  assert.match(open, /id="help-lommebok" >/, "Åpen når den er åpnet");
  toggleInstance(state, week[0].id);
  submitWeek(state, week[0].periodId);
  assert.match(meg(), /<h3>Til godkjenning<\/h3>\s*<p class="wallet-num">\d+\s?kr/, "Det som venter, står synlig");
  const parent = renderApp(viewModel(state, { role: "parent", notice: "", error: "", dbWarning: "", tab: "penger" }));
  assert.match(parent, /<dt>Til godkjenning<\/dt><dd>\d+\s?kr<\/dd>/, "Forelderen ser beløpet til godkjenning");
  assert.ok(!parent.includes("help-lommebok"));
});

test("De voksnes meny har ikon over ordet, og tallet på Godkjenn står etter ordet (1.23.5)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const week = state.instances.filter((item) => item.periodId === period.id);
  toggleInstance(state, week[0].id);
  toggleInstance(state, week[1].id);
  submitWeek(state, period.id, DAY);
  const quiet = { role: "parent", notice: "", error: "", dbWarning: "" };
  const html = renderApp(viewModel(state, { ...quiet, tab: "oppgaver" }));
  const dock = html.slice(html.indexOf('<nav class="dock'), html.indexOf("</nav>", html.indexOf('<nav class="dock')));
  assert.match(dock, /<nav class="dock icons five" aria-label="Sider">/);
  assert.equal((dock.match(/class="dock-icon"/g) || []).length, 5, "Alle fem fanene har ikon");
  for (const word of ["Oversikt", "Oppgaver", "Godkjenn", "Penger", "Mer"]) {
    assert.match(dock, new RegExp(`<svg class="dock-icon"[^>]*aria-hidden="true"[\\s\\S]*?</svg><span>${word}</span>`), `${word} har ikon over ordet`);
  }
  // Tallet står etter ordet, så skjermleseren sier «Godkjenn 2». CSS flytter det opp på ikonet.
  assert.match(dock, /<span>Godkjenn<\/span> <span class="dot badge">2<\/span>/);
  assert.match(dock, /data-tab="oppgaver" class="on" aria-current="page"/);
  const empty = renderApp(viewModel(materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY), { ...quiet, tab: "oppgaver" }));
  assert.ok(!empty.includes('class="dot badge"'), "Ingen prikk når ingenting venter");
});

// 1.26.0: Mer er en meny med fire korte sider. Hver side har høyst én Lagre.
test("Mer har Familien, Varsler og Konto og personvern, og Familie samler barn, foreldre og felles innstillinger", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Mamma og Nils" }, DAY);
  const quiet = { tab: "mer", notice: "", error: "", dbWarning: "", email: "nils@example.com" };
  const menu = renderApp(viewModel(state, quiet));
  const pages = [...menu.matchAll(/data-action="more-page" data-page="([a-z]+)"/g)].map((match) => match[1]);
  assert.deepEqual(pages, MORE_PAGES);
  assert.ok(menu.includes("Mamma og Nils · 2 foreldre · 1 barn"));
  assert.ok(!menu.includes('data-page="barna"'));
  // Raden for Varsler sier om varsler er på for denne telefonen (1.30.0).
  assert.ok(menu.includes('<span class="row-sub">Bare når du er logget inn</span>'), "Uten vm.push er det som i prøvemodus");
  const rowFor = (offer) => renderApp(viewModel(state, { ...quiet, push: { offer } }));
  assert.ok(rowFor("on").includes('<span class="row-sub">På for denne telefonen</span>'));
  assert.ok(rowFor("off").includes('<span class="row-sub">Av på denne telefonen</span>'));
  assert.ok(rowFor("setup").includes('<span class="row-sub">Ikke satt opp ennå</span>'));
  for (const offer of ["install", "unsupported", "denied"]) assert.ok(rowFor(offer).includes('<span class="row-sub">Ikke på denne telefonen</span>'), offer);
  assert.ok(menu.includes("Konto, eksport (CSV/JSON) og personvern"));
  assert.ok(menu.includes('data-action="logout"') && menu.includes("Innlogget som nils@example.com · Forelder"));
  for (const form of ["save-settings", "add-email", "make-code", "delete-family"]) assert.ok(!menu.includes(`data-form="${form}"`), `Menyen har ikke ${form}`);
  assert.ok(!menu.includes('data-action="more-back"'), "Menyen har ingen Tilbake");
  const local = renderApp(viewModel(state, { ...quiet, mode: "local" }));
  assert.ok(local.includes("Prøvemodus · lagres bare på denne enheten") && !local.includes('data-action="logout"'));
  // Ventende foreldreinvitasjon vises under Familien i Mer-menyen (1.74.0).
  const withInvite = structuredClone(state);
  withInvite.allowedEmails.push({ email: "mamma@example.com", role: "parent", displayName: "Mamma", childId: null });
  const inviteMenu = renderApp(viewModel(withInvite, { ...quiet, parentEmails: ["nils@example.com"] }));
  assert.ok(inviteMenu.includes("1 invitert"));
  // Oversikt har snarvei til både Ekstrajobb og Gi en bonus (1.74.0).
  const over = renderApp(viewModel(state, { ...quiet, tab: "oversikt" }));
  assert.ok(over.includes('data-action="new-one-off"') && over.includes('data-action="new-bonus"'));

  const page = (morePage) => renderApp(viewModel(state, { ...quiet, morePage }));
  for (const morePage of MORE_PAGES) {
    const html = page(morePage);
    assert.ok(html.includes(`<div class="more-page" data-page="${morePage}">`));
    assert.ok(html.includes('<button class="text-btn" type="button" data-action="more-back">Tilbake til Mer</button>'));
    assert.ok((html.match(/data-form="save-settings"/g) || []).length === ({ familien: 1, varsler: 1, konto: 0 }[morePage]), `Skjemaer på ${morePage}`);
    // Siden viser ikke menyen. Konto har bare «Gå til Barna», der et barn kobles til (1.34.0).
    const links = [...html.matchAll(/data-action="more-page" data-page="([a-z]+)"/g)].map((match) => match[1]);
    assert.deepEqual(links, morePage === "konto" ? ["familien"] : [], "Siden viser ikke menyen");
  }
  const family = page("familien");
  assert.ok(family.includes('data-form="save-settings" data-page="familien"') && family.includes(">Lagre felles innstillinger</button>"));
  assert.ok(family.includes('name="familyName"') && family.includes('name="autoSubmit"') && !family.includes('name="reminderHour"'));
  assert.ok(family.includes('data-action="edit-child" data-id="fugl"') && family.includes('data-action="new-child"'));
  assert.ok(family.includes("<h3>Foreldre</h3>") && family.includes("<h3>Felles innstillinger</h3>"));
  const notify = page("varsler");
  assert.ok(notify.includes('data-form="save-settings" data-page="varsler"') && notify.includes(">Lagre påminnelsen</button>"));
  assert.ok(notify.includes('name="reminderHour"') && !notify.includes('name="familyName"'));
  const account = page("konto");
  assert.ok(!account.includes('data-form="add-email"') && account.includes('data-action="export-data"'));
  assert.ok(account.includes('data-form="delete-family"') && account.includes("Bli med i en annen familie med kode"));
  assert.ok(!account.includes('data-action="logout"'), "Logg ut står på menyen");
  // En ukjent side gir menyen.
  assert.ok(page("tull").includes('data-action="more-page" data-page="familien"'));
});

// 1.29.0: ntfy er fjernet. 1.30.0: varsler på telefonen. Hver voksen slår dem på for sin egen telefon.
test("Varsler har ingen ntfy, ingen emner og ikke den gamle testknappen (1.29.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Mamma og Nils" }, DAY);
  const quiet = { tab: "mer", morePage: "varsler", notice: "", error: "", dbWarning: "", push: { offer: "off" } };
  const page = renderApp(viewModel(state, quiet));
  for (const gone of ["ntfy", "Emne for", 'data-action="test-notify"', 'data-action="topic"', 'data-action="copy-topic"', 'class="steps"', "adultTopic-"]) {
    assert.ok(!page.includes(gone), `Varsler har ikke ${gone}`);
  }
  assert.equal((page.match(/data-form="save-settings"/g) || []).length, 1);
  assert.ok(page.indexOf('name="reminderWeekday"') < page.indexOf(">Lagre påminnelsen</button>"));
  // Fra 1.32.0 kommer påminnelsen som varsel. Det står ved tidene, også påminnelsen om betaling.
  assert.ok(page.includes("<h3>Påminnelse</h3>") && page.includes("Barna får påminnelsen som varsel på sin egen telefon"));
  assert.ok(page.includes("Er en ukelønn ikke markert som betalt dagen etter, får de voksne med varsler på en påminnelse"));
  assert.ok(!page.includes("sendes ikke ennå"));
  // Barneskjemaet har påminnelsen, men ikke noe emne.
  const child = renderApp(viewModel(state, { ...quiet, screen: { type: "child", child: childrenOf(state)[0] } }));
  assert.ok(child.includes("<summary>Påminnelse") && child.includes('name="reminderHour"'));
  assert.ok(child.includes("<span>Dag og tid</span>") && !child.includes("<span>Påminnelse</span>"), "Overskriften står ikke to ganger");
  assert.ok(!child.includes("ntfy") && !child.includes('name="ntfyTopic"') && !child.includes("Varsel på telefonen"));
  // Personvernet nevner ikke ntfy eller emner.
  const account = renderApp(viewModel(state, { ...quiet, morePage: "konto" }));
  assert.ok(!account.includes("ntfy") && !account.includes("emne"));
  // Fra 1.32.0 kommer påminnelsen til barnet som varsel, og det står. Fra 1.31.0 har barnet en egen knapp for varsler.
  const kid = renderApp(viewModel(state, { tab: "meg", role: "child", notice: "", error: "", dbWarning: "" }));
  assert.ok(kid.includes("Påminnelsen kommer som varsel på telefonen når varsler er på. Du får den på dagen du velger og på siste dag i uken, hvis du har noe igjen."));
  assert.ok(!kid.includes("sendes ikke ennå"));
  assert.ok(!kid.includes("Du får ingen varsler ennå"));
});

test("Barnet slår på varsler under Meg og Innstillinger, med egne tekster (1.31.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Mamma og Nils" }, DAY);
  const quiet = { tab: "meg", role: "child", notice: "", error: "", dbWarning: "" };
  const page = (offer, extra = {}) => renderApp(viewModel(state, { ...quiet, push: { offer }, ...extra }));
  const buttons = (html) => [...html.matchAll(/data-action="(push-[a-z]+)"/g)].map((match) => match[1]);

  const off = page("off");
  assert.deepEqual(buttons(off), ["push-on"]);
  const settings = off.slice(off.indexOf('<details class="card settings"'));
  assert.ok(settings.includes('data-action="push-on"'), "Knappen ligger under Innstillinger");
  // Varslene står før påminnelsen.
  assert.ok(settings.indexOf('data-action="push-on"') < settings.indexOf("<h3>Påminn meg</h3>"));
  assert.ok(off.includes("Du får påminnelse når du har oppgaver igjen i uken, og varsel når noe blir godkjent, må gjøres på nytt, når du får en ny ekstrajobb eller bonus, eller når en voksen svarer på forslaget ditt."));
  assert.ok(!off.includes("Du får varsel når et barn sender inn oppgaver"), "Barnet ser ikke teksten til de voksne");

  const on = page("on");
  assert.deepEqual(buttons(on), ["push-test", "push-off"]);
  assert.ok(on.includes("Varsler er på for denne telefonen."));

  // Barnet ser ikke hvor nøkkelen legges inn.
  const setup = page("setup");
  assert.deepEqual(buttons(setup), []);
  assert.ok(setup.includes("Varsler er ikke satt opp for KryssAv ennå.") && !setup.includes("js/config.js"));
  assert.ok(page("install").includes("Legg til på Hjem-skjerm"));

  // «?» sier at en beskjed eller takk ikke står i varselet.
  const help = page("off", { helpOpen: new Set(["varsler"]) });
  assert.ok(help.includes("En beskjed eller takk fra de voksne står ikke i varselet. Du leser den i appen."));
  assert.ok(!help.includes("Hver voksen slår på varsler"));

  // En voksen som ser barnets side, får ingen knapp for varsler der.
  const preview = renderApp(viewModel(state, { tab: "meg", preview: true, notice: "", error: "", dbWarning: "", push: { offer: "off" } }));
  assert.deepEqual(buttons(preview), []);
});

test("Varsler på telefonen: én knapp for å slå på, testvarsel og av når de er på, og en forklaring ellers (1.30.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Mamma og Nils" }, DAY);
  const quiet = { tab: "mer", morePage: "varsler", notice: "", error: "", dbWarning: "" };
  const page = (offer, extra = {}) => renderApp(viewModel(state, { ...quiet, push: { offer }, ...extra }));
  const buttons = (html) => [...html.matchAll(/data-action="(push-[a-z]+)"/g)].map((match) => match[1]);

  const off = page("off");
  assert.deepEqual(buttons(off), ["push-on"]);
  assert.ok(off.includes('<button class="primary" type="button" data-action="push-on">Slå på varsler på denne telefonen</button>'));
  assert.ok(off.includes('data-push="off"') && off.includes("Varsler er av på denne telefonen."));
  assert.ok(off.includes("Du får varsel når et barn sender inn oppgaver, foreslår en ekstraoppgave eller svarer på en ny pris, og når en ukelønn ikke er betalt dagen etter."));
  // Varslene står først, påminnelsen etter.
  assert.ok(off.indexOf('data-action="push-on"') < off.indexOf('data-form="save-settings"'));

  const on = page("on");
  assert.deepEqual(buttons(on), ["push-test", "push-off"]);
  assert.ok(on.includes("Varsler er på for denne telefonen."));
  assert.ok(on.includes(">Send testvarsel</button>") && on.includes(">Slå av på denne telefonen</button>"));

  // Mens appen venter, kan ingen av knappene trykkes to ganger.
  assert.ok(page("off", { busy: true }).includes('data-action="push-on" disabled'));
  assert.ok(page("on", { busy: true }).includes('data-action="push-test" disabled') && page("on", { busy: true }).includes('data-action="push-off" disabled'));

  const texts = {
    install: "virker varsler bare når KryssAv ligger på Hjem-skjermen",
    unsupported: "Denne nettleseren kan ikke vise varsler fra KryssAv.",
    denied: "Telefonen har sagt nei til varsler fra KryssAv.",
    setup: "Varsler er ikke satt opp for denne appen ennå.",
    local: "Varsler på telefonen virker bare når du er logget inn.",
  };
  for (const [offer, text] of Object.entries(texts)) {
    const html = page(offer);
    assert.deepEqual(buttons(html), [], `${offer} har ingen knapp`);
    assert.ok(html.includes(text), offer);
    assert.ok(html.includes('data-form="save-settings" data-page="varsler"'), `${offer} har påminnelsen`);
  }
  // En ukjent tilstand er som prøvemodus, uten knapper.
  assert.deepEqual(buttons(page("tull")), []);
  // Forklaringen bak «?» sier hvem som slår på varsler, og at innholdet er kryptert.
  const help = renderApp(viewModel(state, { ...quiet, push: { offer: "off" }, helpOpen: new Set(["varsler"]) }));
  assert.ok(help.includes("Hver voksen slår på varsler på sin egen telefon."));
  assert.ok(help.includes("Barna kan slå på sine egne under Meg og Innstillinger."));
  assert.ok(help.includes("kryptert"));
});

test("Familien viser betaler og app-tilgang på samme foreldrerad uten å gjette ut fra navn", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Mamma og Nils" }, DAY);
  state.adults = [
    { id: "nils", name: "Lik", position: 0, accountRef: "email:nils@example.com" },
    { id: "mor", name: "Lik", position: 1, accountRef: "code:u-2" },
  ];
  state.children[0].payerMode = "nils";
  state.allowedEmails = [
    { email: "nils@example.com", role: "parent", displayName: "Et annet navn" },
    { email: "ukoblet@example.com", role: "parent", displayName: "Lik" },
    { email: "barn@example.com", role: "child", childId: "fugl" },
  ];
  const codeMembers = [{ userId: "u-2", role: "parent", since: "2026-12-06" }];
  const quiet = { tab: "mer", morePage: "familien", notice: "", error: "", dbWarning: "", parentEmails: ["nils@example.com"], codeMembers };
  const page = (extra = {}) => renderApp(viewModel(state, { ...quiet, ...extra }));
  const family = page();
  const first = family.slice(family.indexOf('data-action="edit-parent" data-id="nils"'), family.indexOf('data-action="edit-parent" data-id="mor"'));
  assert.ok(first.includes("Betaler for Fugl denne uken") && first.includes("Har tilgang · nils@example.com"));
  assert.ok(!family.includes("adultName-") && !family.includes("newAdult"));
  assert.ok(family.includes("Har tilgang · Kodekonto") && !family.includes('data-user="u-2"'));
  assert.ok(page({ screen: { type: "parent", id: "mor" } }).includes('data-user="u-2"'));
  assert.ok(family.includes("Venter på svar") && family.includes("ukoblet@example.com"));
  assert.ok(!family.includes('data-action="share-invite" data-email="nils@example.com"'));
  assert.ok(!family.includes("barn@example.com"));
  assert.ok(family.indexOf('data-action="edit-child"') < family.indexOf('data-action="edit-parent"'));
  assert.ok(page({ childAccounts: ["fugl"] }).includes("· Har tilgang"));
  assert.ok(page({ childAccounts: [] }).includes("· Invitert"));
  assert.ok(page({ parentEmails: null }).includes("Tilgang ukjent"));
  for (const tab of ["oppgaver", "uker", "penger"]) {
    const next = { ...state.children[0], id: "barn-to", name: "Søsken", position: 1 };
    const two = { ...state, children: [...state.children, next] };
    const html = renderApp(viewModel(two, { ...quiet, tab }));
    assert.ok(html.includes('aria-label="Velg barn"') && html.includes('data-child="barn-to"'), tab);
  }
  const invite = page({ inviteAdultId: "new" });
  assert.ok(invite.includes('name="displayName" maxlength="40" required') && invite.includes('name="email" type="email" required'));
  assert.ok(!invite.includes('name="adultId"'));
  assert.ok(page({ inviteAdultId: "new", addWay: "code" }).includes('name="who" value="parent"'));
  assert.ok(!page({ morePage: "konto", inviteAdultId: "new" }).includes('data-form="add-email"'));
});

test("Små rettelser for de voksne: kort tekst i feltet, lenken er stor nok, og forhåndsvisningen sier det én gang (1.23.5)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "" };
  const chores = renderApp(viewModel(state, { ...quiet, role: "parent", tab: "oppgaver" }));
  // 1.25.0: summen under listen, før feltet for ny oppgave.
  assert.match(chores, /<div class="chore-total">\s*<span class="row-text"><span class="total-label">Mulig ukelønn<\/span><span class="row-sub">Oppgavene 370\s?kr \+ bonus 50\s?kr<\/span><\/span>\s*<span class="price total">420\s?kr<\/span>/);
  assert.ok(chores.indexOf('class="chore-total"') < chores.indexOf('data-form="add-chore"'));
  assert.doesNotMatch(chores, /Oppgaver på ukelisten/);
  assert.match(chores, /<form class="add-row add-chore"[^>]*>[^]*?data-action="new-chore">Flere detaljer<\/button>\s*<\/form>/);
  const amount = chores.match(/<input[^>]*name="amount"[^>]*>/)[0];
  assert.match(amount, /\brequired\b/);
  assert.doesNotMatch(amount, /\bvalue=/);
  assert.ok(chores.indexOf('class="chore-total"') > chores.lastIndexOf('data-action="edit-chore"'));
  // Et spenn når valggruppen har ulikt beløp.
  const choice = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  for (const id of ["bad", "gang"]) Object.assign(choice.chores.find((chore) => chore.id === id), { choiceGroup: "Bad eller gang", choicePick: 1 });
  const range = renderApp(viewModel(choice, { ...quiet, role: "parent", tab: "oppgaver" }));
  assert.match(range, /<span class="price total">340–350\s?kr<\/span>/);
  assert.ok(range.includes("Oppgavene 290–300") && range.includes("Beløpet avhenger av hva barnet velger."));
  // Navnet på barnet står ikke i feltet, så teksten får plass. Beløpet og knappen står sammen.
  assert.match(chores, /<form class="add-row add-chore" data-form="add-chore">\s*<input name="title" placeholder="Hva skal gjøres\?" /);
  assert.match(chores, /<span class="add-tail">\s*<input class="amount-input"[^>]*>\s*<button class="ghost" type="submit">Legg til<\/button>\s*<\/span>/);
  const more = renderApp(viewModel(state, { ...quiet, role: "parent", tab: "mer", morePage: "konto" }));
  assert.match(more, /<a class="tap-link" href="\.\/personvern\.html">Les hele personvernerklæringen<\/a>/);
  // Beskjeden øverst sier at ingenting lagres. Meg gjentar det ikke.
  const preview = renderApp(viewModel(state, { ...quiet, role: "parent", preview: true, tab: "meg", notice: "Forhåndsvisning. Ingenting lagres." }));
  assert.equal((preview.match(/Forhåndsvisning\. Ingenting lagres\./g) || []).length, 1);
  assert.ok(preview.includes(">Tilbake til forelder</button>"));
});

test("katalogen viser like kopier som én rad med «Ganger per uke» (1.24.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "" };
  const chores = renderApp(viewModel(state, { ...quiet, tab: "oppgaver" }));
  const rows = chores.split('data-action="edit-chore"').slice(1);
  assert.equal(rows.length, 5, "Sju oppgaver, fem rader");
  assert.ok(!chores.includes("(1/2)") && !chores.includes("(2/2)"), "Ingen (1/2) i katalogen");
  const dishes = rows.find((row) => row.includes(">Ta ut av oppvaskmaskin<"));
  assert.ok(dishes.includes('data-id="oppvask-1"'));
  assert.ok(dishes.includes('aria-label="Endre Ta ut av oppvaskmaskin, 2 ganger i uken, 50 kr per gang"'));
  assert.match(dishes, /<span class="row-sub">2 ganger i uken · 50\s?kr per gang<\/span>/);
  assert.match(dishes, /<span class="price">100\s?kr<\/span>/, "Prisen er for hele uken");
  const bath = rows.find((row) => row.includes(">Vask badet oppe<"));
  assert.ok(!bath.includes("ganger i uken"));
  assert.match(bath, /<span class="price">80\s?kr<\/span>/);
  assert.ok(chores.includes("bruker pluss eller minus under «Hvor ofte?»"));
  // I «Endre rekkefølge» har hver rad ett par piler, så kopiene flyttes sammen.
  const moving = renderApp(viewModel(state, { ...quiet, tab: "oppgaver", reorder: true }));
  assert.equal((moving.match(/data-action="chore-up"/g) || []).length, 5);
  // Skjemaet gjelder hele raden. «Lag en kopi» er borte.
  const chore = state.chores.find((item) => item.id === "oppvask-1");
  const editor = renderApp(viewModel(state, { ...quiet, screen: { type: "chore", chore } }));
  assert.ok(editor.includes("<span>Betaling per gang (kr)</span>"));
  assert.match(editor, /name="times" value="2"/);
  assert.ok(!editor.includes("Lag en kopi") && !editor.includes("duplicate-chore"));
  const single = renderApp(viewModel(state, { ...quiet, screen: { type: "chore", chore: state.chores.find((item) => item.id === "bad") } }));
  assert.match(single, /name="times" value="1"/);
  const fresh = renderApp(viewModel(state, { ...quiet, screen: { type: "chore", chore: null } }));
  assert.match(fresh, /name="times" value="1"/);
});

test("to ulike oppgaver med samme navn er to rader med (1/2) og (2/2) i katalogen", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  state.chores.find((item) => item.id === "klaer-2").amountKr = 45;
  const chores = renderApp(viewModel(state, { notice: "", error: "", dbWarning: "", tab: "oppgaver" }));
  assert.equal(chores.split('data-action="edit-chore"').length - 1, 6);
  assert.ok(chores.includes(">Brett klær (1/2)<") && chores.includes(">Brett klær (2/2)<"));
});

test("Godkjenn viser uker, anbud og oppdrag uten betalingsknapper", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const week = state.instances.filter((item) => item.periodId === period.id);
  toggleInstance(state, week[0].id);
  toggleInstance(state, week[1].id);
  assert.equal(submitWeek(state, period.id, DAY).ok, true);
  assert.equal(approvePending(state, period.id, DAY, "2026-12-14T18:00:00Z").ok, true);
  Object.assign(week[2], { status: "pending", checked: true, submittedOn: DAY });
  const bid = proposeMission(state, "fugl", { title: "Vaske bilen", problem: "Den er skitten.", solution: "Vaske utsiden.", priceKr: 60 }).mission;
  const yes = proposeMission(state, "fugl", { title: "Rydde boden", problem: "Rotete.", solution: "Sortere.", priceKr: 40 }).mission;
  assert.equal(approveMission(state, yes.id, DAY).ok, true);
  const quiet = { notice: "", error: "", dbWarning: "", tab: "godkjenning" };
  const html = renderApp(viewModel(state, quiet));
  const at = (text) => html.indexOf(text);
  assert.ok(at('data-form="approve"') > -1 && at('data-form="approve"') < at(">Forslag til ekstraoppgaver</h2>"), "Uken står før anbudene");
  assert.ok(at(">Forslag til ekstraoppgaver</h2>") < at(">Avtalte ekstraoppgaver</h3>"));
  const cardOf = (page) => {
    const start = page.indexOf(`data-form="mission-answer" data-id="${bid.id}"`);
    return page.slice(start, page.indexOf("</form>", start));
  };
  // Anbudet har tre lyse knapper og ingen felt før forelderen velger.
  const card = cardOf(html);
  assert.match(card, /<button class="ghost" type="button" data-action="approve-mission" data-id="[^"]+">Godta forslag · 60\s?kr<\/button>/);
  assert.ok(card.includes('data-action="mission-reply" data-kind="counter"') && card.includes(">Foreslå pris</button>"));
  assert.ok(card.includes('data-action="mission-reply" data-kind="reject"') && card.includes(">Avslå</button>"));
  assert.ok(!card.includes('name="offer"') && !card.includes('name="note"') && !card.includes('class="primary"'));
  assert.equal((html.match(/class="primary"/g) || []).length, 1);
  assert.match(html, /<button class="primary" type="submit">Godkjenn 1 oppgave</);
  assert.doesNotMatch(html, /open-vipps|copy-amount|mark-paid|id="a-betale"/);
  assert.match(html, /<details class="back">\s*<summary>Send tilbake<\/summary>/);
  // Motbud: beløp og beskjed, med det som allerede er skrevet.
  const counter = cardOf(renderApp(viewModel(state, { ...quiet, missionReply: { id: bid.id, kind: "counter", offer: "40", note: "Bare utsiden." } })));
  assert.match(counter, /<input name="offer" inputmode="numeric" required value="40"/);
  assert.ok(counter.includes(">Bare utsiden.</textarea>") && counter.includes("Beskjed til Fugl (valgfritt)"));
  assert.ok(counter.includes('data-action="counter-mission"') && counter.includes('data-action="mission-reply-cancel"'));
  assert.ok(!counter.includes('data-action="approve-mission"') && !counter.includes('data-action="reject-mission"'));
  // Avslå: bare beskjeden, som må være med.
  const reject = cardOf(renderApp(viewModel(state, { ...quiet, missionReply: { id: bid.id, kind: "reject", offer: "", note: "" } })));
  assert.match(reject, /<textarea name="note" rows="2" maxlength="500" required><\/textarea>/);
  assert.ok(reject.includes('<button class="ghost danger" type="button" data-action="reject-mission"') && reject.includes(">Send avslag</button>"));
  assert.ok(!reject.includes('name="offer"') && !reject.includes('data-action="counter-mission"'));
  // Et svar som er åpnet for ett anbud, åpner ikke de andre.
  const other = proposeMission(state, "fugl", { title: "Måke snø", problem: "Mye snø.", solution: "Måke.", priceKr: 30 }).mission;
  const two = renderApp(viewModel(state, { ...quiet, missionReply: { id: bid.id, kind: "reject", offer: "", note: "" } }));
  const start = two.indexOf(`data-form="mission-answer" data-id="${other.id}"`);
  assert.ok(two.slice(start, two.indexOf("</form>", start)).includes('data-action="approve-mission"'));
});

test("beløpene følger oppgaven fra ukelisten via innsending til betaling", () => {
  const initial = blankState();
  initial.children[0] = { ...initial.children[0], bonusAmount: 0, bonusChores: 0 };
  const childId = initial.children[0].id;
  initial.chores = [40, 10, 170].map((amountKr, index) => ({
    id: `test-oppgave-${index}`, childId, title: `Oppgave ${index}`, amountKr, position: index, active: true,
  }));
  const state = materialize({ ...initial, familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const offer = proposeMission(state, childId, { title: "Sortere", problem: "Rot", solution: "Rydde", priceKr: 20 });
  assert.equal(offer.ok, true);
  assert.equal(approveMission(state, offer.mission.id, DAY).ok, true);
  const done = state.instances.filter((item) => item.periodId === period.id && item.amountKr !== 170);
  for (const item of done) assert.equal(toggleInstance(state, item.id).ok, true);

  const render = (tab, role = "parent") => renderApp(viewModel(state, { role, tab, notice: "", error: "", dbWarning: "" }));
  const moneyRow = (label, amount) => new RegExp(`<dt>${label}</dt><dd>${amount}\\s?kr</dd>`);
  const setup = render("oppgaver");
  assert.match(setup, /Mulig ukelønn<\/span>[\s\S]*?<span class="price total">220\s?kr/);
  assert.match(setup, /Oppgaver på ukelisten: 220\s?kr fra oppgaver \+ 20\s?kr fra ekstraoppgaver = 240\s?kr/);
  const child = render("oppgaver", "child");
  assert.match(child, /Huket av 70 av 240\s?kr/);
  assert.match(child, /Huket av: 50\s?kr fra oppgaver \+ 20\s?kr fra ekstraoppgaver/);
  assert.match(render("godkjenning"), /3 oppgaver er huket av, men ikke sendt inn/);
  let money = render("penger");
  assert.match(money, /Til utbetaling<\/h3>\s*<p class="wallet-num">0\s?kr/);
  assert.match(money, moneyRow("Huket av", 70));
  assert.match(money, moneyRow("Til godkjenning", 0));
  assert.match(money, moneyRow("Godkjent denne uken", 0));

  assert.equal(submitWeek(state, period.id, DAY).ok, true);
  assert.match(render("uker"), /3 til godkjenning/);
  assert.match(render("godkjenning"), moneyRow("Oppgaver", 70));
  assert.match(render("godkjenning"), moneyRow("Ved godkjenning", 70));
  assert.match(render("godkjenning"), /Godkjenn 3 oppgaver/);
  money = render("penger");
  assert.match(money, moneyRow("Huket av", 0));
  assert.match(money, moneyRow("Til godkjenning", 70));

  const review = approvePending(state, period.id, DAY, "2026-12-15T18:00:00Z");
  assert.equal(review.ok, true);
  money = render("penger");
  assert.match(money, moneyRow("Til godkjenning", 0));
  assert.match(money, moneyRow("Godkjent denne uken", 70));
  assert.match(money, /Til utbetaling<\/h3>\s*<p class="wallet-num">70\s?kr/);
  assert.match(money, moneyRow("Betalt hittil", 0));

  assert.equal(markPaid(state, review.payout.id, "2026-12-15T19:00:00Z").ok, true);
  money = render("penger");
  assert.match(money, /Til utbetaling<\/h3>\s*<p class="wallet-num">0\s?kr/);
  assert.match(money, moneyRow("Godkjent denne uken", 70));
  assert.match(money, moneyRow("Betalt hittil", 70));
  assert.match(money, /<span class="pill green">Betalt<\/span>/);
});

test("godkjent beløp i Penger viser bonusen for seg", () => {
  const initial = blankState();
  Object.assign(initial.children[0], { bonusChores: 1, bonusAmount: 50 });
  const state = materialize({ ...initial, familyId: "f-1" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const item = state.instances.find((entry) => entry.periodId === period.id);
  toggleInstance(state, item.id);
  assert.equal(submitWeek(state, period.id, DAY).ok, true);
  assert.equal(approvePending(state, period.id, DAY, "2026-12-15T18:00:00Z").ok, true);
  const html = renderApp(viewModel(state, { tab: "penger", notice: "", error: "", dbWarning: "" }));
  assert.match(html, /<dt>Godkjent denne uken<\/dt><dd>130\s?kr<\/dd>/);
  assert.match(html, /Godkjent: 80\s?kr for oppgaver \+ 50\s?kr i bonus/);
});

test("Penger samler betalingene og Godkjenn peker på siste godkjente beløp", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const week = state.instances.filter((item) => item.periodId === period.id);
  toggleInstance(state, week[0].id);
  toggleInstance(state, week[1].id);
  assert.equal(submitWeek(state, period.id, DAY).ok, true);
  assert.equal(approvePending(state, period.id, DAY, "2026-12-14T18:00:00Z").ok, true);
  const quiet = { notice: "", error: "", dbWarning: "" };
  const money = renderApp(viewModel(state, { ...quiet, tab: "penger" }));
  // Alt er tjent denne uken og i desember. Da står bare «totalt», og barnekortet viser ikke beløpet igjen.
  assert.ok(money.includes("<dt>Godkjent totalt</dt>"));
  assert.ok(money.includes("<dt>Godkjent denne uken</dt>") && !money.includes("<dt>Godkjent i desember</dt>"));
  assert.ok(!money.includes("kr til utbetaling"), "Barnekortet gjentar ikke lommeboken");
  assert.ok(renderApp(viewModel(state, { ...quiet, tab: "oppgaver" })).includes("kr til utbetaling"), "Under Oppgaver står beløpet på kortet");
  assert.match(money, /<button class="primary" type="button" data-action="open-vipps"/);
  assert.ok(money.indexOf('data-action="open-vipps"') < money.indexOf('data-action="copy-amount"'));
  assert.ok(money.indexOf('data-action="copy-amount"') < money.indexOf('data-action="mark-paid"'));
  assert.equal(money.split('data-action="mark-paid"').length, 2);
  const id = state.payouts[0].id;
  const approve = renderApp(viewModel(state, { ...quiet, tab: "godkjenning", notice: "Godkjent.", paymentTarget: `betaling-${id}` }));
  assert.ok(approve.includes(`data-tab="penger" data-child="fugl" data-to="betaling-${id}"`));
  assert.ok(approve.includes("Ingen oppgaver til godkjenning"));
  assert.match(approve, /approve-pay-card[\s\S]*Klar til utbetaling[\s\S]*data-action="open-vipps"[\s\S]*data-action="mark-paid"/);
  // Tall som er ulike, står alle tre.
  const boxes = earnedBoxes({ weekLabel: "denne uken", weekKr: 50, monthLabel: "i desember", monthKr: 250, earned: 300 });
  assert.deepEqual(boxes.map(([label]) => label), ["denne uken", "i desember", "totalt"]);
  assert.deepEqual(earnedBoxes({ weekLabel: "forrige uke", weekKr: 0, monthLabel: "i januar", monthKr: 300, earned: 300 }).map(([label]) => label), ["forrige uke", "totalt"]);
});

test("Sjekkliste og forklaring er lukket, og Slett er en liten lenke (1.28.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "" };
  const chore = { ...state.chores.find((item) => item.id === "bad"), instructions: "Bruk den blå kluten.", choiceGroup: "" };
  const editor = renderApp(viewModel(state, { ...quiet, screen: { type: "chore", chore } }));
  assert.ok(editor.includes('<details class="advanced">') && !/<details class="advanced" open/.test(editor));
  assert.ok(editor.includes("<summary>Sjekkliste") && editor.includes("<summary>Forklaring og bilde"));
  assert.ok(editor.includes("Bruk den blå kluten.") && editor.includes("Speil klart"));
  assert.ok(editor.includes('<button class="text-btn delete-link" type="button" data-action="delete-chore"'));
  assert.ok(!editor.includes("ghost danger"));
  const fresh = renderApp(viewModel(state, { ...quiet, screen: { type: "chore", chore: null } }));
  assert.doesNotMatch(fresh, /Valggruppe|Eget område|Flere valg/);
  assert.ok(!fresh.includes("delete-chore"));
  const choices = renderApp(viewModel(state, { ...quiet, screen: { type: "choices", name: "" } }));
  assert.match(choices, /name="option" value="bad"/);
  assert.doesNotMatch(choices, /value="oppvask-1"/);
  const duty = renderApp(viewModel(state, { ...quiet, screen: { type: "duty", duty: { id: "d-1", title: "Re opp sengen", childId: null } } }));
  assert.ok(duty.includes('<button class="text-btn delete-link" type="button" data-action="delete-duty"') && duty.includes(">Slett plikten</button>"));
});

test("Barneskjemaet spør om første og siste dag og skriver hvordan uken blir (1.28.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "" };
  const child = childrenOf(state)[0];
  const editor = renderApp(viewModel(state, { ...quiet, screen: { type: "child", child } }));
  assert.ok(!editor.includes('name="stayDays"') && !editor.includes("så mange dager etter start"));
  assert.match(editor, /<input name="anchorDate" type="date" required value="2026-11-27"/);
  assert.match(editor, /<input name="lastDate" type="date" required min="2026-11-27" value="2026-12-04"/);
  assert.ok(editor.includes('<option value="14" selected>Annenhver uke</option>'));
  assert.ok(editor.includes('data-stay="7"'));
  assert.ok(editor.includes("Uken går fra fredag til fredag, 8 dager. Neste uke hos dere starter fredag 25. desember 2026."), "Neste uke regnes fra i dag");
  assert.ok(editor.includes('data-today="2026-12-15"'));
  assert.match(editor, /name="bonusEnabled" checked>/);
  assert.match(editor, /name="bonusAmount" inputmode="numeric" value="50"/);
  assert.match(editor, /name="bonusChores" inputmode="numeric" value="3"/);
  const noBonus = renderApp(viewModel(state, { ...quiet, screen: { type: "child", child: { ...child, bonusAmount: 0 } } }));
  assert.match(noBonus, /name="bonusEnabled">/);
  // En plan med en annen lengde enn valgene beholdes.
  const odd = renderApp(viewModel(state, { ...quiet, screen: { type: "child", child: { ...child, cycleDays: 10, stayDays: 3 } } }));
  assert.ok(odd.includes('<option value="10" selected>Hver 10. dag</option>'));
  const fresh = renderApp(viewModel(state, { ...quiet, screen: { type: "child", child: null } }));
  assert.match(fresh, /<input name="lastDate" type="date" required min="2026-12-15" value="2026-12-21"/);
  assert.ok(fresh.includes('<option value="7" selected>Hver uke</option>'));
  assert.match(fresh, /name="bonusEnabled">/);
  assert.equal(planText("2026-12-18", "2026-12-25", 7).error, "Uken varer 8 dager, men en ny uke starter etter 7 dager. Velg en tidligere siste dag, eller at uken kommer sjeldnere.");
  assert.equal(planText("2026-12-18", "2026-12-17", 14).error, "Siste dag kan ikke være før første dag.");
  assert.equal(planText("2026-12-18", "2026-12-18", 14).text, "Uken er én dag, fredag. Neste uke hos dere starter fredag 1. januar 2027.");
  assert.deepEqual(planText("", "2026-12-18", 14), { text: "", error: "" });
  assert.equal(planText("2026-12-18", "2026-12-24", 7, "2026-12-15").text, "Uken går fra fredag til torsdag, 7 dager. Første uke starter fredag 18. desember 2026.");
  assert.equal(planText("2026-12-04", "2026-12-10", 7, "2026-12-11").text, "Uken går fra fredag til torsdag, 7 dager. Neste uke hos dere starter fredag 18. desember 2026.");
});

test("Uker sier hva statusen betyr, med tall, og hvem som betaler står nederst (1.28.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const week = state.instances.filter((item) => item.periodId === period.id);
  toggleInstance(state, week[0].id);
  toggleInstance(state, week[1].id);
  const ongoing = renderApp(viewModel(state, { notice: "", error: "", dbWarning: "", tab: "uker" }));
  assert.match(ongoing, />2 av 7 gjort</);
  assert.match(ongoing, />Pågår · 2 huket av, 5 gjenstår</);
  assert.equal((ongoing.match(/class="week-status">Huket av</g) || []).length, 2);
  assert.equal((ongoing.match(/class="week-status">Gjenstår</g) || []).length, 5);
  assert.equal(submitWeek(state, period.id, DAY).ok, true);
  assert.equal(approvePending(state, period.id, DAY, "2026-12-14T18:00:00Z").ok, true);
  const quiet = { notice: "", error: "", dbWarning: "" };
  const html = renderApp(viewModel(state, { ...quiet, tab: "uker" }));
  const first = html.slice(html.indexOf('class="card history current-payment"'));
  assert.match(first, /<summary>Betaling denne uken<span class="row-sub">Pågår · 2 godkjent, 5 gjenstår · 150\s?kr godkjent<\/span><\/summary>/);
  assert.ok(html.indexOf('class="week-list"') < html.indexOf('data-action="payer"'));
  assert.ok(first.includes('<label class="field week-payer">'));
  assert.match(html, /<small class="tiny">\d+\s?kr<\/small><\/span><span class="week-status">Godkjent<\/span>/);
  assert.equal(html.split("11.–18. desember").length, 2);
  const items = [{ status: "approved" }, { status: "approved" }, { status: "missed" }, { status: "taken" }, { status: "pending" }];
  const payouts = [{ periodId: "p-1", amountKr: 150 }, { periodId: "p-2", amountKr: 999 }];
  assert.match(weekLine({ payouts }, { id: "p-1" }, items, "delvis"), /^Delvis · 2 godkjent, 1 til godkjenning, 1 ikke gjort · 150\s?kr godkjent$/);
  assert.equal(weekLine({ payouts: [] }, { id: "p-3" }, [], "tom"), "Ingen oppgaver");
});

test("Små rettelser: hverdagsplikter, de voksne og e-postskjemaet (1.28.1)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Familie" }, DAY);
  const quiet = { notice: "", error: "", dbWarning: "" };
  // 14: en tom liste sier hva hverdagsplikter er, og feltet har en synlig etikett.
  state.duties = [];
  const empty = renderApp(viewModel(state, { ...quiet, tab: "oppgaver" }));
  assert.ok(empty.includes("Ingen hverdagsplikter ennå. Det er små ting uten lønn, som å re opp sengen."));
  assert.ok(empty.includes('<label for="new-duty"><span>Ny hverdagsplikt</span></label>'));
  assert.match(empty, /<input id="new-duty" name="title" placeholder="Re opp sengen" maxlength="80" required>/);
  state.duties = [{ id: "d-1", title: "Re opp sengen", childId: null, position: 0 }];
  assert.ok(!renderApp(viewModel(state, { ...quiet, tab: "oppgaver" })).includes("Ingen hverdagsplikter ennå."));
  const account = renderApp(viewModel(state, { ...quiet, tab: "mer", morePage: "familien", screen: { type: "parent", id: "nils" } }));
  assert.ok(account.includes('name="adultName-nils" required maxlength="40" value="Nils"'));
  assert.ok(account.includes('data-action="remove-adult" data-id="nils">Fjern Nils fra betalingsoppsettet'));
  assert.ok(!account.includes('name="newAdult"'));
  // En eldre forelder kan inviteres på samme rad uten å få ny id.
  const mail = account.slice(account.indexOf('data-form="add-email"'), account.indexOf("</form>", account.indexOf('data-form="add-email"')));
  assert.ok(mail.includes('<label class="field"><span>E-post</span><input name="email" type="email" required'));
  assert.ok(mail.includes('name="adultId" value="nils"'));
  assert.ok(mail.includes('<input type="hidden" name="role" value="parent">'));
  assert.ok(!mail.includes("<select") && !mail.includes("Hvilket barn?"));
  assert.ok(!mail.includes("aria-label="), "Etikettene står synlig, ikke bare for skjermleseren");
});

test("F-01: pausen velges under barnet, og barnet og de voksne ser den", () => {
  const quiet = { notice: "", error: "", dbWarning: "" };
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Mamma og Nils" }, DAY);
  const editor = renderApp(viewModel(state, { ...quiet, tab: "mer", screen: { type: "child", child: childrenOf(state)[0] } }));
  assert.match(editor, /data-form="save-pause"/);
  assert.match(editor, /Fugl har ingen pause\./);
  assert.match(editor, /Sett på pause/);
  assert.ok(!editor.includes('data-action="end-pause"'));
  assert.ok(!renderApp(viewModel(state, { ...quiet, tab: "mer", screen: { type: "child", child: null } })).includes("save-pause"));

  // En pause som kommer: står under Barna med første og siste dag.
  setPause(state, "fugl", "2026-12-25", "2027-01-01", DAY);
  const later = renderApp(viewModel(state, { ...quiet, tab: "mer", morePage: "familien" }));
  assert.match(later, /Pause fra 25\. desember til 1\. januar/);
  const planned = renderApp(viewModel(state, { ...quiet, tab: "mer", screen: { type: "child", child: childrenOf(state)[0] } }));
  assert.match(planned, /<option value="2026-12-25" selected>/);
  assert.match(planned, /<option value="2027-01-01" selected>/);
  assert.match(planned, /Ta bort pausen/);

  // Pause fra uken som pågår.
  setPause(state, "fugl", "2026-12-11", "2027-01-01", DAY);
  materialize(state, DAY);
  const now = renderApp(viewModel(state, { ...quiet, tab: "mer", screen: { type: "child", child: childrenOf(state)[0] } }));
  assert.match(now, /Pause til 1\. januar\./);
  assert.match(now, /Avslutt pausen nå/);

  // Barnet ser «Pause denne uken», ingen valg og at streaken står stille.
  const tasks = renderApp(viewModel(state, { ...quiet, role: "child", tab: "oppgaver" }));
  assert.match(tasks, /Pause denne uken/);
  assert.match(tasks, /Du beholder ukene på rad/);
  assert.ok(!tasks.includes("Ingen oppgaver denne uken"));
  assert.ok(!tasks.includes('data-action="pick"'));
  const mine = renderApp(viewModel(state, { ...quiet, role: "child", tab: "meg" }));
  assert.match(mine, /Pause denne uken\. Du beholder ukene på rad\./);

  // De voksne ser den under Uker, på kortet for barnet og under Barna.
  const weeks = renderApp(viewModel(state, { ...quiet, tab: "uker" }));
  assert.match(weeks, /Pause denne uken/);
  assert.match(weeks, /Ingen oppgaver og ingen påminnelse denne uken\./);
  assert.match(weeks, /<span class="row-sub">Pause<\/span>/);
  assert.match(weeks, /Hos Mamma og Nils · pause til 1\. januar/);
  const children = renderApp(viewModel(state, { ...quiet, tab: "mer", morePage: "familien" }));
  assert.match(children, /Pause til 1\. januar/);
});

// 1.34.0: et barn kobles til der barnet står. Kortet «Telefonen til …» under Mer → Familien → Barn viser kontoene og
// telefonene til barnet, og legger til en ny med barnet valgt. Rett etter et nytt barn spør det om telefonen.
test("Telefonen til barnet: kortet under Barna kobler til e-post, tall eller kode med barnet valgt (1.34.0)", () => {
  const state = materialize({ ...blankState(), familyId: "f-1", familyName: "Mamma og Nils" }, DAY);
  const fugl = childrenOf(state)[0];
  state.children.push({ ...fugl, id: "per", name: "Per" });
  state.allowedEmails = [
    { email: "nils@example.com", role: "parent", displayName: "Nils", childId: null },
    { email: "fugl@example.com", role: "child", displayName: "Fugl", childId: "fugl" },
    { email: "per@example.com", role: "child", displayName: "Per", childId: "per" },
  ];
  const codeMembers = [{ userId: "u-1", childId: "fugl", role: "child", since: "2026-12-05" }, { userId: "u-2", childId: "per", role: "child", since: "2026-12-06" }, { userId: "u-3", childId: null, role: "parent", since: "2026-12-07" }];
  const quiet = { tab: "mer", morePage: "familien", notice: "", error: "", dbWarning: "", email: "nils@example.com" };
  const screen = (child, extra = {}) => renderApp(viewModel(state, { ...quiet, ...extra, screen: { type: "child", child, ...(extra.screen || {}) } }));
  const cardOf = (html) => html.slice(html.indexOf('id="child-phone"'), html.indexOf("</section>", html.indexOf('id="child-phone"')));

  // Uten konto: kortet sier det, og ingen skjema står åpent før en måte er valgt.
  const empty = screen({ ...fugl }, {});
  const none = cardOf(renderApp(viewModel({ ...state, allowedEmails: [] }, { ...quiet, screen: { type: "child", child: fugl } })));
  assert.ok(none.includes("<h3>Telefonen til Fugl</h3>") && none.includes("Ingen telefon er koblet til Fugl ennå."));
  assert.ok(none.includes('<p class="tiny" id="child-way">Hvordan skal Fugl logge inn?</p>'));
  assert.ok(!none.includes("<form"), "Ingen skjema før en måte er valgt");
  const ways = (html) => [...html.matchAll(/data-action="add-way" data-way="([a-z]+)" aria-pressed="(true|false)"/g)].map((match) => `${match[1]}:${match[2]}`);
  assert.deepEqual(ways(none), ["email:false", "code:false"], "Tallet bare med codeLogin");
  assert.deepEqual(ways(cardOf(screen(fugl, { codeLogin: true }))), ["email:false", "number:false", "code:false"]);

  // Med konto: bare kontoene og telefonene til dette barnet.
  const card = cardOf(screen(fugl, { codeMembers }));
  assert.ok(card.includes("fugl@example.com") && !card.includes("per@example.com") && !card.includes("nils@example.com"));
  assert.ok(card.includes('data-action="share-invite" data-email="fugl@example.com"') && card.includes('data-action="delete-email" data-email="fugl@example.com"'));
  assert.ok(card.includes('data-action="remove-code-member" data-user="u-1" data-name="Fugl"') && !card.includes('data-user="u-2"') && !card.includes('data-user="u-3"'));
  assert.ok(!card.includes("Ingen telefon er koblet til"));
  assert.ok(cardOf(screen({ ...fugl, id: "per", name: "Per" }, { codeMembers })).includes("per@example.com"));

  // E-post: barnet, rollen og navnet står i skjulte felt. Bare adressen skrives.
  const mail = cardOf(screen(fugl, { addWay: "email" }));
  assert.ok(mail.includes('<input type="hidden" name="role" value="child">'));
  assert.ok(mail.includes('<input type="hidden" name="childId" value="fugl">'));
  assert.ok(mail.includes('<input type="hidden" name="displayName" value="Fugl">'));
  assert.ok(mail.includes("<span>E-posten til Fugl</span><input name=\"email\" type=\"email\" required"));
  assert.ok(!mail.includes("<select"), "Ingen Rolle og ingen «Hvilket barn?»");
  assert.ok(mail.includes('data-way="email" aria-pressed="true"'));
  const invited = cardOf(screen(fugl, { addWay: "email", invite: "fugl@example.com", canShare: true }));
  assert.ok(invited.indexOf('data-form="add-email"') < invited.indexOf("<strong>Fugl</strong> er invitert."));
  assert.ok(invited.includes('<button class="primary" type="button" data-action="share-invite" data-email="fugl@example.com">Del invitasjonen</button>'));
  assert.ok(cardOf(screen(fugl, { addWay: "code" })).includes('<input type="hidden" name="who" value="fugl">'));

  // Feil og beskjeder fra kortet står på kortet, ikke øverst.
  const placed = screen(fugl, { addWay: "email", error: "Skriv en ekte e-postadresse.", notePlace: "child-phone" });
  assert.ok(cardOf(placed).includes('<div class="note placed" role="alert">Skriv en ekte e-postadresse.</div>'));
  assert.equal((placed.match(/Skriv en ekte e-postadresse\./g) || []).length, 1);
  assert.ok(cardOf(placed).indexOf('data-form="add-email"') < cardOf(placed).indexOf("note placed"));
  assert.ok(placed.includes('data-notes="child-phone"'));

  // Rett etter et nytt barn: spørsmålet står øverst, før skjemaet, med «Senere».
  const fresh = screen(fugl, { screen: { fresh: true } });
  assert.ok(fresh.includes("<h3>Skal Fugl ha appen på sin egen telefon?</h3>"));
  assert.ok(fresh.indexOf('id="child-phone"') < fresh.indexOf('data-form="save-child"'));
  assert.equal((fresh.match(/id="child-phone"/g) || []).length, 1, "Kortet står én gang");
  assert.ok(fresh.includes('<button class="text-btn" type="button" data-action="close-screen">Senere</button>'));
  assert.ok(!cardOf(screen(fugl, { screen: { fresh: true }, addWay: "email" })).includes(">Senere</button>"), "Med en valgt måte er Tilbake nok");
  // Ellers står kortet etter skjemaet, før pausen.
  assert.ok(empty.indexOf('data-form="save-child"') < empty.indexOf('id="child-phone"') && empty.indexOf('id="child-phone"') < empty.indexOf('data-form="save-pause"'));
  assert.ok(!empty.includes(">Senere</button>"));

  // Ikke for et nytt barn som ikke er lagret, og ikke i prøvemodus.
  assert.ok(!renderApp(viewModel(state, { ...quiet, screen: { type: "child", child: null } })).includes('id="child-phone"'));
  assert.ok(!renderApp(viewModel(state, { ...quiet, mode: "local", screen: { type: "child", child: fugl } })).includes('id="child-phone"'));

  // Barna sier hvor telefonen kobles til, men bare når appen er koblet på.
  assert.ok(renderApp(viewModel(state, quiet)).includes("Trykk på et barn for å koble til telefonen til barnet, med e-post eller en kode."));
  assert.ok(renderApp(viewModel(state, { ...quiet, codeLogin: true })).includes("med e-post, et tall eller en kode."));
  assert.ok(!renderApp(viewModel(state, { ...quiet, mode: "local" })).includes("Trykk på et barn for å koble til"));

  // Fritekst blir tekst på kortet.
  const { state: evil } = evilState();
  const child = childrenOf(evil)[0];
  evil.allowedEmails.push({ email: EVIL, role: "child", displayName: EVIL, childId: child.id });
  const extra = { codeLogin: true, codeMembers: [{ userId: EVIL, childId: child.id, role: "child", since: "2026-12-05" }], joinCode: { code: EVIL, role: "child", label: EVIL, until: EVIL }, paired: { childName: EVIL, count: 0 }, invite: EVIL };
  for (const addWay of [null, ...ADD_WAYS]) {
    for (const fresh of [false, true]) {
      assertSafe(renderApp(viewModel(evil, { tab: "mer", addWay, ...extra, notePlace: "child-phone", screen: { type: "child", child, fresh } })), `Telefonen til barnet ${addWay} ${fresh}`);
    }
  }
});

test("Familien viser riktig uke, overstyring, bonus av og hvem som er valgt", () => {
  const state = materialize(blankState(), DAY);
  state.adults.push({ id: "kim", position: 2, name: "Kim" });
  const child = state.children[0];
  Object.assign(child, { bonusAmount: 0, bonusChores: 0, payerMode: "alternate_mor", payerIds: ["nils", "mor"] });
  Object.values(state.periods).find(p => p.start <= DAY && p.end >= DAY).payerOverride = "kim";
  const page = screen => renderApp(viewModel(state, { tab: "mer", morePage: "familien", screen }));
  const family = page(null);
  assert.ok(family.includes("Bonus av") && !family.includes("0 kr for 0"));
  assert.ok(family.includes("Kim betaler denne uken"));
  const form = page({ type: "child", child });
  assert.match(form, /name="payerSelection" value="nils" checked/);
  assert.match(form, /name="payerSelection" value="mor" checked/);
  assert.match(form, /name="payerSelection" value="kim">/);
  assert.match(form, /<option value="mor" selected>/);
  assert.match(form, /<option value="kim" disabled hidden>/);
});

test("bakgrunnssynkronisering lar uendret innhold stå og viser nye oppgaver", () => {
  const state = materialize(blankState(), DAY);
  const vm = viewModel(state, { notice: "", error: "", dbWarning: "" });
  const writes = [];
  const view = createAppView({ set innerHTML(html) { writes.push(html); } });
  assert.equal(view.show(vm, true), true);
  assert.equal(view.show(structuredClone(vm), true), false);
  assert.equal(view.show({ ...vm, push: { offer: "on" } }, true), false);
  state.chores[0].title = "Rydd gangen";
  assert.equal(view.show(vm, true), true);
  assert.equal(writes.length, 2);
  assert.match(writes[1], /Rydd gangen/);
  // En eksplisitt handling kan måtte nullstille et felt selv om HTML er lik.
  assert.equal(view.show(vm), true);
});

test("varselstatus oppdaterer bare kortet eller menylinjen, også ved neste synkronisering", () => {
  for (const morePage of ["varsler", null]) {
    const vm = viewModel(materialize(blankState(), DAY), {
      tab: "mer", morePage, push: { offer: "off" }, error: "", notice: "", dbWarning: "",
    });
    const card = {}, line = {};
    let writes = 0;
    const view = createAppView({
      set innerHTML(html) { writes++; },
      querySelector(selector) {
        return selector === "[data-push-card]" ? (morePage ? card : null) : (morePage ? null : line);
      },
    });
    view.show(vm);
    vm.push = { offer: "on" };
    view.updatePush(vm);
    if (morePage) assert.match(card.outerHTML, /data-action="push-off"/);
    else assert.equal(line.textContent, "På for denne telefonen");
    assert.equal(view.show(vm, true), false);
    assert.equal(writes, 1);
    vm.error = "Ny beskjed";
    vm.push = { offer: "off" };
    view.updatePush(vm);
    assert.equal(view.show(vm, true), true);
  }
});

test("delvis uke beholder alle sju oppgaver i fremdriften (1.38)", () => {
  const state = materialize(blankState(), DAY);
  const period = Object.values(state.periods).find(p => p.start <= DAY && DAY <= p.end);
  const items = state.instances.filter(i => i.periodId === period.id);
  for (const item of items.slice(0, 2)) toggleInstance(state, item.id);
  assert.ok(submitWeek(state, period.id, DAY).ok);
  const weeks = () => renderApp(viewModel(state, { tab: "uker" }));
  assert.equal((weeks().match(/2 av 7 gjort/g) || []).length, 1);
  assert.match(weeks(), /5 gjenstår/);
  assert.ok(approvePending(state, period.id, DAY).ok);
  assert.equal((weeks().match(/2 av 7 gjort/g) || []).length, 1);
  items[2].status = "taken";
  assert.match(weeks(), /2 av 6 gjort/);
});

test("ikke valgte oppgaver teller bare så mange ganger som barnet skal velge", () => {
  const state = blankState();
  for (const c of state.chores.slice(0, 3)) Object.assign(c, { choiceGroup: "Hus", choicePick: 1 });
  materialize(state, DAY);
  const weeks = renderApp(viewModel(state, { tab: "uker" }));
  assert.match(weeks, /0 av 5 gjort/);
  assert.match(weeks, /Barnet skal fortsatt velge 1 oppgave/);
  assert.match(weeks, /1 ikke valgt/);
});

test("Penger peker på én bestemt utbetaling blant flere og beholder avtalt betaler", () => {
  const state = materialize(blankState(), DAY);
  const period = Object.values(state.periods).find(p => p.start <= DAY && DAY <= p.end);
  const payment = { periodId: period.id, childId: "fugl", amountKr: 150, payer: "nils", paid: false, detail: [] };
  state.payouts = [
    { ...payment, id: "nyere", createdAt: "2026-12-14" },
    { ...payment, id: "eldre", createdAt: "2026-12-13" },
    { ...payment, id: "betalt", paid: true, createdAt: "2026-12-12" },
  ];
  period.closed = true;
  period.payerOverride = "mor";
  const page = (tab, extra) => renderApp(viewModel(state, { tab, ...extra }));
  const money = page("penger");
  assert.match(money, /id="betaling-eldre"/);
  assert.doesNotMatch(money, /id="betaling-betalt"/);
  const target = page("penger", { paymentTarget: "betaling-eldre" });
  assert.ok(target.indexOf('id="betaling-eldre"') < target.indexOf('id="betaling-nyere"'));
  assert.match(target, /id="betaling-eldre"[^>]+aria-current="true"/);
  assert.match(target, /Åpne Vipps og kopier beløp for Fugl, 150 kr/);
  assert.match(page("mer", { morePage: "familien" }), /Nils betaler denne uken/);
  const weeks = page("uker");
  assert.match(weeks, /data-to="betaling-eldre"/);
  assert.doesNotMatch(weeks, /data-to="betaling-betalt"/);
  assert.match(weeks, /Bytt betaler til Mamma for 150 kr/);
  assert.doesNotMatch(weeks, /data-action="apply-payer" data-id="betalt"/);
});

test("Oversikt samler det som venter, med snarveier til riktig barn og uke", () => {
  const state = blankState();
  state.children.push({ ...state.children[0], id: "mia", name: "Mia" });
  materialize(state, DAY);
  const home = () => renderApp(viewModel(state, { tab: "oversikt" }));
  const quiet = home();
  assert.doesNotMatch(quiet, /class="home-actions"/);
  assert.equal(quiet.split('class="card home-child"').length, 3);
  assert.match(quiet, /0 av 7 gjort/);
  assert.match(quiet, /7 gjenstår/);
  assert.match(quiet, /betaler denne uken/);
  const item = state.instances.find(i => i.childId === "fugl" && i.status === "open");
  Object.assign(item, { status: "pending", checked: true });
  assert.ok(proposeMission(state, "mia", { title: "Rydd boden", problem: "Rotete", solution: "Sortere", priceKr: 50 }).ok);
  state.payouts.push({ childId: "mia", amountKr: 70, paid: false }, { childId: "fugl", amountKr: 50, paid: false }, { childId: "mia", amountKr: 30, paid: true });
  const html = home();
  assert.match(html, /1 oppgave og 1 forslag/);
  assert.match(html, /120\s?kr/);
  assert.match(html, /data-to="a-betale"/);
  assert.ok(html.includes('data-child="fugl" data-review="' + item.periodId + '"'));
  assert.match(html, /data-tab="penger" data-child="mia"[^>]*>70\s?kr til utbetaling/);
  assert.match(html, /data-tab="uker" data-child="mia"/);
  assert.match(html, /data-action="preview" data-child="mia">Se Mias side/);
  const weeks = renderApp(viewModel(state, { tab: "uker" }));
  assert.match(weeks, /data-tab="oversikt" class="on" aria-current="page"/);
  assert.match(weeks, /Tilbake til oversikt/);
});

test("Oversikt viser pause og neste start uten fremdrift og beholder søskens oppgaver i ukedetaljene", () => {
  const state = materialize(blankState(), DAY);
  const home = today => renderApp(viewModel(state, { tab: "oversikt", today }));
  assert.match(home("2026-12-20"), /Neste uke starter/);
  assert.doesNotMatch(home("2026-12-20"), /<progress/);
  const item = state.instances.find(i => i.status === "open");
  state.children.push({ ...state.children[0], id: "mia", name: "Mia" });
  Object.assign(item, { status: "taken", takenBy: "mia" });
  assert.match(home(DAY), /0 av 6 gjort/);
  assert.match(renderApp(viewModel(state, { tab: "uker" })), /Tatt av Mia/);
  const paused = materialize(blankState(), DAY);
  setPause(paused, "fugl", "2026-12-11", "2027-01-01", DAY);
  materialize(paused, DAY);
  const html = renderApp(viewModel(paused, { tab: "oversikt" }));
  assert.match(html, /Pause til 1\. januar/);
  assert.doesNotMatch(html, /<progress|betaler denne uken/);
});

test("Penger skiller familiens ubetalte beløp fra barnets lommebok og historikk", () => {
  const state = blankState();
  state.children.push({ ...state.children[0], id: "mia", name: "Mia" });
  materialize(state, DAY);
  const make = (id, childId, amountKr, paid) => ({ id, childId, amountKr, paid, payer: "nils", detail: [{ title: EVIL, amountKr }] });
  state.payouts = [make("u1", "mia", 100, false), make("u2", "fugl", 50, false), make("u3", "mia", 70, true)];
  const page = allPayments => renderApp(viewModel(state, { tab: "penger", allPayments, child: state.children[1] }));
  const all = page(true);
  assert.match(all, /Alle<\/strong><span class="tiny">150\s?kr/);
  assert.equal(all.split('data-action="mark-paid"').length, 3);
  assert.doesNotMatch(all, /betaling-u3|Tidligere utbetalinger|class="card wallet"/);
  assert.ok(!all.includes(EVIL));
  const mia = page(false);
  assert.match(mia, /id="betaling-u1"/);
  assert.doesNotMatch(mia, /betaling-u2|betaling-u3/);
  assert.match(mia, /Tidligere utbetalinger/);
  assert.match(mia, /Se oppgaver/);
  assert.ok(!mia.includes(EVIL));
  assert.ok(markPaid(state, "u1").ok);
  assert.doesNotMatch(page(false), /data-action="mark-paid"/);
  assert.ok(markPaid(state, "u2").ok);
  assert.match(page(true), /Alt er betalt/);
});

test("Flere detaljer viser hurtigutkastet som en ny oppgave og behandler beløpet som tekst", () => {
  const state = materialize(blankState(), DAY);
  const editor = amountKr => renderApp(viewModel(state, { screen: { type: "chore", chore: { title: "Rydd boden", amountKr } } }));
  const html = editor("65");
  assert.match(html, /name="title"[^>]*value="Rydd boden"/);
  assert.match(html, /name="amount"[^>]*value="65"/);
  assert.match(html, />Legg til oppgave</);
  assert.doesNotMatch(html, /delete-chore/);
  assert.ok(!editor(EVIL).includes(EVIL));
});

test("Godkjenn viser oppgavesum, bonus, total og betaler før knappen", () => {
  const state = blankState();
  Object.assign(state.children[0], { bonusChores: 1, bonusAmount: 50 });
  materialize(state, DAY);
  const item = state.instances.find(i => i.status === "open");
  toggleInstance(state, item.id);
  assert.ok(submitWeek(state, item.periodId, DAY).ok);
  const html = renderApp(viewModel(state, { tab: "godkjenning" }));
  const summary = html.slice(html.indexOf('class="approval-total"'), html.indexOf(">Godkjenn 1 oppgave<"));
  assert.match(summary, /<dt>Oppgaver<\/dt><dd>80\s?kr/);
  assert.match(summary, /<dt>Bonus<\/dt><dd>50\s?kr/);
  assert.match(summary, /<dt>Ved godkjenning<\/dt><dd>130\s?kr/);
  assert.match(summary, /betaler Fugl etter godkjenning/);
});

test("Barnets fremdrift og innsending teller valget som mangler, også siste dag", () => {
  const state = blankState();
  for (const c of state.chores.slice(0, 2)) Object.assign(c, { choiceGroup: "Vask", choicePick: 1 });
  materialize(state, DAY);
  const period = Object.values(state.periods).find(p => p.start <= DAY && DAY <= p.end);
  const child = () => renderApp(viewModel(state, { role: "child", today: period.end }));
  for (const item of state.instances.filter(i => i.periodId === period.id)) toggleInstance(state, item.id);
  const missing = child();
  assert.match(missing, /5 av 6 gjort/);
  assert.match(missing, /<progress max="6" value="5"/);
  assert.match(missing, /data-action="find-choice"/);
  assert.match(missing, /class="primary sticky above-dock"[^>]*>Send 5 oppgaver til godkjenning/);
  assert.match(missing, /Resten av uken forblir åpen/);
  assert.doesNotMatch(missing, /class="week-confirm"/);
  const option = state.chores[0];
  assert.ok(pickChore(state, period.id, option.id).ok);
  const chosen = child();
  assert.match(chosen, /5 av 6 gjort/);
  assert.doesNotMatch(chosen, /data-action="find-choice"/);
  toggleInstance(state, state.instances.find(i => i.periodId === period.id && i.choreId === option.id).id);
  const ready = child();
  assert.match(ready, /6 av 6 gjort/);
  assert.match(ready, /Send til godkjenning/);
  assert.doesNotMatch(ready, /class="btn-note"/);
  assert.doesNotMatch(ready, /<dialog/);
});

test("Ekstra viser godkjenning, Meg viser riktig betalt og ubetalt beløp i samme uke", () => {
  const state = materialize(blankState(), DAY);
  const { mission } = proposeMission(state, "fugl", { title: "Sykkel", solution: "Vask", priceKr: 50 });
  assert.ok(approveMission(state, mission.id, DAY).ok);
  const item = state.instances.find(i => i.missionId === mission.id);
  toggleInstance(state, item.id);
  assert.ok(submitWeek(state, item.periodId, DAY).ok);
  const { payout } = approvePending(state, item.periodId, DAY);
  const page = tab => renderApp(viewModel(state, { role: "child", tab, missionDraft: null }));
  assert.match(page("oppdrag"), />Godkjent</);
  assert.doesNotMatch(page("oppdrag"), /betalt/i);
  assert.match(page("oppdrag"), /data-to="mine-penger"/);
  assert.match(page("meg"), /id="mine-penger"[^>]*>[\s\S]*?wallet-num">50 kr/);
  state.payouts.push({ ...payout, id: "annen", amountKr: 70, paid: true });
  assert.match(page("meg"), /Betalt 70 kr/);
  assert.match(page("meg"), /Til utbetaling 50 kr/);
  assert.doesNotMatch(page("oppdrag"), />Betalt</);
  assert.ok(markPaid(state, payout.id).ok);
  assert.match(page("oppdrag"), />Betalt</);
  assert.match(page("meg"), /wallet-num">0 kr/);
  assert.match(page("meg"), />Betalt</);
});

test("Oppgaver viser uferdige først, lar enkle oppgaver krysses av og samler ferdige rader", () => {
  const state = blankState();
  state.chores[0].doneCriteria = [];
  materialize(state, DAY);
  const item = state.instances.find(i => i.status === "open" && i.choreId === state.chores[0].id);
  const page = () => renderApp(viewModel(state, { role: "child" }));
  assert.match(rowOf(page(), item.id), /data-action="toggle"[^>]*aria-pressed="false"/);
  assert.doesNotMatch(page(), /finished-tasks/);
  toggleInstance(state, item.id);
  const html = page();
  assert.ok(html.indexOf('class="next-tag"') < html.indexOf('class="finished-tasks"'));
  assert.match(html, /<details class="finished-tasks">\s*<summary id="finished-summary">Ferdige oppgaver \(1\)<span class="summary-sub">Klar til å sendes inn<\/span><\/summary>/);
  assert.match(rowOf(html, item.id), /data-action="toggle"[^>]*aria-pressed="true"/);
  assert.doesNotMatch(html.split("finished-tasks")[0], /data-action="toggle"/);
  toggleInstance(state, item.id);
  assert.doesNotMatch(page(), /finished-tasks/);
});

test("Bonus på Oppgaver og Meg skiller gjort, sendt og godkjent og beholder avtalt beløp", () => {
  const state = materialize(blankState(), DAY);
  const page = (tab = "oppgaver") => renderApp(viewModel(state, { role: "child", tab }));
  const items = state.instances.filter(i => i.status === "open").slice(0, 3);
  assert.match(page(), /Gjør 3 oppgaver til/);
  for (const item of items) toggleInstance(state, item.id);
  assert.match(page(), /Nok huket av. Bonus krever godkjenning/);
  assert.doesNotMatch(page(), /Send inn for å få bonusen godkjent/);
  assert.doesNotMatch(page(), /Bonus godkjent/);
  assert.ok(submitWeek(state, items[0].periodId, DAY).ok);
  assert.match(page(), /Venter på godkjenning/);
  assert.ok(approvePending(state, items[0].periodId, DAY).ok);
  state.children[0].bonusAmount = 90;
  for (const tab of ["oppgaver", "meg"]) assert.match(page(tab), /Bonus godkjent · 50 kr/);
  const other = blankState();
  other.children[0].bonusAmount = 0;
  assert.doesNotMatch(renderApp(viewModel(materialize(other, DAY), { role: "child" })), /task-bonus/);
});

test("Ekstra har valgfrie eksempler og Meg viser penger og mål først", () => {
  const state = materialize(blankState(), DAY);
  const page = tab => renderApp(viewModel(state, { role: "child", tab, missionDraft: null, notice: "", error: "", dbWarning: "" }));
  assert.match(page("oppdrag"), /<details class="mission-examples">[\s\S]*Vis eksempler[\s\S]*<\/details>[\s\S]*Hva vil du gjøre/);
  const period = Object.values(state.periods).find(p => p.start <= DAY && p.end >= DAY);
  state.payouts.push({ id: "p", childId: "fugl", periodId: period.id, amountKr: 60, paid: false, createdAt: DAY + "T18:00:00Z", thanks: "Takk for hjelpen!" });
  const meg = page("meg");
  let previous = -1;
  for (const part of ['id="mine-penger"', '<details class="card goal goal-new">', 'class="mascot"', '<details class="card child-history">', 'Takk for hjelpen!', 'class="card settings"']) {
    const index = meg.indexOf(part, previous + 1);
    assert.ok(index > previous, part);
    previous = index;
  }
  assert.doesNotMatch(meg.replace(/<[^>]*>/g, " "), /streak/i);
});

test("Fuglen viser ukemålet, neste antrekk og siste takk. Hele samlingen kan åpnes etter 15 uker", () => {
  const state = materialize(blankState(), DAY);
  state.children[0].birdName = EVIL;
  const page = () => renderApp(viewModel(state, { role: "child", tab: "meg", notice: "", error: "", dbWarning: "" }));
  const first = page();
  assertSafe(first, "Fuglens navn");
  assert.match(first, /<strong>Sløyfe<\/strong>[\s\S]*1 hel uke igjen/);
  assert.match(first, /Kle på fuglen/);
  assert.match(first, /0 av 7<\/strong> oppgaver gjort denne uken/);
  for (const i of state.instances) toggleInstance(state, i.id);
  const id = state.instances[0].periodId;
  assert.ok(submitWeek(state, id, DAY).ok);
  assert.match(page(), /Du har gjort din del/);
  assert.ok(approvePending(state, id, DAY, DAY + "T14:00:00Z", "Så fint det ble!").ok);
  assert.match(page(), /Så fint det ble![\s\S]*Siste takk fra en forelder/);
  assert.ok(page().indexOf("Bonus godkjent") < page().indexOf("Fuglen min"));
  for (let n = 1; n < 15; n++) {
    const key = "uke" + n;
    state.periods[key] = { ...state.periods[id], id: key, requirements: { fixedIds: [], groups: [] } };
    state.instances.push({ ...state.instances[0], id: key, periodId: key, originPeriodId: key });
  }
  const full = page();
  assert.match(full, /<strong>Solbriller<\/strong>[\s\S]*4 godkjenninger igjen/);
  assert.match(full, /Personlig rekord · <strong>15 uker/);
  const dressing = { auto: false, slot: "effect", clothes: { head: "cap", neck: "", tail: "", effect: "stars" } };
  const room = renderApp(viewModel(state, { role: "child", tab: "meg", dressing }));
  assert.match(room, /Stjerner/);
  assert.doesNotMatch(room, /data-action="dress-save" disabled/);
});

test("Garderoben viser flere låste plagg, blokkerer lagring og er skjult i forhåndsvisningen", () => {
  const state = materialize(blankState(), DAY);
  const dressing = { slot: "head", auto: false, clothes: { head: "crown", neck: "scarf", tail: "", effect: "" } };
  const page = (preview = false) => renderApp(viewModel(state, { role: "child", tab: "meg", dressing, preview, error: "" }));
  assert.match(page(), /Krone · 0 av 10 hele uker/);
  assert.match(page(), /Skjerf · 0 av 6 hele uker/);
  assert.match(page(), /data-action="dress-save" disabled/);
  assert.doesNotMatch(page(true), /data-action="dress-/);
  dressing.auto = true;
  assert.doesNotMatch(page(), /data-action="dress-save" disabled/);
});

test("Garderoben viser begge kravene til solbriller og detektivhatt før lagring", () => {
  const state = materialize(blankState(), DAY);
  const dressing = { slot: "effect", auto: false, clothes: { head: "detective", neck: "", tail: "", effect: "shades" } };
  const page = () => renderApp(viewModel(state, { role: "child", tab: "meg", dressing, error: "" }));
  const approved = { ...state.instances[0], status: "approved" };
  for (let i = 0; i < 24; i++) state.instances.push({ ...approved, id: "oppgave" + i });
  assert.match(page(), /24 av 25 godkjente oppgaver/);
  assert.match(page(), /Foreslå en ekstraoppgave/);
  assert.match(page(), /data-action="dress-save" disabled/);
  state.instances.push({ ...approved, id: "siste", missionId: "egen" });
  assert.doesNotMatch(page(), /data-action="dress-save" disabled/);
});

test("Desember viser snarvei til jul, plagg og favoritt er tilgjengelige hele året", () => {
  const state = materialize(blankState(), DAY);
  state.children[0].favorite = { head: "santa", neck: "holly", tail: "", effect: "snow" };
  const dressing = { auto: false, slot: "head", clothes: { head: "cap", neck: "", tail: "", effect: "" } };
  const page = today => renderApp(viewModel(state, { today, role: "child", tab: "meg", dressing, error: "" }));
  assert.match(page("2026-12-01"), /Prøv juleantrekk/);
  const january = page("2027-01-01");
  assert.doesNotMatch(january, /Prøv juleantrekk/);
  assert.match(january, /Nisselue/);
  assert.match(january, /Prøv favoritten/);
  dressing.clothes = { ...state.children[0].favorite };
  assert.match(page("2027-01-01"), /data-action="dress-star" aria-pressed="true"/);
  dressing.clothes.tail = "bow";
  assert.doesNotMatch(page("2027-01-01"), /data-action="dress-star"/);
});

test("Fuglen på Meg viser triks for tilgjengelige plagg og hilser uten plagg", () => {
  const state = materialize(blankState(), DAY);
  const child = state.children[0];
  child.birdName = "Pip";
  const page = (tab = "meg") => renderApp(viewModel(state, { role: "child", tab, child }));
  assert.match(page(), /aria-label="Si hei · Pip"/);
  child.wardrobe = { head: "phones", neck: "", tail: "", effect: "" };
  assert.doesNotMatch(page(), /Vis triks|trick-notes/);
  child.wardrobe.head = "cap";
  child.birdQuiet = true;
  assert.match(page(), /aria-label="Vis triks · Pip"/);
  assert.match(page(), /class="piece-cap"/);
  assert.doesNotMatch(page("oppgaver"), /Vis triks|piece-cap/);
});

test("Meg viser ett mål, skiller godkjenning fra innsending og låser foreldervisningen", () => {
  const state = materialize(blankState(), DAY);
  state.children[0].birdGoal = "detective";
  const item = { ...state.instances[0], id: "eget", missionId: "egen", status: "pending" };
  state.instances.push(item);
  const page = (preview = false) => renderApp(viewModel(state, { role: "child", tab: "meg", preview }));
  assert.match(page(), /Mitt plaggmål[\s\S]*Detektivhatt[\s\S]*Venter på godkjenning/);
  assert.doesNotMatch(page(true), /data-action="(bird-goal|dress-try)"/);
  item.status = "approved";
  assert.match(page(), /Du fikk plagget![\s\S]*Klart til bruk/);
  assert.doesNotMatch(page(), /data-action="(dress-try|bird-goal)"|Velg mål|Slik får du plagg/);
  assert.match(page(), /data-action="dress-open"/);
});

test("Innstillingene viser fem personligheter, egen demping og låst forhåndsvisning", () => {
  const state = materialize(blankState(), DAY);
  const child = state.children[0];
  child.birdQuiet = true;
  child.birdPersonality = "silly";
  const dressing = { settings: true };
  const form = () => renderApp(viewModel(state, { role: "child", tab: "meg", child, dressing }))
    .split('data-form="set-bird"')[1].split("</form>")[0];
  assert.equal(form().match(/name="personality"/g).length, 5);
  assert.match(form(), /value="silly" checked/);
  assert.match(form(), /name="quiet" checked/);
  assert.doesNotMatch(renderApp(viewModel(state, { role: "parent", tab: "meg", preview: true, dressing })), /data-form="set-bird"/);
  child.birdPersonality = EVIL;
  assert.match(form(), /value="calm" checked/);
});

test("Meg og feiringen deler fuglens fremgang kun i samme tegning", () => {
  const state = materialize(blankState(), DAY);
  const vm = viewModel(state, { role: "child", tab: "meg", celebrate: { title: "Hurra!", text: "Bra!" } });
  let scans = 0;
  state.instances[Symbol.iterator] = function () {
    scans++;
    return Array.prototype[Symbol.iterator].call(this);
  };
  const first = renderApp(vm);
  // Ett oppslag for ukene og én telling av oppgaver, også når feiringen er synlig.
  assert.equal(scans, 2);
  assert.match(first, /1 hel uke igjen/);
  for (let n = 0; n < 24; n++) state.instances.push({ ...state.instances[0], id: "test" + n, status: "approved" });
  const next = renderApp(vm);
  assert.match(next, /1 godkjenning igjen/);
  assert.equal(scans, 4);
});

test("oppgaveskjemaet slipper bare gjennom trygge data-URL-er i data-image", () => {
  const state = materialize(blankState(), DAY);
  const chore = state.chores[0];
  chore.instructionImage = "https://sporingsserver.example/pixel.png";
  const external = renderApp(viewModel(state, { role: "parent", screen: { type: "chore", chore } }));
  assert.match(external, /data-image=""/);
  assert.doesNotMatch(external, /sporingsserver\.example/);
  chore.instructionImage = "data:image/jpeg;base64,/9j/4AAQ";
  const inline = renderApp(viewModel(state, { role: "parent", screen: { type: "chore", chore } }));
  assert.match(inline, /data-image="data:image\/jpeg;base64,\/9j\/4AAQ"/);
});

test("feiringen bruker native dialog og offline-varsel vises når nettet er borte", () => {
  const state = materialize(blankState(), DAY);
  const celebrated = renderApp(viewModel(state, { role: "child", celebrate: { title: "Godkjent!", text: "Flott!" } }));
  assert.match(celebrated, /<dialog class="celebrate" aria-labelledby="celebrate-title">/);
  assert.match(celebrated, /<h2 id="celebrate-title">Godkjent!<\/h2>/);
  assert.match(celebrated, /<canvas id="confetti" aria-hidden="true"><\/canvas>/);
  assert.match(celebrated, /data-action="close-celebrate" autofocus/);

  const offlineHtml = renderApp(viewModel(state, { mode: "cloud", role: "parent", offline: true }));
  assert.match(offlineHtml, /offline-banner/);
  assert.match(offlineHtml, /Ingen nettforbindelse.*endringer krever nett/);
  assert.doesNotMatch(offlineHtml, /lagres i skyen når du er på nett igjen/);
  const onlineHtml = renderApp(viewModel(state, { mode: "cloud", role: "parent", offline: false }));
  assert.doesNotMatch(onlineHtml, /offline-banner/);
});

test("delvis innsending lar uken stå åpen og viser samlet beløp i Godkjenn ved sammenslåing (1.69.0)", () => {
  const state = materialize(blankState(), DAY);
  const page = () => renderApp(viewModel(state, { role: "child" }));
  const week = state.instances.filter(i => i.status === "open");
  const period = week[0].periodId;
  for (const item of week.slice(0, 2)) toggleInstance(state, item.id);
  const partial = page();
  assert.match(partial, /2 av 7 gjort/);
  assert.match(partial, /Ferdige oppgaver \(2\)<span class="summary-sub">Klare til å sendes inn<\/span>/);
  assert.doesNotMatch(partial, /Ferdig \(\d/);
  assert.match(partial, /Send 2 oppgaver til godkjenning/);
  assert.match(partial, /Resten av uken forblir åpen/);
  assert.ok(submitWeek(state, period, DAY).ok);
  assert.ok(approvePending(state, period, DAY).ok);
  toggleInstance(state, week[2].id);
  assert.ok(submitWeek(state, period, DAY).ok);
  const approve = renderApp(viewModel(state, { tab: "godkjenning" }));
  assert.match(approve, /betaler Fugl samlet 250\s?kr for uken/);
});

test("innsendt, avtalt, godkjent og betalt er forskjellige steg", () => {
  const state = materialize(blankState(), DAY);
  const page = tab => renderApp(viewModel(state, { role: "child", tab, missionDraft: null }));
  const open = state.instances.filter(i => i.status === "open");
  const period = open[0].periodId;
  for (const i of open) toggleInstance(state, i.id);
  submitWeek(state, period, DAY);
  assert.match(page("oppgaver"), /class="week-line">Til godkjenning</);
  assert.match(page("meg"), /<h3>Til godkjenning<\/h3>/);
  const { payout } = approvePending(state, period, DAY);
  assert.match(page("oppgaver"), /class="week-line">Uken er godkjent</);
  assert.match(page("meg"), /<h3>Til utbetaling<\/h3>/);
  const { mission } = proposeMission(state, "fugl", { title: "Boden", solution: "Rydd", priceKr: 30 });
  assert.ok(approveMission(state, mission.id, "2026-12-20").ok);
  assert.match(page("oppdrag"), />Avtalt</);
  assert.doesNotMatch(page("oppdrag"), />Godkjent</);
  assert.ok(markPaid(state, payout.id).ok);
  assert.match(page("meg"), /Betalt hittil/);
  assert.match(page("oppdrag"), />Avtalt</);
});

test("ukerekord vises direkte, mål og klær velges bare i garderoben", () => {
  const state = materialize(blankState(), DAY);
  const open = state.instances.filter(i => i.status === "open");
  for (const i of open) toggleInstance(state, i.id);
  submitWeek(state, open[0].periodId, DAY);
  approvePending(state, open[0].periodId, DAY);
  const page = dressing => renderApp(viewModel(state, { role: "child", tab: "meg", dressing, error: "" }));
  assert.match(page(), /<summary>[\s\S]*?<strong>1 uke på rad<\/strong>.*Personlig rekord.*<\/summary>/);
  assert.doesNotMatch(page(), /data-action="bird-goal"|data-form="set-bird"|dress-try/);
  const room = page({ auto: true, slot: "head", trying: "phones" });
  assert.match(room, /Prøver hodetelefoner/);
  assert.match(room, /Velg som plaggmål/);
  assert.match(room, /Tilbake til antrekket/);
  assert.match(room, /<summary>Flere valg<\/summary>[\s\S]*Navn og personlighet/);
  assert.doesNotMatch(room, /data-action="dress-save" disabled/);
});

test("ved retur er bare godkjent beløp til utbetaling og ny innsending venter på nytt", () => {
  const state = materialize(blankState(), DAY);
  const open = state.instances.filter(i => i.status === "open");
  const period = open[0].periodId;
  const page = tab => renderApp(viewModel(state, { role: "child", tab }));
  for (const i of open) toggleInstance(state, i.id);
  assert.match(page("oppgaver"), /Send inn for å få bonusen godkjent/);
  submitWeek(state, period, DAY);
  assert.ok(sendBack(state, period, [open[0].id], "Husk speilet", DAY).ok);
  assert.ok(approvePending(state, period, DAY).ok);
  assert.match(page("oppgaver"), /Må gjøres på nytt/);
  assert.doesNotMatch(page("oppgaver"), /Uken er godkjent/);
  toggleInstance(state, open[0].id);
  submitWeek(state, period, DAY);
  assert.match(page("oppgaver"), /class="week-line">Til godkjenning/);
  assert.match(page("meg"), /Til utbetaling[\s\S]*Til godkjenning · <strong>80 kr/);
  assert.ok(approvePending(state, period, DAY).ok);
  assert.match(page("oppgaver"), /Uken er godkjent/);
  assert.match(page("meg"), /wallet-num">420 kr/);
  assert.equal(state.payouts.filter(p => p.bonusKr > 0).length, 1);
});

test("Barnevelgeren viser fremdrift én gang og beholder direkte valg på alle tre undersidene", () => {
  const state = blankState();
  state.children.push({ ...state.children[0], id: "leo", name: "Leo", position: 1, anchorDate: "2027-01-08" });
  materialize(state, DAY);
  const [first, second] = childrenOf(state);
  const page = (tab, child = first) => renderApp(viewModel(state, { tab, child, notice: "", error: "" }));
  assert.equal((page("oversikt").match(/>Se uker<\/button>/g) || []).length, 2);
  for (const tab of ["oppgaver", "uker"]) {
    const html = page(tab);
    assert.match(html, /data-action="pick-child" data-child="fugl" aria-pressed="true"/);
    assert.match(html, /data-child="leo" aria-pressed="false"/);
    assert.equal((html.match(/0 av 7 gjort/g) || []).length, 1);
    assert.doesNotMatch(html, /Første uke starter/);
    assert.match(page(tab, second), /data-child="leo" aria-pressed="true"[\s\S]*Første uke starter/);
    assert.doesNotMatch(page(tab, second), /0 av 7 gjort/);
  }
  assert.match(page("penger"), /<strong>Alle<\/strong>[\s\S]*data-tab="penger" data-child="leo"/);
});

test("Barnets innstillinger skiller fast betaler fra ukens valg, tilgang og pause", () => {
  const state = materialize(blankState(), DAY);
  const child = { ...childrenOf(state)[0], payerMode: "nils", bonusAmount: 50, bonusChores: 3 };
  const edit = (who, extra = {}) => renderApp(viewModel(state, {
    tab: "mer", childAccounts: [], screen: { type: "child", child: who }, ...extra,
  }));
  const html = edit(child);
  assert.equal((html.match(/class="advanced child-setting">/g) || []).length, 6);
  assert.match(html, /data-child-summary="plan">Annenhver uke · fredag–fredag/);
  assert.match(html, /data-child-summary="payment">Nils betaler fast/);
  assert.match(html, /data-child-summary="bonus">50 kr ved 3 godkjente oppgaver/);
  assert.match(html, /data-child-summary="reminder">Familien · /);
  assert.match(html, /data-child-summary="pause">Ingen pause/);
  assert.match(html, /data-child-summary="access">Ingen app-tilgang/);
  assert.match(html, /data-tab="uker" data-child="fugl" data-to="current-payer"/);
  const weeks = renderApp(viewModel(state, { tab: "uker" }));
  assert.equal((weeks.match(/id="current-payer"/g) || []).length, 1);
  assert.match(edit(child, { addWay: "email" }), /child-setting" open>\s*<summary>Tilgang til appen/);
  assert.doesNotMatch(edit(child, { mode: "demo" }), /data-child-summary="access"/);
  assert.doesNotMatch(edit(child, { today: "2026-12-21" }), /data-to="current-payer"/);
  const fresh = edit(null);
  assert.match(fresh, /child-setting">\s*<summary>Ukeplan/);
  assert.match(fresh, /data-pack-age/);
  assert.match(fresh, /data-action="plan-preset" data-cycle="7" aria-pressed="true"/);
  assert.match(fresh, /data-action="plan-preset" data-cycle="14" aria-pressed="false"/);
  assert.match(fresh, /data-child-summary="bonus">Av/);
  assert.doesNotMatch(fresh, /data-to="current-payer"|data-child-summary="(access|pause)"/);
});

test("Sammendrag følger utkast også før lagring", () => {
  const state = blankState();
  const draft = { anchorDate: "2026-12-19", stayDays: 6, cycleDays: "7", payerSelection: ["nils", "mor"],
    bonusChores: "1", bonusAmount: "60", reminderWeekday: "0", reminderHour: "0" };
  assert.deepEqual(childSummaries(state, draft), {
    plan: "Hver uke · lørdag–fredag", payment: "Nils og Mamma betaler etter tur",
    bonus: "60 kr ved 1 godkjent oppgave", reminder: "søndag kl. 00:00",
  });
  const invalid = childSummaries(state, { ...draft, stayDays: 7, payerSelection: [], bonusAmount: undefined });
  assert.equal(invalid.plan, "Sjekk datoene");
  assert.equal(invalid.payment, "Velg en betaler");
  assert.equal(invalid.bonus, "Av");
});

test("Godkjenn har snarveier bare når både oppgaver og forslag venter", () => {
  const state = materialize(blankState(), DAY);
  const page = () => renderApp(viewModel(state, { tab: "godkjenning" }));
  const pending = state.instances.filter(i => i.periodId === state.instances[0].periodId).slice(0, 3);
  for (const item of pending) item.status = "pending";
  assert.doesNotMatch(page(), /review-jump/);
  proposeMission(state, "fugl", { title: "Rydd boden", solution: "Sorter", priceKr: 50 });
  const html = page();
  assert.match(html, /data-to="review-tasks">Oppgaver \(3\)/);
  assert.match(html, /data-to="review-offers">Forslag \(1\)/);
  assert.match(html, /id="review-tasks" tabindex="-1"[\s\S]*name="thanks"[\s\S]*id="review-offers" tabindex="-1"/);
  assert.match(html, /Ved godkjenning/);
  for (const item of pending) item.status = "open";
  assert.doesNotMatch(page(), /review-jump/);
  assert.match(page(), /Rydd boden/);
});

test("Tilbakemelding under Mer og Meg, bare foreldre kan be om svar", () => {
  const state = materialize(blankState(), DAY);
  const show = (extra) => renderApp(viewModel(state, { tab: "mer", email: "demo@example.com", ...extra }));
  const parent = show({});
  assert.match(parent, /Konto og personvern[\s\S]*Gi tilbakemelding/);
  assert.match(parent, /name="reply"/);
  assert.doesNotMatch(parent, /name="reply" checked/);
  const child = show({ role: "child", tab: "meg" });
  assert.match(child, /Hva synes du om KryssAv/);
  assert.doesNotMatch(child, /name="reply"/);
  for (const html of [parent, child]) {
    assert.match(html, /data-form="feedback"/);
    assert.match(html, /name="message" rows="4" required maxlength="1500"/);
    for (const topic of ["bug","idea","like","other"]) assert.ok(html.includes('value="' + topic + '"'));
  }
  for (const extra of [{ mode: "local" }, { tab: "meg", preview: true }, { tab: "oppgaver" }]) {
    assert.doesNotMatch(show(extra), /data-form="feedback"/);
  }
  assert.match(show({ authView: "login", state: null }), /mailto:kontakt@kryssav.no/);
});

test("Garderoben krasjer ikke hvis et utkast inneholder et ukjent plagg-ID", () => {
  const state = materialize(blankState(), DAY);
  const html = renderApp(viewModel(state, {
    role: "child",
    tab: "meg",
    dressing: {
      owner: "test",
      scroll: 0,
      slot: "head",
      auto: false,
      clothes: { head: "utgatt-plagg", neck: "", tail: "", effect: "" },
    },
  }));
  assert.match(html, /Garderoben/);
  assert.doesNotMatch(html, /dress-replace/);
});

test("Aldersbaserte oppgavepakker i familieoppretting og for barn uten oppgaver", () => {
  const state = materialize(blankState(), DAY);
  const welcome = renderApp(viewModel(state, { authView: "denied", openFamilies: true, email: "mor@example.com", mode: "cloud" }));
  assert.match(welcome, /name="childAge" data-pack-age/);
  assert.match(welcome, /Start med tom liste/);
  assert.match(welcome, /lagres ikke/);

  const preview14 = starterPackPreviewMarkup(packForAge(15));
  assert.match(preview14, /Forslag for 14\+ år/);
  assert.match(preview14, /Vask av badet/);
  assert.match(preview14, /Barnet velger 1 av 2/);
  assert.match(preview14, /Ukebonus \(\+20/);
  assert.match(preview14, /Hverdagsplikter \(uten lønn\)/);

  const hasChores = renderApp(viewModel(state, { tab: "oppgaver" }));
  assert.doesNotMatch(hasChores, /Kom raskt i gang med oppgaver/);
  assert.match(hasChores, /class="card stack starter-more"[\s\S]*Se forslag etter alder[\s\S]*data-pack-append="1"/);

  const appendPreview = starterPackPreviewMarkup(packForAge(15), {
    existingChores: ["Vask av badet"],
    existingDuties: ["Skifte eget sengetøy ved behov"],
    keepExistingBonus: true,
  });
  assert.match(appendPreview, /class="pack-item pack-existing"[\s\S]*value="bad-vask"(?! checked)[\s\S]*Allerede på listen/);
  assert.match(appendPreview, /name="packBonus" value="1"(?! checked)[\s\S]*Beholder gjeldende ukebonus/);
  assert.match(appendPreview, /class="pack-item pack-existing"[\s\S]*name="packDuty" value="sengetoy"(?! checked)[\s\S]*Allerede på listen/);

  const empty = materialize(blankState(), DAY);
  empty.chores = [];
  const noChores = renderApp(viewModel(empty, { tab: "oppgaver" }));
  assert.match(noChores, /Kom raskt i gang med oppgaver/);
  assert.match(noChores, /data-form="apply-starter-pack"/);
  assert.doesNotMatch(noChores, /class="card stack starter-more"/);
});

test("Ekstrajobber denne uken vises på Oversikt, Oppgaver, skjema, barnevisning og Godkjenn (1.70.0)", () => {
  const state = materialize(blankState(), DAY);
  const overviewHtml = renderApp(viewModel(state, { tab: "oversikt" }));
  assert.match(overviewHtml, /data-action="new-one-off">\+ Ekstrajobb denne uken/);

  const formHtml = renderApp(viewModel(state, { tab: "oversikt", screen: { type: "one-off", childId: "" } }));
  assert.match(formHtml, /data-form="add-one-off"/);
  assert.match(formHtml, /Ny ekstrajobb denne uken/);
  assert.match(formHtml, /Legg ut denne uken/);

  const added = addOneOffChore(state, DAY, { title: "Klipp plenen", amountKr: "75", childId: "fugl" });
  assert.equal(added.ok, true);

  const choresHtml = renderApp(viewModel(state, { tab: "oppgaver" }));
  assert.match(choresHtml, /Ekstrajobber denne uken/);
  assert.match(choresHtml, /Klipp plenen/);
  assert.match(choresHtml, /data-action="delete-one-off"/);

  const childHtml = renderApp(viewModel(state, { role: "child", tab: "oppgaver" }));
  assert.match(childHtml, /Klipp plenen/);
  assert.match(childHtml, /Ekstrajobb/);

  toggleInstance(state, added.instances[0].id, DAY);
  submitWeek(state, added.instances[0].periodId, DAY);
  const approveHtml = renderApp(viewModel(state, { tab: "godkjenning" }));
  assert.match(approveHtml, /Klipp plenen[\s\S]*Ekstrajobb/);
  const choresAfterSubmit = renderApp(viewModel(state, { tab: "oppgaver" }));
  assert.match(choresAfterSubmit, /Til godkjenning/);
  assert.doesNotMatch(choresAfterSubmit, /data-action="delete-one-off"/);
});

test("Kom i gang-sjekkliste på Oversikt vises bare for nye skyfamilier og forsvinner når alt er klart (1.71.0)", () => {
  const state = materialize(blankState(), DAY);
  // I lokal/prøvemodus vises den ikke.
  assert.equal(onboardingSteps(viewModel(state, { mode: "local", tab: "oversikt" })).length, 0);
  assert.doesNotMatch(renderApp(viewModel(state, { mode: "demo", tab: "oversikt" })), /onboarding-card/);

  // Ny familie i skymodus med oppgaver, uten barnetelefon og med varsler av: 1 av 3 gjort.
  const freshVm = viewModel(state, {
    mode: "cloud",
    tab: "oversikt",
    childAccounts: [],
    codeMembers: [],
    push: { offer: "off" },
  });
  const steps = onboardingSteps(freshVm);
  assert.equal(steps.length, 3);
  assert.deepEqual(steps.map((s) => [s.id, s.done]), [["tasks", true], ["child-phone", false], ["push", false]]);
  const html = renderApp(freshVm);
  assert.match(html, /id="onboarding-title">Kom i gang/);
  assert.match(html, /1 av 3 gjort/);
  assert.match(html, /data-action="setup-child-phone" data-id="fugl"/);
  assert.match(html, /data-action="setup-push"/);
  assert.match(html, /data-action="dismiss-setup"/);

  // Når barnet er koblet til (eller invitert) og varsler er på, forsvinner kortet automatisk.
  const allDoneVm = viewModel(state, {
    mode: "cloud",
    tab: "oversikt",
    childAccounts: ["fugl"],
    codeMembers: [],
    push: { offer: "on" },
  });
  assert.equal(onboardingSteps(allDoneVm).length, 0);
  assert.doesNotMatch(renderApp(allDoneVm), /onboarding-card/);

  // Skjult av bruker -> vises ikke.
  assert.equal(onboardingSteps({ ...freshVm, setupDismissed: true }).length, 0);

  // Etablert familie (har utbetaling fra før) -> vises ikke.
  const established = structuredClone(state);
  established.payouts.push({ id: "pay-1", periodId: "fugl_2026-12-11", childId: "fugl", amountKr: 50, bonusKr: 0, choreKr: 50, payer: "nils", paid: true, createdAt: `${DAY}T12:00:00Z` });
  assert.equal(onboardingSteps(viewModel(established, { mode: "cloud", tab: "oversikt", childAccounts: [], codeMembers: [], push: { offer: "off" } })).length, 0);

  // openAccess åpner «Tilgang til appen» direkte på barnekortet.
  const accessOpen = renderApp(viewModel(state, {
    mode: "cloud",
    tab: "oversikt",
    childAccounts: [],
    screen: { type: "child", child: state.children[0], openAccess: true },
  }));
  assert.match(accessOpen, /child-setting" open>\s*<summary>Tilgang til appen/);
});

test("Penger viser fordeling mellom voksne og spontan bonus uten å trigge ukens oppgavebonus (1.73.0)", () => {
  const state = materialize(blankState(), DAY);
  state.children[0].bonusAmount = 50;
  state.children[0].bonusChores = 2;

  // Før utbetalinger vises knappen + Gi en bonus, men ikke fordeling mellom voksne.
  const emptyPenger = renderApp(viewModel(state, { tab: "penger" }));
  assert.match(emptyPenger, /data-action="new-bonus"/);
  assert.doesNotMatch(emptyPenger, /Fordeling mellom voksne/);

  // Bonus-skjemaet viser begrunnelse, beløp, betaler og hilsen.
  const formHtml = renderApp(viewModel(state, { tab: "penger", screen: { type: "bonus", childId: "fugl" } }));
  assert.match(formHtml, /data-form="give-bonus"/);
  assert.match(formHtml, /name="reason"/);
  assert.match(formHtml, /name="amount"/);
  assert.match(formHtml, /name="payer"/);
  assert.match(formHtml, /name="thanks"/);

  // Spontan bonus vises under Penger med «Se bonus» og «Fordeling mellom voksne».
  const res = giveBonus(state, DAY, {
    childId: "fugl",
    reason: "Hjalp til med middagen",
    amountKr: 35,
    payer: "nils",
    thanks: "Flott innsats!",
  }, `${DAY}T12:00:00Z`);
  assert.equal(res.ok, true);
  const pengerHtml = renderApp(viewModel(state, { tab: "penger" }));
  assert.match(pengerHtml, /Se bonus/);
  assert.match(pengerHtml, /Hjalp til med middagen/);
  assert.match(pengerHtml, /Fordeling mellom voksne/);
  assert.match(pengerHtml, /35 kr ubetalt/);
  assert.match(pengerHtml, /Ajour/);

  // Spontan bonus skal IKKE vise «Bonus godkjent» for ukens oppgavebonus hos barnet.
  const childTasks = renderApp(viewModel(state, { role: "child", tab: "oppgaver" }));
  assert.doesNotMatch(childTasks, /Bonus godkjent/);
  assert.match(childTasks, /50 kr i bonus/);

  // På barnets Meg vises bonusen under Tidligere uker og betalinger som «Bonus · 35 kr», ikke «0 oppgaver».
  const childMeg = renderApp(viewModel(state, { role: "child", tab: "meg" }));
  assert.match(childMeg, /Bonus · 35 kr/);
  assert.match(childMeg, /Hjalp til med middagen/);
});

test("Sparemål-stripe på Oppgaver, sjekkliste-punktteller og raske takkechips i Godkjenn (1.75.0)", () => {
  const state = materialize(blankState(), DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const week = state.instances.filter((item) => item.periodId === period.id);
  const withChecklist = week.find((item) => (item.doneCriteria || []).length >= 2);
  assert.ok(withChecklist, "Testen trenger en oppgave med minst to punkter");

  // Uten aktivt sparemål vises ikke sparemål-stripen på Oppgaver.
  const beforeGoal = renderApp(viewModel(state, { role: "child", tab: "oppgaver" }));
  assert.doesNotMatch(beforeGoal, /class="goal-strip/);

  // Sjekkliste-boksen viser 0/N før noe er huket av, 1/N med .partial ved delvis fullføring, og forsvinner ved ferdig.
  const n = withChecklist.doneCriteria.length;
  assert.match(rowOf(beforeGoal, withChecklist.id), new RegExp(`<span class="checklist-count">0/${n}</span>`));
  toggleCriterion(state, withChecklist.id, withChecklist.doneCriteria[0]);
  const partialHtml = renderApp(viewModel(state, { role: "child", tab: "oppgaver" }));
  const partialRow = rowOf(partialHtml, withChecklist.id);
  assert.match(partialRow, /class="check checklist partial"/);
  assert.match(partialRow, new RegExp(`<span class="checklist-count">1/${n}</span>`));

  // Aktivt sparemål vises som kompakt stripe på Oppgaver som lenker til #sparemal på Meg.
  assert.equal(setGoal(state, "fugl", { title: "Ny sparkesykkel", targetKr: 400, startKr: 150 }, `${DAY}T09:00:00Z`).ok, true);
  const withGoal = renderApp(viewModel(state, { role: "child", tab: "oppgaver" }));
  assert.match(withGoal, /class="goal-strip"[^>]*data-tab="meg" data-to="sparemal"/);
  assert.match(withGoal, /Sparemål: <strong>Ny sparkesykkel<\/strong>/);
  assert.match(withGoal, /250 kr igjen · 37 %/);
  assert.match(withGoal, /<progress class="goal-strip-bar"/);

  // Når målet nås, vises feiringstekst i stripen.
  assert.equal(giveBonus(state, DAY, { childId: "fugl", reason: "Hjalp i hagen", amountKr: 250, payer: "nils" }, `${DAY}T10:00:00Z`).ok, true);
  const reachedGoal = renderApp(viewModel(state, { role: "child", tab: "oppgaver" }));
  assert.match(reachedGoal, /class="goal-strip goal-reached"/);
  assert.match(reachedGoal, /Målet er nådd! Se på Meg/);

  // Meg-fanen har ankeret id="sparemal" for direkte hopp fra Oppgaver.
  const megHtml = renderApp(viewModel(state, { role: "child", tab: "meg" }));
  assert.match(megHtml, /id="sparemal"/);

  // Godkjenn-skjemaet viser raske takkechips.
  toggleInstance(state, week[0].id);
  assert.equal(submitWeek(state, period.id, DAY).ok, true);
  const approveForm = renderApp(viewModel(state, { tab: "godkjenning" }));
  assert.match(approveForm, /data-action="thanks-chip" data-text="Kjempebra jobbet!"/);
  assert.match(approveForm, /data-action="thanks-chip" data-text="Takk for god hjelp!"/);
  assert.match(approveForm, /data-action="thanks-chip" data-text="Ryddig og fint!"/);
  assert.match(approveForm, /data-action="thanks-chip" data-text="God innsats denne uken!"/);
});

test("Alderstilpasset barnevisning: enkel visning uten fugl og ikoner på hverdagsplikter (1.76.0)", () => {
  const state = materialize(blankState(), DAY);
  state.duties = [
    { id: "d-1", title: "Legge skittentøy i skittentøyskurven", childId: "fugl", position: 0, active: true },
    { id: "d-2", title: "Skifte eget sengetøy", childId: "fugl", position: 1, active: true },
    { id: "d-3", title: "Skylle matboksen", childId: "fugl", position: 2, active: true },
  ];

  // Standardvisning viser fugl i topplinjen, Fuglen min på Meg og ikoner på hverdagsplikter.
  const normalTasks = renderApp(viewModel(state, { role: "child", tab: "oppgaver" }));
  assert.match(normalTasks, /class="bird/);
  assert.match(normalTasks, /<article class="duty">[\s\S]*<span class="chore-icon small" aria-hidden="true">🧺<\/span>[\s\S]*Legge skittentøy/);
  assert.match(normalTasks, /<span class="chore-icon small" aria-hidden="true">🛏️<\/span>[\s\S]*Skifte eget sengetøy/);
  assert.match(normalTasks, /<span class="chore-icon small" aria-hidden="true">🎒<\/span>[\s\S]*Skylle matboksen/);

  const normalMeg = renderApp(viewModel(state, { role: "child", tab: "meg" }));
  assert.match(normalMeg, /<h2>Fuglen min<\/h2>/);
  assert.match(normalMeg, /data-action="bird-hidden" data-hidden="0" aria-pressed="true"/);
  assert.match(normalMeg, /data-action="bird-hidden" data-hidden="1" aria-pressed="false"/);

  // Foreldre ser også ikonene i sin hverdagsplikt-liste.
  const parentTasks = renderApp(viewModel(state, { role: "parent", tab: "oppgaver" }));
  assert.match(parentTasks, /data-action="edit-duty" data-id="d-1"[\s\S]*🧺/);

  // Enkel visning skjuler fuglen i topplinjen, erstatter Fuglen min med Ukeoversikt og tilpasser feiringen.
  state.children[0].birdHidden = true;
  const simpleTasks = renderApp(viewModel(state, { role: "child", tab: "oppgaver" }));
  assert.doesNotMatch(simpleTasks, /<svg class="bird/);
  const simpleExtra = renderApp(viewModel(state, { role: "child", tab: "oppdrag", missionDraft: null }));
  assert.doesNotMatch(simpleExtra, /<svg class="bird/);

  const simpleMeg = renderApp(viewModel(state, { role: "child", tab: "meg" }));
  assert.doesNotMatch(simpleMeg, /Fuglen min|Kle på fuglen|<svg class="bird/);
  assert.match(simpleMeg, /<h2>Ukeoversikt<\/h2>/);
  assert.match(simpleMeg, /data-action="bird-hidden" data-hidden="1" aria-pressed="true"/);

  const simpleCelebrate = renderApp(viewModel(state, {
    role: "child",
    tab: "oppgaver",
    celebrate: { title: "Godkjent!", text: "150 kr godkjent.", quote: "Bra jobbet!" },
  }));
  assert.match(simpleCelebrate, /class="celebrate simple"/);
  assert.match(simpleCelebrate, /class="celebrate-badge"/);
  assert.match(simpleCelebrate, />Flott!<\/button>/);
  assert.doesNotMatch(simpleCelebrate, /<svg class="bird/);
});

test("Delt enhet (barne-modus på forelderens enhet) lar barnet krysse av og sende inn uten tilgang til foreldrekonto (1.77.0)", () => {
  const state = blankState();
  state.chores[0].doneCriteria = [];
  materialize(state, DAY);
  const period = Object.values(state.periods).find((item) => item.start <= DAY && item.end >= DAY);
  const open = state.instances.filter((item) => item.periodId === period.id && item.status === "open");
  const simpleTask = open.find((item) => !(item.doneCriteria || []).length);
  assert.ok(simpleTask);

  // Oversikt viser snarvei for å åpne delt enhet-modus for barnet.
  const overview = renderApp(viewModel(state, { role: "parent", tab: "oversikt" }));
  assert.match(overview, /data-action="shared-child" data-child="fugl"[^>]*>La Fugl krysse av her<\/button>/);

  // Forhåndsvisning har snarvei til å gå rett over i aktiv delt enhet-modus.
  const preview = renderApp(viewModel(state, { role: "parent", tab: "oppgaver", preview: true }));
  assert.match(preview, /data-action="shared-child"[^>]*>La Fugl krysse av her<\/button>/);

  // I delt enhet-modus er avkrysningsbokser og innsending aktive (ikke disabled), og topplinjen har «Tilbake til forelder».
  toggleInstance(state, simpleTask.id);
  const sharedTasks = renderApp(viewModel(state, { role: "parent", tab: "oppgaver", sharedChild: true }));
  assert.match(sharedTasks, /class="shared-bar"[\s\S]*delt enhet[\s\S]*data-action="exit-shared-child"/);
  assert.match(sharedTasks, /data-action="submit-week"/);
  assert.doesNotMatch(rowOf(sharedTasks, simpleTask.id), /data-action="toggle"[^>]*disabled/);

  // Ekstra-fanen viser status uten aktivt forslagsskjema.
  const sharedExtra = renderApp(viewModel(state, { role: "parent", tab: "oppdrag", sharedChild: true }));
  assert.match(sharedExtra, /På delt enhet kan du se ekstraoppgaver her/);
  assert.doesNotMatch(sharedExtra, /data-form="propose-mission"/);

  // Meg-fanen skjuler forelderens innstillinger, Logg ut, tilbakemelding og garderobeknapp.
  assert.equal(setGoal(state, "fugl", { title: "Sykkel", targetKr: 500 }, `${DAY}T09:00:00Z`).ok, true);
  const sharedMeg = renderApp(viewModel(state, { role: "parent", tab: "meg", sharedChild: true, mode: "cloud", email: "forelder@test.no" }));
  assert.match(sharedMeg, /Sparemålet mitt[\s\S]*Sykkel/);
  assert.doesNotMatch(sharedMeg, /Innstillinger|data-action="logout"|data-action="dress-open"|data-form="feedback"|forelder@test\.no|Endre målet/);
});

test("Oversikt har snarvei til telefonkobling, tydeligere tilkoblingsvalg og ryddigere Garderobe (1.78.0)", () => {
  const state = materialize(blankState(), DAY);
  const child = state.children[0];

  // Oversikt viser snarvei når barnet ikke har app-tilgang i skyen, og skjuler den når barnet har tilgang, er invitert eller i prøvemodus.
  const cloudNoPhone = renderApp(viewModel(state, { role: "parent", tab: "oversikt", mode: "cloud", childAccounts: [], codeMembers: [] }));
  assert.match(cloudNoPhone, /data-action="setup-child-phone" data-id="fugl"[^>]*>Koble til Fugls telefon ›<\/button>/);

  const cloudConnected = renderApp(viewModel(state, { role: "parent", tab: "oversikt", mode: "cloud", childAccounts: ["fugl"], codeMembers: [] }));
  assert.doesNotMatch(cloudConnected, /class="text-btn home-connect"/);

  const cloudInvited = renderApp(viewModel({
    ...state,
    allowedEmails: [{ email: "fugl@example.com", role: "child", childId: "fugl", displayName: "Fugl" }],
  }, { role: "parent", tab: "oversikt", mode: "cloud", childAccounts: [], codeMembers: [] }));
  assert.doesNotMatch(cloudInvited, /class="text-btn home-connect"/);

  const localOverview = renderApp(viewModel(state, { role: "parent", tab: "oversikt", mode: "local", childAccounts: [], codeMembers: [] }));
  assert.doesNotMatch(localOverview, /class="text-btn home-connect"/);

  // Tilkoblingskortet forklarer hvert valg tydelig og tipser om delt enhet når ingen telefon er koblet til.
  const phoneCard = renderApp(viewModel(state, {
    tab: "mer",
    morePage: "familien",
    mode: "cloud",
    codeLogin: true,
    screen: { type: "child", child, openAccess: true },
  }));
  assert.match(phoneCard, /Anbefalt uten e-post/);
  assert.match(phoneCard, /Barnet har egen e-post eller Google-konto/);
  assert.match(phoneCard, /Du får en engangskode du taster inn på barnets telefon/);
  assert.match(phoneCard, /krysse av på din enhet fra Oversikt/);

  // Garderoben viser antall åpne plagg totalt og per kategori, markerer låste plagg tydelig og har fjernet erstatningsteksten.
  const room = renderApp(viewModel(state, {
    role: "child",
    tab: "meg",
    dressing: { slot: "head", auto: true, clothes: { head: "cap", neck: "", tail: "", effect: "" } },
  }));
  assert.match(room, /\d+ av \d+ plagg åpnet/);
  assert.match(room, /Ukeantrekk · /);
  assert.match(room, /data-action="dress-slot" data-id="head"[\s\S]*?<small>\d+\/\d+<\/small>/);
  assert.match(room, /class="locked" data-action="dress-item"/);
  assert.match(room, /🔒 /);
  assert.doesNotMatch(room, /dress-replace/);
});

test("Mobilkortet står mellom rollevalg og eksempeluke. På datamaskinen står det etter FAQ", () => {
  const home = device => renderApp(viewModel(blankState(), { authView: "login", install: { device, canPrompt: true } }));
  for (const device of ["ios", "android"]) {
    const html = home(device);
    assert.match(html, /role-choice.*try-demo.*data-install-slot="start".*sample-panel.*Hvordan får jeg KryssAv på mobilen/s);
    assert.equal(html.split('data-install-slot="start"').length, 2);
  }
  assert.match(home("desktop"), /sample-panel.*landing-faq.*data-install-slot="start"/s);
});

test("Kun vanlige innloggede mobilbrukere får påminnelsen på sin første hovedside", () => {
  const state = materialize(blankState(), DAY);
  for (const [role, tab] of [["parent","oversikt"], ["child","oppgaver"]]) {
    const html = (extra, options = {}) => renderApp(viewModel(state, {
      role, tab, install: { device: "ios", remind: true, ...extra }, ...options,
    }));
    assert.match(html({}), /section class="install install-mobile" data-install-slot="reminder"/);
    for (const extra of [{ remind: false }, { installed: true }, { standalone: true }, { dismissed: true }, { device: "desktop" }]) {
      assert.doesNotMatch(html(extra), /data-guide/);
    }
    for (const options of [{mode:"local"}, {sharedChild:true}, {preview:true}]) {
      assert.doesNotMatch(html({}, options), /data-install-slot="reminder"/);
    }
  }
});
