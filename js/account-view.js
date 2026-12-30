import { escapeHtml as e, svgIcon, DOCK_ICONS } from "./view-helpers.js";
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

function backButton(step, label = "Tilbake") {
  return `<button class="text-btn login-back" type="button" data-action="login-step" data-step="${step}"><span aria-hidden="true">‹</span> ${label}</button>`;
}

function startStep(vm) {
  const demo = vm.canDemo === false ? "" : `
    <button class="ghost demo-btn" type="button" data-action="try-demo">
      <strong>Prøv uten konto</strong>
      <span>Test som barn og forelder · lagres bare her</span>
    </button>`;
  return `
    <main class="login login-start">
      <section class="landing-hero">
        <div class="hero-main">
          <div class="hero-brand">
            <img class="login-logo" src="./icons/logo-staende.png" alt="KryssAv" width="480" height="410">
            <p class="hero-badge">100 % gratis · Ingen reklame · Ingen sporing</p>
          </div>
          <h1 class="login-lead">Små oppgaver. Stor mestring.</h1>
          <p class="login-description">Familiens oppgaver og lommepenger samlet på ett sted – laget for både ett og to hjem.</p>
          ${loginNotes(vm)}
          <div class="role-choice">
            <button class="role-btn" type="button" data-action="login-step" data-step="adult"><strong>Jeg er forelder</strong><span>Logg inn eller opprett familie</span></button>
            <button class="role-btn" type="button" data-action="login-step" data-step="child"><strong>Jeg er barn</strong><span>Se oppgavene og lommepengene dine</span></button>
          </div>
          ${demo}
        </div>
        ${landingPreview()}
      </section>
      <ul class="landing-pillars" aria-label="Høydepunkter">
        <li><strong>Enkel tilkobling</strong><span>Koble til barnets telefon med en kode – uten e&#8209;post</span></li>
        <li><strong>Ett eller to hjem</strong><span>Egen ukeplan og betalerrotasjon per barn</span></li>
        <li><strong>Ekte motivasjon</strong><span>Sparemål, milepæler og lekne belønninger</span></li>
      </ul>
      ${loginIntro()}
      ${installBlock(vm)}
      <footer class="landing-footer">
        <p class="tiny trust-note">Laget for norske familier · Data lagret i EU · Last ned eller slett alt når du vil</p>
        <p class="tiny privacy-link"><a href="./personvern.html">Personvern</a><span aria-hidden="true">·</span><a href="mailto:kontakt@kryssav.no?subject=KryssAv">Kontakt oss</a></p>
      </footer>
    </main>`;
}

// Eksempelkort som viser appens uttrykk uten å kreve innlogging. Rent dekorativt for skjermlesere.
function landingPreview() {
  return `
    <div class="hero-preview" aria-hidden="true">
      <div class="preview-phone">
        <p class="preview-kicker">Eksempelvisning</p>
        <div class="preview-head">
          <div>
            <p class="preview-hi">Hei, Maja</p>
            <p class="preview-sub">Siste dag fredag · 2 av 3 gjort</p>
          </div>
          ${birdMarkup({ head: "cap", neck: "bandana", tail: "bow" }, "happy", true)}
        </div>
        <div class="preview-meter">
          <div class="preview-meter-top">
            <span>120 av 160 kr</span>
            <span class="pill green">+50 kr bonus</span>
          </div>
          <div class="preview-bar"><span class="preview-bar-fill"></span></div>
        </div>
        <ul class="preview-list">
          <li class="preview-row done">
            <span class="preview-check"></span>
            <span class="preview-icon">🍽️</span>
            <span class="preview-copy"><strong>Ta ut av oppvaskmaskin</strong><span>50 kr · Ferdig</span></span>
          </li>
          <li class="preview-row done">
            <span class="preview-check"></span>
            <span class="preview-icon">🛁</span>
            <span class="preview-copy"><strong>Vask badet</strong><span>70 kr · 3 av 3 punkter</span></span>
          </li>
          <li class="preview-row next">
            <span class="preview-check"></span>
            <span class="preview-icon">👕</span>
            <span class="preview-copy"><strong>Brett klær</strong><span><em class="pill accent">Neste</em> 40 kr</span></span>
          </li>
        </ul>
        <div class="preview-foot">
          <div class="preview-chip">
            <span class="preview-chip-label">Sparemål · Ny sykkel</span>
            <strong>68 % nådd</strong>
          </div>
          <div class="preview-chip">
            <span class="preview-chip-label">Klar til Vipps</span>
            <strong>210 kr</strong>
          </div>
        </div>
      </div>
    </div>`;
}

