import { escapeHtml as e, svgIcon } from "./view-helpers.js";
import { birdMarkup } from "./bird.js";
import { formatKr, formatShortDate, installOffer } from "./logic.js";
import { PACK_AGES, packForAge, packSummary } from "./starter-packs.js";

// Googles «G» slik Google selv tegner den på innloggingsknapper. Fargene skal ikke endres.
const GOOGLE_G = `<svg class="google-g" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
</svg>`;

// Eksempeluken på forsiden: to godkjente (120 kr) og én ugjort (40 kr). Bare godkjente oppgaver gir penger.
export const SAMPLE_TASKS = [
  { id: "oppvask", title: "Tøm oppvaskmaskinen", amountKr: 50 },
  { id: "bad", title: "Vask badet", amountKr: 70 },
  { id: "klaer", title: "Brett klær", amountKr: 40 },
];

export function initialSampleWeek() {
  return {
    role: "child",
    tasks: [
      { id: "oppvask", done: true, approved: true },
      { id: "bad", done: true, approved: true },
      { id: "klaer", done: false, approved: false },
    ],
  };
}

export function sampleWeekSummary(sample) {
  const current = sample || initialSampleWeek();
  const items = SAMPLE_TASKS.map((meta, index) => {
    const state = current.tasks?.[index] || { done: false, approved: false };
    const done = Boolean(state.done);
    const approved = done && Boolean(state.approved);
    const waiting = done && !approved;
    return { ...meta, done, approved, waiting };
  });
  const totalKr = items.reduce((sum, item) => sum + item.amountKr, 0);
  const approvedKr = items.reduce((sum, item) => sum + (item.approved ? item.amountKr : 0), 0);
  const percent = totalKr ? Math.round((approvedKr / totalKr) * 100) : 0;
  const doneCount = items.filter((item) => item.done).length;
  const approvedCount = items.filter((item) => item.approved).length;
  const waitingCount = items.filter((item) => item.waiting).length;
  return {
    role: current.role === "parent" ? "parent" : "child",
    items,
    totalKr,
    approvedKr,
    percent,
    doneCount,
    approvedCount,
    waitingCount,
  };
}

export function toggleSampleTask(sample, id) {
  const current = sample || initialSampleWeek();
  const role = current.role === "parent" ? "parent" : "child";
  const tasks = SAMPLE_TASKS.map((meta, index) => {
    const state = current.tasks?.[index] || { done: false, approved: false };
    const done = Boolean(state.done);
    const approved = done && Boolean(state.approved);
    if (meta.id !== id) return { id: meta.id, done, approved };
    if (role === "parent") {
      if (!done) return { id: meta.id, done: false, approved: false };
      return { id: meta.id, done: true, approved: !approved };
    }
    if (done) return { id: meta.id, done: false, approved: false };
    return { id: meta.id, done: true, approved: false };
  });
  return { role, tasks };
}