// Kort om appen for den som lander på forsiden uten å vite hva den er.
function loginIntro() {
  return `
    <section class="about" aria-labelledby="about-title" tabindex="-1">
      <h2 id="about-title" class="about-title">Slik fungerer KryssAv</h2>
      <ul>
        <li>
          <h3>${DOCK_ICONS.oppgaver}Foreldrene fordeler oppgaver</h3>
          <p>Velg hvem som gjør hva, hvor ofte og hva hver oppgave er verdt. Legg også til hverdagsplikter uten lønn.</p>
        </li>
        <li>
          <h3>${DOCK_ICONS.godkjenn}Barna tar ansvar</h3>
          <p>Barna huker av det de har gjort, ser hva de kan tjene og kan foreslå egne ekstraoppgaver.</p>
        </li>
        <li>
          <h3>${DOCK_ICONS.penger}Foreldrene godkjenner og betaler</h3>
          <p>Godkjenn det som er gjort, og se hvem som skal betale hvor mye. Betal med Vipps eller nettbank og marker beløpet som betalt i KryssAv.</p>
        </li>
        <li>
          <h3>${svgIcon('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>')}Barna lærer å spare</h3>
          <p>Barna kan sette egne sparemål, følge uker på rad og låse opp nye antrekk til fuglen sin.</p>
        </li>
        <li>
          <h3>${DOCK_ICONS.oversikt}Tilpasset deres familie</h3>
          <p>Flere barn, flere foreldre, ett eller to hjem. Hvert barn kan ha sin egen ukeplan og feriepause.</p>
        </li>
      </ul>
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
      <button class="primary" type="submit" ${vm.busy ? "disabled" : ""}>${vm.busy ? "Sender …" : "Send innloggingskode"}</button>
    </form>
    <p class="tiny">Vi sender en kode på e-post. Du trenger ikke passord.</p>`;
  const methods = ios || child
    ? `${email}<div class="or"><span>eller</span></div>${google}${ios ? '<p class="tiny google-hint">Google kan åpne Safari. Vil du logge inn her i appen? Bruk e-posten.</p>' : ""}`
    : `${google}<div class="or"><span>eller med e-post</span></div>${email}`;
  return `
    <main class="login login-step">
      ${backButton(child && vm.codeLogin ? "child" : "start")}
      <h1 tabindex="-1">Logg inn som ${child ? "barn" : "forelder"}</h1>
      <p class="account-intro">${child
        ? "Bruk e-postadressen en forelder har invitert deg med. Spør en voksen hvis du er usikker."
        : "Bruk din egen konto. Vi oppretter den første gang du logger inn."}</p>
      ${loginNotes(vm)}
      ${methods}
      ${child ? "" : `<section class="new-here">
        <h2>Har du fått en invitasjon?</h2>
        <p class="tiny">Bruk e-postadressen du ble invitert med, også med Google. Har du en familiekode, skriver du den inn etter innlogging.</p>
      </section>`}
      <p class="tiny privacy-link"><a href="./personvern.html">Personvern</a><span aria-hidden="true">·</span><a href="mailto:kontakt@kryssav.no?subject=KryssAv">Kontakt oss</a></p>
    </main>`;
}

// Teksten på «Send ny kode». Supabase sender ikke en ny kode før det har gått et minutt.
export function resendLabel(wait) {
  return wait > 0 ? `Send ny kode om ${wait} s` : "Send ny kode";
}

function codeStep(vm) {
  const wait = Math.max(0, Math.ceil(vm.resendIn || 0));
  const invalid = vm.error ? ' aria-invalid="true"' : "";
  return `
    <main class="login login-step">
      ${backButton(vm.childLogin ? "child-email" : "adult", "Bruk en annen e-post")}
      <h1 tabindex="-1">Sjekk e-posten</h1>
      <p>Vi har sendt en kode til <strong>${e(vm.pendingEmail)}</strong>.</p>
      ${loginNotes(vm)}
      <form class="stack login-verify" data-form="verify-code" novalidate>
        <label class="field code-field"><span>Innloggingskoden fra e-posten</span><input id="login-code" aria-describedby="login-code-hint login-code-error"${invalid} name="token" required inputmode="numeric" autocomplete="one-time-code" spellcheck="false"></label>
        <p id="login-code-hint" class="tiny">Skriv inn 6–8 sifre fra e-posten.</p>
        <span id="login-code-error" class="note" role="alert" hidden></span>
        <div class="captcha-slot" data-captcha-slot></div>
        <button class="primary" type="submit" ${vm.busy ? "disabled" : ""}>${vm.busy ? "Logger inn …" : "Logg inn"}</button>
      </form>
      <button class="text-btn resend" type="button" data-action="resend-code" ${wait ? "disabled" : ""}>${resendLabel(wait)}</button>
      <p class="tiny">Ser du ingen e-post, se i søppelposten. Den kan bruke noen minutter.</p>
    </main>`;
}

function childStep(vm) {
  if (!vm.codeLogin) return accountStep(vm, true);
  return `
    <main class="login login-step login-child">
      ${backButton("start")}
      ${birdMarkup("base", "happy", true)}
      <h1 tabindex="-1">Logg inn som barn</h1>
      ${loginNotes(vm)}
      <section class="new-here">
        <h2>Koble til sammen med en forelder</h2>
        <p class="tiny">Vis et tall som forelderen skriver inn på sin telefon. Du trenger ikke e-post.</p>
        <div class="captcha-slot" data-captcha-slot></div>
        <button class="primary" type="button" data-action="start-pairing"${vm.busy ? " disabled" : ""}>${vm.busy ? "Henter tall …" : "Vis et tall"}</button>
      </section>
      ${childCodeChoice()}
      <button class="ghost child-email" type="button" data-action="login-step" data-step="child-email">Logg inn med e-post</button>
    </main>`;
}

function childCodeChoice() {
  return `<details class="advanced">
    <summary>Jeg har fått en kode</summary>
    ${joinCodeForm("Bli med", "Koden fra en forelder")}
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
  if (device === "ios") return `
    <li>Åpne KryssAv i Safari. Trykk på ${svgIcon('<path d="M5 10H3v11h18V10h-2M12 15V3m-5 5 5-5 5 5"/>')} <strong>Del</strong>. Du finner den også under «…».</li>
    <li>Velg «Legg til på Hjem-skjermen». Slå på «Åpne som nettapp» hvis du ser valget.</li>
    <li>Trykk «Legg til» og åpne KryssAv fra det nye ikonet.</li>`;
  if (device === "android") return `
    <li>Åpne KryssAv i Chrome og trykk på menyen ⋮.</li>
    <li>Velg «Installer og opprett snarvei» eller «Legg til på startskjermen».</li>
    <li>Velg «Installer» hvis du får valget, og følg veiledningen.</li>`;
  if (device === "mac") return `
    <li>Åpne KryssAv i Safari og velg «Fil».</li>
    <li>Velg «Legg til i Dock» hvis du ser valget, og bekreft med «Legg til».</li>`;
  return `
    <li>Åpne KryssAv i Chrome eller Edge. Se etter installasjonsikonet i adressefeltet eller et valg for å installere siden i nettlesermenyen.</li>
    <li>Velg «Installer» og følg veiledningen. Du kan fortsatt bruke KryssAv i nettleseren hvis valget mangler.</li>`;
}

export function installBlock(vm, settings = false) {
  const install = vm.install || {};
  const offer = installOffer(install, settings);
  const slot = `data-install-slot="${settings ? "settings" : "start"}"`;
  if (offer === "none") return `<template ${slot}></template>`;
  const device = install.apple ? "ios" : install.device;
  const mobile = device === "ios" || device === "android";
  const title = mobile ? "Få KryssAv på hjemskjermen" : device === "mac" ? "Legg KryssAv i Dock" : "Få KryssAv på datamaskinen";
  const tip = settings
    ? "Du må kanskje logge inn på nytt når du åpner appen fra ikonet."
    : "Legg til KryssAv før du logger inn. Da slipper du å logge inn to ganger.";
  const status = {
    failed: "Fikk ikke åpnet installasjonen. Prøv med nettlesermenyen.",
    dismissed: "Du avbrøt installasjonen. Du kan prøve igjen senere.",
    accepted: "Du har valgt å installere KryssAv.",
  }[install.outcome];
  return `<section class="${settings ? "card install" : "install"}" ${slot}>
      <div class="install-heading">
        <img src="./icons/icon-192.png" alt="" width="44" height="44">
        <h2>${title}</h2>
      </div>
      <p>${mobile ? "Åpne KryssAv med ett trykk, som andre apper." : "Åpne KryssAv med ett klikk fra et eget ikon."}</p>
      ${device === "ios" ? `<p class="tiny">${tip}</p>` : ""}
      ${status ? `<p role="${install.outcome === "failed" ? "alert" : "status"}" tabindex="-1">${e(status)}</p>` : ""}
      ${install.outcome === "accepted" ? "" : `<div class="install-actions">
        ${offer === "prompt"
          ? '<button class="ghost" type="button" data-action="install">Installer KryssAv</button>'
          : `<details${install.outcome === "failed" ? " open" : ""}>
              <summary>Vis hvordan</summary>
              <ol>${installGuide(device)}</ol>
            </details>`}
        ${settings ? "" : '<button class="text-btn" type="button" data-action="dismiss-install">Ikke nå</button>'}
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