const PARENT_ICON = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="16" cy="11" r="5"/><path d="M6 27a10 10 0 0 1 20 0"/></svg>`;

// Forelder og barn bruker samme innlogging. Valget styrer tekst og navigasjon, aldri tilgang.
export function loginView(vm) {
  const step = vm.loginStep || "start";
  if (step === "adult" || step === "child-email") return accountStep(vm, step === "child-email");
  if (step === "code" && vm.pendingEmail) return codeStep(vm);
  if (step === "child") return childStep(vm);
  return startStep(vm);
}

// Feil og beskjeder står i steget, rett under overskriften, så de synes uten å bla.
function loginNotes(vm) {
  const error = vm.error ? `<div class="note" role="alert">${e(vm.error)}</div>` : "";
  const ok = vm.notice ? `<div class="note ok" role="status">${e(vm.notice)}</div>` : "";
  return error + ok;
}

function loginHeader({ home = false, backStep = "start" } = {}) {
  const logo = `<img class="login-logo" src="./icons/logo-liggende.png" alt="KryssAv" width="557" height="120">`;
  const brand = home
    ? `<span class="login-brand">${logo}</span>`
    : `<button class="login-brand login-brand-btn" type="button" data-action="login-step" data-step="start" aria-label="KryssAv – til forsiden">${logo}</button>`;
  const nav = home
    ? `<button class="login-nav-btn" type="button" data-action="scroll-about">Slik fungerer det</button>`
    : `<button class="login-nav-btn login-back" type="button" data-action="login-step" data-step="${e(backStep)}"><span aria-hidden="true">←</span> Tilbake</button>`;
  return `<header class="login-header">${brand}${nav}</header>`;
}

function loginFooter() {
  return `
    <footer class="landing-footer">
      <p class="tiny trust-note">Laget for norske familier · Data lagret i EU · Last ned eller slett alt når du vil</p>
      <p class="tiny privacy-link"><a href="./personvern.html">Personvern</a><span aria-hidden="true">·</span><a href="mailto:kontakt@kryssav.no?subject=KryssAv">Kontakt oss</a></p>
    </footer>`;
}

function mobileInstall(install) {
  return install?.apple || ["ios", "android"].includes(install?.device);
}

function startStep(vm) {
  const mobile = mobileInstall(vm.install);
  const demo = vm.canDemo === false ? "" : `
    <button class="login-demo-link" type="button" data-action="try-demo">Prøv uten konto <span aria-hidden="true">→</span></button>`;
  return `
    <div class="login-page">
      ${loginHeader({ home: true })}
      <main class="login login-start">
        <section class="landing-hero">
          <div class="hero-main">
            <ul class="hero-trust" aria-label="Trygghet">
              <li>Gratis</li>
              <li>Ingen reklame</li>
              <li>Ingen sporing</li>
            </ul>
            <h1 class="login-lead" tabindex="-1">Små oppgaver.<br>Stor <em>mestring.</em></h1>
            <p class="login-description">Fordel oppgaver, følg med på lommepengene og spar til noe gøy. For ett eller to hjem.</p>
            ${loginNotes(vm)}
            <div class="role-choice">
              <button class="role-btn role-btn-primary" type="button" data-action="login-step" data-step="adult">
                <span class="role-ico" aria-hidden="true">${PARENT_ICON}</span>
                <span class="role-copy"><strong>Jeg er forelder</strong><span>Logg inn eller opprett familie</span></span>
                <span class="role-arrow" aria-hidden="true">→</span>
              </button>
              <button class="role-btn role-btn-child" type="button" data-action="login-step" data-step="child">
                <span class="role-ico" aria-hidden="true">${birdMarkup("base", "calm", true)}</span>
                <span class="role-copy"><strong>Jeg er barn</strong><span>Se oppgavene og lommepengene dine</span></span>
                <span class="role-arrow" aria-hidden="true">→</span>
              </button>
            </div>
            ${demo}
            ${mobile ? installBlock(vm) : ""}
          </div>
          ${landingPreview(vm.sampleWeek)}
        </section>
        ${loginIntro()}
        ${loginFaq()}
        ${mobile ? "" : installBlock(vm)}
      </main>
      ${loginFooter()}
    </div>`;
}

// Interaktiv eksempeluke isolert i minnet. Bare godkjente oppgaver gir utbetaling.
function landingPreview(sample) {
  const s = sampleWeekSummary(sample);
  const adult = s.role === "parent";
  const greet = adult ? "Majas uke" : "Hei, Maja!";
  let sub;
  if (adult) {
    sub = s.waitingCount > 0
      ? `${s.approvedCount} av ${s.items.length} godkjent · ${s.waitingCount} til godkjenning`
      : `${s.approvedCount} av ${s.items.length} godkjent`;
  } else if (s.waitingCount > 0) {
    sub = `${s.doneCount} av ${s.items.length} gjort · ${s.waitingCount} venter på godkjenning`;
  } else {
    sub = `${s.approvedCount} av ${s.items.length} godkjent`;
  }
  let hint;
  if (adult) {
    if (s.waitingCount > 0) hint = "Trykk på oppgaven som venter for å godkjenne den.";
    else if (s.approvedCount === s.items.length) hint = "Alle oppgaver er godkjent – 160 kr i ukelønn!";
    else hint = "Bytt til Barn for å krysse av flere oppgaver.";
  } else if (s.waitingCount > 0) {
    hint = "Venter på godkjenning – bytt til Forelder for å godkjenne.";
  } else if (s.approvedCount === s.items.length) {
    hint = "Hurra! Alle oppgaver er godkjent (160 kr).";
  } else {
    hint = "Prøv selv – kryss av en oppgave.";
  }
  const tasks = s.items.map((item) => {
    const stateClass = item.approved ? " is-approved" : item.waiting ? " is-waiting" : "";
    const statusText = item.approved
      ? "Godkjent"
      : item.waiting
        ? "Venter på godkjenning"
        : adult ? "Ikke gjort ennå" : "";
    const pressed = adult ? item.approved : item.done;
    const disabled = adult && !item.done ? " disabled" : "";
    return `
      <button class="sample-task${stateClass}" type="button" data-action="sample-task" data-id="${e(item.id)}" aria-pressed="${pressed ? "true" : "false"}"${disabled}>
        <span class="sample-check" aria-hidden="true"></span>
        <span class="sample-task-copy">
          <span class="sample-task-title">${e(item.title)}</span>
          ${statusText ? `<span class="sample-task-status">${e(statusText)}</span>` : ""}
        </span>
        <strong class="sample-task-kr">${e(formatKr(item.amountKr))}</strong>
      </button>`;
  }).join("");
  return `
    <div class="hero-stage">
      <span class="hero-star" aria-hidden="true">✦</span>
      <span class="hero-star hero-star-b" aria-hidden="true">✦</span>
      <section class="sample-panel" aria-labelledby="sample-title">
        <p class="sample-kicker">Eksempeluke</p>
        <div class="sample-tabs" role="group" aria-label="Velg rolle i eksempeluken">
          <button type="button" data-action="sample-role" data-role="child" aria-pressed="${adult ? "false" : "true"}">Barn</button>
          <button type="button" data-action="sample-role" data-role="parent" aria-pressed="${adult ? "true" : "false"}">Forelder</button>
        </div>
        <div class="sample-hello">
          <div>
            <h2 id="sample-title">${e(greet)}</h2>
            <p class="sample-sub">${e(sub)}</p>
          </div>
          ${birdMarkup({ head: "beanie", neck: "scarf" }, "happy", true)}
        </div>
        <div class="sample-meter-row">
          <strong class="sample-money">${e(`${s.approvedKr} av ${formatKr(s.totalKr)}`)}</strong>
          <span class="sample-goal">Ukemål · ${s.percent} %</span>
        </div>
        <progress class="sample-bar" value="${s.approvedKr}" max="${s.totalKr}" aria-label="Godkjent ukelønn: ${s.approvedKr} av ${s.totalKr} kr (${s.percent} %)"></progress>
        <div class="sample-tasks">${tasks}</div>
        <p class="sample-hint" aria-live="polite">${e(hint)}</p>
      </section>
    </div>`;
}

// Tre korte steg om hvordan KryssAv fungerer.
function loginIntro() {
  return `
    <section class="about landing-section" id="about-section" aria-labelledby="about-title" tabindex="-1">
      <h2 id="about-title" class="about-title" tabindex="-1">Slik fungerer KryssAv</h2>
      <ol class="landing-steps">
        <li>
          <span class="step-num" aria-hidden="true">1</span>
          <h3>Fordel oppgavene</h3>
          <p>Velg hva barna skal gjøre, hvor ofte og hvilke oppgaver som gir lommepenger.</p>
        </li>
        <li>
          <span class="step-num" aria-hidden="true">2</span>
          <h3>Kryss av underveis</h3>
          <p>Barna krysser av det de har gjort og ser hvor nær de er sparemålet sitt.</p>
        </li>
        <li>
          <span class="step-num" aria-hidden="true">3</span>
          <h3>Godkjenn og betal</h3>
          <p>Se hvor mye hvert barn har tjent. Betal selv med Vipps eller nettbank og merk beløpet som betalt.</p>
        </li>
      </ol>
    </section>`;
}

function loginFaq() {
  return `
    <section class="landing-section landing-faq-section" aria-labelledby="faq-title">
      <h2 id="faq-title" class="about-title">Vanlige spørsmål</h2>
      <div class="landing-faq">
        <details>
          <summary>Hvordan får jeg KryssAv på mobilen?</summary>
          <p>På iPhone åpner du siden i Safari og velger Del → Legg til på Hjem-skjermen. På Android åpner du menyen i Chrome og velger Legg til på startskjermen eller Installer.</p>
          <p>Du finner også veiledningen under Mer for foreldre og Meg → Innstillinger for barn.</p>
        </details>
        <details>
          <summary>Trenger barnet egen e-post?</summary>
          <p>Nei. Dere kan koble til barnets telefon med en kode.</p>
        </details>
        <details>
          <summary>Kan vi bruke KryssAv i to hjem?</summary>
          <p>Ja. Dere kan lage en egen ukeplan for hvert barn og bytte på hvem som betaler.</p>
        </details>
        <details>
          <summary>Kan vi ha oppgaver uten betaling?</summary>
          <p>Ja. Legg inn vanlige hverdagsplikter uten lønn sammen med oppgaver som gir lommepenger.</p>
        </details>
      </div>
      <button class="primary landing-cta" type="button" data-action="login-step" data-step="adult">Kom i gang gratis <span aria-hidden="true">→</span></button>
    </section>`;
}

// Google øverst. Åpnes appen fra hjemskjermen på iPhone, kommer e-posten først, fordi Google der kan
// åpne Safari, og innloggingen i Safari blir ikke med til appen.
function accountStep(vm, child) {
  const ios = !!(vm.install?.apple && vm.install?.standalone);
  const google = `<button class="google-btn" data-action="login" type="button"${vm.busy ? " disabled" : ""}>${GOOGLE_G}<span>Fortsett med Google</span></button>`;
  const email = `
    <form class="stack login-email" data-form="send-code" novalidate>
      <label class="field"><span>E-postadresse</span><input id="login-email" aria-describedby="login-email-error" name="email" type="email" required autocomplete="email" autocapitalize="off" spellcheck="false" value="${e(vm.pendingEmail || "")}" placeholder="navn@eksempel.no"></label>
      <span id="login-email-error" class="note" role="alert" hidden></span>
      <div class="captcha-slot" data-captcha-slot></div>
      <button class="primary" type="submit" ${vm.busy ? "disabled" : ""}>${vm.busy ? "Sender …" : "Send kode på e-post"}</button>
    </form>
    <p class="tiny login-no-pass">Du trenger ikke passord.</p>`;
  const methods = ios || child
    ? `${email}<div class="or"><span>eller</span></div>${google}${ios ? '<p class="tiny google-hint">Google kan åpne Safari. Vil du logge inn her i appen? Bruk e-posten.</p>' : ""}`
    : `${google}<div class="or"><span>eller bruk e-post</span></div>${email}`;
  return `
    <div class="login-page">
      ${loginHeader({ backStep: child && vm.codeLogin ? "child" : "start" })}
      <main class="login login-step">
        <section class="login-card">
          <h1 tabindex="-1">Logg inn som ${child ? "barn" : "forelder"}</h1>
          <p class="account-intro">${child
            ? "Bruk e-postadressen en forelder har invitert deg med. Spør en voksen hvis du er usikker."
            : "Ny her? Vi oppretter kontoen din første gang du logger inn."}</p>
          ${child ? "" : `<p class="login-invite-note">Ble du invitert? Bruk e-postadressen du ble invitert med, også hvis du velger Google.</p>`}
          ${loginNotes(vm)}
          ${methods}
          ${child ? "" : `<details class="login-help">
            <summary>Har du fått en invitasjon?</summary>
            <p>Bruk e-postadressen du ble invitert med, også hvis du velger Google. Har du fått en familiekode, skriver du den inn etter innlogging.</p>
          </details>`}
        </section>
      </main>
      ${loginFooter()}
    </div>`;
}

// Teksten på «Send ny kode». Supabase sender ikke en ny kode før det har gått et minutt.
export function resendLabel(wait) {
  return wait > 0 ? `Send ny kode om ${wait} s` : "Send ny kode";
}

function codeStep(vm) {
  const wait = Math.max(0, Math.ceil(vm.resendIn || 0));
  const invalid = vm.error ? ' aria-invalid="true"' : "";
  const backStep = vm.childLogin ? "child-email" : "adult";
  return `
    <div class="login-page">
      ${loginHeader({ backStep })}
      <main class="login login-step">
        <section class="login-card">
          <h1 tabindex="-1">Sjekk e-posten</h1>
          <p class="account-intro">Vi har sendt en kode til <strong>${e(vm.pendingEmail)}</strong>.</p>
          ${loginNotes(vm)}
          <form class="stack login-verify" data-form="verify-code" novalidate>
            <label class="field code-field"><span>Innloggingskoden fra e-posten</span><input id="login-code" aria-describedby="login-code-hint login-code-error"${invalid} name="token" required inputmode="numeric" autocomplete="one-time-code" spellcheck="false"></label>
            <p id="login-code-hint" class="tiny">Skriv inn 6–8 sifre fra e-posten.</p>
            <span id="login-code-error" class="note" role="alert" hidden></span>
            <div class="captcha-slot" data-captcha-slot></div>
            <button class="primary" type="submit" ${vm.busy ? "disabled" : ""}>${vm.busy ? "Logger inn …" : "Logg inn"}</button>
          </form>
          <div class="login-code-actions">
            <button class="text-btn resend" type="button" data-action="resend-code" ${wait ? "disabled" : ""}>${resendLabel(wait)}</button>
            <button class="text-btn" type="button" data-action="login-step" data-step="${backStep}">Bruk en annen e-post</button>
          </div>
          <p class="tiny">Ser du ingen e-post, se i søppelposten. Den kan bruke noen minutter.</p>
        </section>
      </main>
      ${loginFooter()}
    </div>`;
}

function childStep(vm) {
  if (!vm.codeLogin) return accountStep(vm, true);
  return `
    <div class="login-page">
      ${loginHeader({ backStep: "start" })}
      <main class="login login-step login-child">
        <section class="login-card">
          ${birdMarkup({ head: "beanie", neck: "scarf" }, "happy", true)}
          <h1 tabindex="-1">Hei! Er du klar?</h1>
          <p class="account-intro">Hvordan vil du koble til familien din?</p>
          ${loginNotes(vm)}
          <div class="captcha-slot" data-captcha-slot></div>
          <div class="child-actions">
            <button class="role-btn role-btn-primary child-action" type="button" data-action="start-pairing"${vm.busy ? " disabled" : ""}>
              <span class="role-copy"><strong>${vm.busy ? "Henter kode …" : "Vis kode til en voksen"}</strong><span>Du viser et 6-sifret tall som den voksne skriver på sin telefon.</span></span>
              <span class="role-arrow" aria-hidden="true">→</span>
            </button>
            ${childCodeChoice()}
          </div>
          <button class="login-demo-link child-email-link" type="button" data-action="login-step" data-step="child-email">Logg inn med e-post</button>
        </section>
      </main>
      ${loginFooter()}
    </div>`;
}

function childCodeChoice() {
  return `<details class="child-code-details">
    <summary class="role-btn child-action">
      <span class="role-copy"><strong>Jeg har fått en kode</strong><span>Skriv inn 10-tegnskoden fra en voksen.</span></span>
      <span class="role-arrow" aria-hidden="true">→</span>
    </summary>
    <div class="child-code-body">
      ${joinCodeForm("Bli med", "Koden fra en forelder")}
    </div>
  </details>`;
}

// Invitasjoner fra en familie. Ingen blir med uten å svare ja (SEC-06).
export function invitesCard(vm) {
  const invites = vm.invites || [];
  if (vm.mode !== "cloud" || vm.preview || vm.sharedChild || !invites.length) return "";
  const as = (invite) => invite.role === "parent" ? "som forelder" : invite.childName ? `som ${e(invite.childName)}` : "som barn";
  return `
    <section class="card stack invites">
      <h2>${invites.length > 1 ? "Invitasjoner" : "Invitasjon"}</h2>
      ${invites.map((invite) => `
        <div class="invite">
          <p><strong>${e(invite.familyName || "En familie")}</strong> vil ha deg med ${as(invite)}.</p>
          <div class="pay-actions">
            <button class="primary" type="button" data-action="accept-invite" data-family="${e(invite.familyId)}" data-name="${e(invite.familyName || "")}">Bli med</button>
            <button class="ghost" type="button" data-action="decline-invite" data-family="${e(invite.familyId)}" data-name="${e(invite.familyName || "")}">Nei takk</button>
          </div>
        </div>`).join("")}
      <p class="tiny">Kjenner du ikke familien, trykk «Nei takk». Da fjernes e-posten din fra listen deres.</p>
    </section>`;
}

// Familier kontoen var forelder i, som er slettet de siste sju dagene (fra 1.12.0). En forelder kan angre.
export function deletedFamiliesCard(vm) {
  const list = vm.deletedFamilies || [];
  if (vm.mode !== "cloud" || vm.preview || vm.sharedChild || !list.length) return "";
  return `
    <section class="card stack invites deleted-families">
      <h2>${list.length > 1 ? "Slettede familier" : "Slettet familie"}</h2>
      ${list.map((family) => `
        <div class="invite">
          <p><strong>${e(family.familyName || "Familien")}</strong> er slettet${family.deletedBy ? ` av ${e(family.deletedBy)}` : ""}. Alt slettes for godt ${family.purgeDay ? e(formatShortDate(family.purgeDay)) : "om sju dager"}.</p>
          <button class="primary" type="button" data-action="restore-family" data-family="${e(family.familyId)}" data-name="${e(family.familyName || "")}">Angre sletting</button>
        </div>`).join("")}
      <p class="tiny">Da kommer alle som var med, tilbake, og alt er som før.</p>
    </section>`;
}

// Koden en voksen har laget under Mer. Den kan skrives med små bokstaver og mellomrom.
function joinCodeForm(button, label = "Familiekode") {
  return `
    <form class="stack" data-form="join-code" novalidate>
      <label class="field"><span>${e(label)}</span><input name="code" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE-12345"></label>
      <button class="primary" type="submit">${e(button)}</button>
    </form>`;
}

export function starterPackSummaryText(pack, selection = {}) {
  const s = packSummary(pack, selection);
  if (s.choreCount === 0 && s.dutyCount === 0) return "Ingen valgt – starter med tom liste";
  const parts = [];
  if (s.choreCount > 0) parts.push(`${s.choreCount} ${s.choreCount === 1 ? "oppgave" : "oppgaver"}`);
  if (s.dutyCount > 0) parts.push(`${s.dutyCount} ${s.dutyCount === 1 ? "hverdagsplikt" : "hverdagsplikter"}`);
  if (s.choreCount > 0) {
    parts.push(s.bonusKr > 0 ? `opptil ${formatKr(s.totalKr)}/uke inkl. bonus` : `${formatKr(s.choreKr)}/uke`);
  }
  return parts.join(" · ");
}

function packChoreItem(chore, existingSet = null) {
  const exists = !!existingSet?.has(chore.title.trim().toLowerCase());
  const times = chore.times > 1 ? `${formatKr(chore.amountKr)} × ${chore.times} i uken` : formatKr(chore.amountKr);
  const meta = [exists ? "Allerede på listen" : "", times, chore.choiceGroup ? "Valgfri" : ""].filter(Boolean).join(" · ");
  return `
    <label class="pack-item${exists ? " pack-existing" : ""}">
      <input type="checkbox" name="packChore" value="${e(chore.key)}"${exists ? "" : " checked"}>
      <span class="pack-item-icon" aria-hidden="true">${e(chore.icon)}</span>
      <span class="pack-item-copy">
        <span class="pack-item-title">${e(chore.title)}</span>
        <span class="pack-item-meta">${e(meta)}</span>
      </span>
    </label>`;
}

// Forhåndsvisning og avkryssing for valgt alderspakke. Brukes både ved familieoppretting og i Oppgaver-fanen.
export function starterPackPreviewMarkup(pack, {
  clearLabel = "Start med tom liste",
  showClear = true,
  existingChores = [],
  existingDuties = [],
  keepExistingBonus = false,
} = {}) {
  if (!pack) return "";
  const existingChoreSet = new Set(existingChores.map((title) => String(title || "").trim().toLowerCase()).filter(Boolean));
  const existingDutySet = new Set(existingDuties.map((title) => String(title || "").trim().toLowerCase()).filter(Boolean));
  const fixed = pack.chores.filter((chore) => !chore.choiceGroup);
  const choices = pack.chores.filter((chore) => chore.choiceGroup);
  const choicePick = choices[0]?.choicePick || 1;
  const initialSelection = {
    choreKeys: pack.chores.filter((chore) => !existingChoreSet.has(chore.title.trim().toLowerCase())).map((chore) => chore.key),
    dutyKeys: pack.duties.filter((duty) => !existingDutySet.has(duty.title.trim().toLowerCase())).map((duty) => duty.key),
    includeBonus: !keepExistingBonus,
  };
  const bonusChecked = !keepExistingBonus;
  const bonusMeta = keepExistingBonus
    ? "Beholder gjeldende ukebonus (huk av for å endre)"
    : `Når minst ${pack.bonusChores} oppgaver er godkjent`;
  return `
    <div class="pack-head">
      <div>
        <strong class="pack-title">Forslag for ${e(pack.label)}</strong>
        <p class="tiny pack-summary" data-pack-summary>${e(starterPackSummaryText(pack, initialSelection))}</p>
      </div>
      ${showClear ? `<button class="text-btn pack-clear" type="button" data-action="clear-pack">${e(clearLabel)}</button>` : ""}
    </div>
    <fieldset class="pack-group">
      <legend>Betalte oppgaver</legend>
      <div class="pack-list">
        ${fixed.map((chore) => packChoreItem(chore, existingChoreSet)).join("")}
      </div>
      ${choices.length ? `
        <p class="tiny pack-subhead">Barnet velger ${choicePick} av ${choices.length}</p>
        <div class="pack-list">
          ${choices.map((chore) => packChoreItem(chore, existingChoreSet)).join("")}
        </div>` : ""}
      ${pack.bonusAmount > 0 ? `
        <label class="pack-item pack-bonus">
          <input type="checkbox" name="packBonus" value="1"${bonusChecked ? " checked" : ""}>
          <span class="pack-item-icon" aria-hidden="true">⭐</span>
          <span class="pack-item-copy">
            <span class="pack-item-title">Ukebonus (+${e(formatKr(pack.bonusAmount))})</span>
            <span class="pack-item-meta" data-pack-bonus-meta>${e(bonusMeta)}</span>
          </span>
        </label>` : ""}
    </fieldset>
    ${pack.duties.length ? `
      <fieldset class="pack-group">
        <legend>Hverdagsplikter (uten lønn)</legend>
        <div class="pack-list">
          ${pack.duties.map((duty) => {
            const exists = existingDutySet.has(duty.title.trim().toLowerCase());
            return `
            <label class="pack-item${exists ? " pack-existing" : ""}">
              <input type="checkbox" name="packDuty" value="${e(duty.key)}"${exists ? "" : " checked"}>
              <span class="pack-item-copy">
                <span class="pack-item-title">${e(duty.title)}</span>
                ${exists ? '<span class="pack-item-meta">Allerede på listen</span>' : ""}
              </span>
            </label>`;
          }).join("")}
        </div>
      </fieldset>` : ""}
    <p class="tiny">Huk bort det som ikke passer. Du kan endre beløp, sjekkpunkter og oppgaver etterpå.</p>`;
}

export function starterPackPicker({
  prefix = "create",
  age = "",
  label = "Barnets alder (valgfritt)",
  hint = "Velg alder for å få forslag til oppgaver. Alderen brukes bare til forslaget og lagres ikke.",
  emptyLabel = "Start med tom liste",
  clearLabel = "Start med tom liste",
  showClear = true,
  append = false,
} = {}) {
  const pack = packForAge(age);
  const selected = pack ? String(Number(age)) : "";
  const hintId = `${prefix}-pack-hint`;
  return `
    <div class="pack-picker" data-pack-picker>
      <label class="field">
        <span>${e(label)}</span>
        <select name="childAge" data-pack-age aria-describedby="${e(hintId)}">
          <option value="">${e(emptyLabel)}</option>
          ${PACK_AGES.map((item) => `<option value="${item.value}"${selected === String(item.value) ? " selected" : ""}>${e(item.label)}</option>`).join("")}
        </select>
      </label>
      <p id="${e(hintId)}" class="tiny">${e(hint)}</p>
      <div class="pack-preview stack" data-pack-preview data-clear-label="${e(clearLabel)}" data-show-clear="${showClear ? "1" : "0"}"${append ? ' data-pack-append="1"' : ""} aria-live="polite"${pack ? "" : " hidden"}>${pack ? starterPackPreviewMarkup(pack, { clearLabel, showClear, keepExistingBonus: append }) : ""}</div>
    </div>`;
}

// Den som oppretter familien, blir forelder i den. Barnet blir det første barnet.
export function createFamilyForm() {
  return `
    <form class="stack" data-form="create-family">
      <p class="tiny">Du blir forelder i familien. Legg inn det første barnet nå. Flere barn og foreldre kan du legge til senere.</p>
      <label class="field"><span>Familiens navn</span><input name="familyName" required maxlength="60" autocomplete="off" placeholder="For eksempel Mamma og Per"></label>
      <label class="field"><span>Ditt navn</span><input name="adultName" required maxlength="40" autocomplete="given-name"></label>
      <label class="field"><span>Barnets navn</span><input name="childName" required maxlength="40" autocomplete="off"></label>
      ${starterPackPicker({ prefix: "create", emptyLabel: "Start med tom liste" })}
      <button class="primary" type="submit">Opprett familien</button>
    </form>`;
}

// Den som er med i flere familier, bytter her. Rollen kan være forskjellig i hver familie.
export function familySwitcher(vm) {
  const families = vm.families || [];
  if (vm.mode !== "cloud" || vm.preview || vm.sharedChild || families.length < 2) return "";
  return `
    <form class="card stack" data-form="switch-family">
      <h3>Familier</h3>
      <label class="field"><span>Du er med i ${families.length} familier</span>
        <select name="family">${families.map((family) => `<option value="${e(family.id)}" ${family.id === vm.familyId ? "selected" : ""}>${e(family.name || "Familie uten navn")} · ${family.role === "parent" ? "forelder" : "barn"}</option>`).join("")}</select>
      </label>
      <button class="ghost" type="submit">Bytt familie</button>
    </form>`;
}

// Bli med i en familie til, for eksempel hjemmet til den andre forelderen.
export function joinOtherFamily(vm) {
  if (vm.mode !== "cloud" || vm.preview || vm.sharedChild) return "";
  return `
    <details class="card advanced join">
      <summary>Bli med i en annen familie med kode</summary>
      <p class="tiny">En voksen i den andre familien lager koden under Mer → Familien → Foreldre.</p>
      ${joinCodeForm("Bli med")}
    </details>`;
}

export function sameEmail(a, b) {
  return !!a && !!b && String(a).toLowerCase() === String(b).toLowerCase();
}

// Invitasjonen en forelder sender selv, på SMS, Messenger eller e-post (1.22.0). KryssAv sender ingen
// e-post når en adresse legges inn, så uten dette vet ikke den nye at de er invitert. Teksten sier hvilken
// knapp de skal trykke på forsiden, og hvilken e-post de skal logge inn med.
export function inviteMessage({ familyName, email, role, displayName, url, codeLogin }) {
  const hello = displayName ? `Hei, ${displayName}!` : "Hei!";
  const family = familyName ? `«${familyName}»` : "familien vår";
  const how = role === "child"
    ? `Åpne lenken, trykk «Jeg er barn»${codeLogin ? " og så «Logg inn med e-post»" : ""}`
    : "Åpne lenken, trykk «Jeg er forelder»";
  const as = role === "child" ? "" : " som forelder";
  const text = `${hello} Du er invitert${as} i ${family} i KryssAv, appen vi bruker for oppgaver hjemme og lommepenger. ${how} og logg inn med ${email}. Da får du invitasjonen og trykker «Bli med».`;
  return { title: "Invitasjon til KryssAv", text, url, full: `${text}\n\n${url}` };
}

function inviteFor(vm, email) {
  const person = (vm.state?.allowedEmails || []).find((item) => sameEmail(item.email, email));
  if (!person) return null;
  return inviteMessage({ familyName: vm.state.familyName, email: person.email, role: person.role, displayName: person.displayName, url: vm.appUrl || "", codeLogin: vm.codeLogin });
}

// Vises rett etter «Legg til». På en telefon åpner «Del invitasjonen» delingsmenyen. Uten den kan teksten
// kopieres eller sendes på e-post.
export function inviteBox(vm) {
  if (!vm.invite) return "";
  const person = (vm.state?.allowedEmails || []).find((item) => sameEmail(item.email, vm.invite));
  const message = inviteFor(vm, vm.invite);
  if (!person || !message) return "";
  const mail = `mailto:${encodeURIComponent(person.email)}?subject=${encodeURIComponent(message.title)}&body=${encodeURIComponent(message.full)}`;
  return `
    <div class="invite-share" role="status">
      <p><strong>${e(person.displayName || person.email)}</strong> er invitert${person.role === "child" ? "" : " som forelder"}.</p>
      <p class="tiny">KryssAv sender ingen e-post om det. Send invitasjonen selv, så de vet at de skal logge inn.</p>
      ${vm.canShare ? `<button class="primary" type="button" data-action="share-invite" data-email="${e(person.email)}">Del invitasjonen</button>` : ""}
      <div class="pay-actions">
        <button class="ghost" type="button" data-action="copy-invite" data-email="${e(person.email)}">Kopier teksten</button>
        <a class="ghost" href="${e(mail)}">Send på e-post</a>
      </div>
    </div>`;
}

// Koden forelderen nettopp laget. Den vises bare her og kan ikke hentes igjen.
export function joinCodeBox(vm) {
  const code = vm.joinCode;
  if (!code) return "";
  const how = code.role === "parent"
    ? "Velg «Jeg er forelder» og logg inn med egen konto. Skriv familiekoden under «Bli med i en familie». Er du allerede med i en familie? Velg Mer → Konto og personvern → Bli med i en annen familie med kode."
    : vm.codeLogin
      ? `Åpne KryssAv på telefonen til ${e(code.label)}, trykk «Jeg er barn» og «Jeg har fått en kode», og skriv inn koden.`
      : `${e(code.label)} logger inn med e-post eller Google og skriver inn koden.`;
  // SEC-11: en kode for en voksen gir full tilgang. Den skal ikke vises der et barn kan se den.
  const warn = code.role === "parent"
    ? `<p class="tiny warn">Den som skriver koden, blir forelder. Gi den bare til den voksne, og ikke la et barn se den.</p>`
    : "";
  return `
    <div class="join-code" role="status">
      <p class="tiny">Kode for ${e(code.label)}</p>
      <p class="code-big">${e(code.code)}</p>
      <p class="tiny">Gjelder til kl. ${e(code.until)} og kan brukes én gang. ${how}</p>
      ${warn}
    </div>`;
}

function installGuide(device) {
  if (device === "mac") return `
    <li>Åpne KryssAv i Safari og velg «Fil».</li>
    <li>Velg «Legg til i Dock» hvis du ser valget, og bekreft med «Legg til».</li>`;
  return `
    <li>Åpne KryssAv i Chrome eller Edge. Se etter installasjonsikonet i adressefeltet eller et valg for å installere siden i nettlesermenyen.</li>
    <li>Velg «Installer» og følg veiledningen. Du kan fortsatt bruke KryssAv i nettleseren hvis valget mangler.</li>`;
}

const GUIDE_ICONS = {
  share: '<path d="M5 10H3v11h18V10h-2M12 15V3m-5 5 5-5 5 5"/>',
  menu: '<path d="M12 5h.1M12 12h.1M12 19h.1" stroke-width="4" stroke-linecap="round"/>',
  add: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 12h10M12 7v10"/>',
};

function mobileGuide(device) {
  const ios = device === "ios";
  const steps = ios ? [
    ["Åpne KryssAv i Safari", "Trykk på Del. Du finner også Del under «…».", "share"],
    ["Velg «Legg til på Hjem-skjermen»", "Slå på «Åpne som nettapp» hvis du ser valget.", "add"],
    ["Trykk på «Legg til»", "Åpne KryssAv fra det nye ikonet på hjemskjermen."],
  ] : [
    ["Åpne KryssAv i Chrome", "Trykk på menyen med tre prikker øverst til høyre.", "menu"],
    ["Velg «Legg til på startskjermen»", "Valget kan også hete «Installer og opprett snarvei».", "add"],
    ["Velg «Installer» hvis du får valget", "Bekreft og åpne KryssAv fra det nye ikonet."],
  ];
  return `<button type="button" class="primary guide-open" data-guide aria-haspopup="dialog">Vis hvordan</button>
    <dialog class="install-guide" aria-labelledby="guide-title">
      <h2 id="guide-title">KryssAv på ${ios ? "iPhone eller iPad" : "Android"}</h2>
      <ol>${steps.map(([title, description, icon]) => `<li>
        <div><strong>${title}</strong><p>${description}</p></div>
        ${icon ? svgIcon(GUIDE_ICONS[icon]) : '<img src="./icons/icon-192.png" alt="" width="40" height="40">'}
      </li>`).join("")}</ol>
      <form method="dialog"><button type="submit" class="primary" autofocus>Lukk</button></form>
    </dialog>`;
}

export function installReminder(vm) {
  if (vm.mode !== "cloud" || vm.sharedChild || vm.preview || !mobileInstall(vm.install)) return "";
  return installBlock(vm, false, true);
}

export function installBlock(vm, settings = false, reminder = false) {
  const install = vm.install || {};
  const offer = reminder && !install.remind ? "none" : installOffer(install, settings);
  const slot = `data-install-slot="${settings ? "settings" : reminder ? "reminder" : "start"}"`;
  if (offer === "none") return `<template ${slot}></template>`;
  const device = install.apple ? "ios" : install.device;
  const mobile = device === "ios" || device === "android";
  const title = reminder && vm.role === "child" ? "Vil du ha KryssAv på mobilen?" : mobile ? "Få KryssAv på hjemskjermen" : device === "mac" ? "Legg KryssAv i Dock" : "Få KryssAv på datamaskinen";
  const tip = settings || reminder
    ? "Du må kanskje logge inn på nytt når du åpner appen fra ikonet."
    : "Legg til appen før du logger inn.";
  const status = {
    failed: "Fikk ikke åpnet installasjonen. Prøv med nettlesermenyen.",
    dismissed: "Du avbrøt installasjonen. Du kan prøve igjen senere.",
    accepted: "Du har valgt å installere KryssAv.",
  }[install.outcome];
  const intro = reminder && vm.role === "child"
    ? "Finn oppgavene dine med ett trykk på fuglen."
    : mobile ? "Åpne appen med ett trykk." : "Åpne KryssAv med ett klikk fra et eget ikon.";
  return `<section class="install${settings ? " card" : ""}${mobile ? " install-mobile" : ""}" ${slot}>
      <div class="install-heading">
        <img src="./icons/icon-192.png" alt="" width="44" height="44">
        <h2>${title}</h2>
      </div>
      <p>${intro}</p>
      ${device === "ios" ? `<p class="tiny"><strong>${tip}</strong></p>` : ""}
      ${status ? `<p role="${install.outcome === "failed" ? "alert" : "status"}" tabindex="-1">${e(status)}</p>` : ""}
      ${install.outcome === "accepted" ? "" : `<div class="install-actions">
        ${offer === "prompt"
          ? '<button class="ghost" type="button" data-action="install">Installer KryssAv</button>'
          : mobile ? mobileGuide(device)
          : `<details${install.outcome === "failed" ? " open" : ""}>
              <summary>Vis hvordan</summary>
              <ol>${installGuide(device)}</ol>
            </details>`}
        ${settings ? "" : `<button class="text-btn" type="button" data-action="dismiss-install" aria-label="Ikke nå, skjul i 14 dager">Ikke nå</button>
          ${mobile ? '<button class="text-btn" type="button" data-action="dismiss-install" data-forever="1">Ikke vis igjen</button>' : ""}`}
      </div>`}
    </section>`;
}

export function accountLine(vm) {
  if (vm.mode !== "cloud") return "";
  const role = vm.role === "parent" ? "Forelder" : vm.role === "child" ? e(vm.child?.name || "barn") : "ingen rolle";
  const who = vm.anonymous ? "Innlogget med kode" : `Innlogget som ${e(vm.email || "ukjent e-post")}`;
  return `<p class="account">${who} · ${role}</p>`;
}

// Tallet vises i to grupper på tre, så det er lett å lese opp.
export function pairingDigits(number) {
  const digits = String(number || "").replace(/[^0-9]/g, "");
  return digits.length === 6 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
}

// Telefonen til et barn uten e-post (1.22.0): tallet, spørsmålet om familien stemmer, eller et nytt tall.
function phoneView(vm, bottom) {
  const pairing = vm.codeLogin ? vm.pairing : null;
  const code = childCodeChoice();
  let body;
  if (pairing?.status === "offered") {
    const who = pairing.parentName ? `<strong>${e(pairing.parentName)}</strong> vil koble` : "En voksen vil koble";
    body = `
      <h1 tabindex="-1">Er dette familien din?</h1>
      <p class="pair-question">${who} telefonen til <strong>${e(pairing.familyName || "familien")}</strong> som <strong>${e(pairing.childName || "barnet")}</strong>.</p>
      ${loginNotes(vm)}
      <button class="primary" type="button" data-action="confirm-pairing">Ja, det stemmer</button>
      <button class="ghost" type="button" data-action="decline-pairing">Nei</button>
      <p class="tiny">Kjenner du ikke familien eller navnet, trykk «Nei». Da får du et nytt tall.</p>`;
  } else if (pairing?.status === "waiting") {
    const digits = pairingDigits(pairing.number);
    body = `
      <h1 tabindex="-1">Vis tallet til en voksen</h1>
      <p class="pair-number" aria-label="Tallet er ${e(digits.replace(/ /g, "").split("").join(" "))}">${e(digits)}</p>
      <p>Den voksne skriver tallet inn på sin telefon.</p>
      <p class="tiny">For voksne: åpne Mer → Familien → Barn, velg barnets navn og trykk «Skriv inn tall fra barnets telefon».</p>
      ${loginNotes(vm)}
      <p class="tiny pair-wait">Venter på en voksen …${pairing.until ? ` Tallet gjelder til kl. ${e(pairing.until)}.` : ""}</p>
      <div class="captcha-slot" data-captcha-slot></div>
      <button class="text-btn" type="button" data-action="new-pairing">Nytt tall</button>
      ${code}`;
  } else if (pairing) {
    body = `
      <h1 tabindex="-1">Tallet virker ikke lenger</h1>
      <p>Det har gått ut, eller det er brukt. Få et nytt tall, og vis det til en voksen.</p>
      ${loginNotes(vm)}
      <div class="captcha-slot" data-captcha-slot></div>
      <button class="primary" type="button" data-action="new-pairing">Nytt tall</button>
      ${code}`;
  } else {
    body = `
      <h1 tabindex="-1">Nesten inne</h1>
      <p class="account">Innlogget uten e-post</p>
      ${loginNotes(vm)}
      ${vm.codeLogin ? `
      <p>Få et tall, og vis det til en voksen i familien.</p>
      <button class="primary" type="button" data-action="new-pairing">Vis et tall</button>
      ${code}` : `
      <section class="card stack join">
        <h2>Skriv koden fra en voksen</h2>
        <p class="tiny">En voksen i familien lager koden i KryssAv, under Mer.</p>
        ${joinCodeForm("Bli med")}
      </section>`}`;
  }
  return `
    <main class="login welcome phone">
      ${birdMarkup("base", pairing?.status === "offered" ? "happy" : "calm", true)}
      ${body}
      ${bottom}
    </main>`;
}

// Forelderen har skrevet inn tallet. Nå må noen trykke «Ja» på telefonen til barnet.
export function pairedBox(vm) {
  if (!vm.paired) return "";
  return `
    <div class="invite-share" role="status">
      <p>Nå står familien på telefonen til <strong>${e(vm.paired.childName || "barnet")}</strong>. Trykk «Ja, det stemmer» der.</p>
      <p class="tiny">Når det er gjort, kommer telefonen i listen over.</p>
    </div>`;
}

export function deniedView(vm) {
  const invites = vm.invites || [];
  const deletedOnly = (vm.deletedFamilies || []).length > 0 && !invites.length;
  const bottom = `
      <button class="ghost" data-action="logout" type="button">Logg ut</button>
      <p class="tiny privacy-link"><a href="./personvern.html">Personvern</a> · <a href="mailto:kontakt@kryssav.no?subject=KryssAv">Kontakt oss</a></p>`;
  // En telefon uten e-post. Den viser et tall en voksen skriver inn, eller bruker en kode (1.22.0).
  if (vm.anonymous) return phoneView(vm, bottom);
  const email = vm.email || "";
  // Rollevalget på innloggingen styrer veiledningen. Medlemskapet bestemmes av Supabase.
  const canCreate = vm.openFamilies && email && !vm.childLogin;
  const createOpen = canCreate && !invites.length && !deletedOnly;
  const joinOpen = !canCreate && !invites.length && !deletedOnly;
  return `
    <main class="login welcome">
      ${birdMarkup("base", "calm", true)}
      <h1>${deletedOnly ? "Familien er slettet" : "Velkommen til KryssAv"}</h1>
      <p class="account">Innlogget som ${e(email || "ukjent e-post")}</p>
      ${loginNotes(vm)}
      ${invitesCard(vm)}
      ${deletedFamiliesCard(vm)}
      ${canCreate ? `<details class="card advanced join family-choice" name="family-choice"${createOpen ? " open" : ""}>
        <summary>Opprett en ny familie<span class="summary-sub">Start med deg selv og ett barn</span></summary>
        ${createFamilyForm()}
      </details>` : ""}
      <details class="card advanced join family-choice" name="family-choice"${joinOpen ? " open" : ""}>
        <summary>Bli med i en familie<span class="summary-sub">Jeg har en invitasjon eller familiekode</span></summary>
        <p class="tiny">${vm.childLogin
          ? "Be en forelder invitere deg med e-postadressen over."
          : "Sjekk at du er logget inn med e-postadressen du ble invitert med."}</p>
        <button class="ghost" type="button" data-action="recheck">Se etter invitasjon</button>
        <div class="tiny invite-result" role="status"></div>
        <p class="tiny">Har du fått en familiekode fra en forelder? Skriv den her.</p>
        ${joinCodeForm("Bli med")}
      </details>
      ${!vm.openFamilies && !vm.childLogin ? `<p class="tiny">Det er ikke åpnet for nye familier ennå.</p>` : ""}
      ${bottom}
    </main>`;
}
