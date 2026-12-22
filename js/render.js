import { birdMarkup, birdTricks, flameMarkup } from "./bird.js";
import {
  addDays,
  wardrobeProgress, validWardrobe, isFavorite,
  hasGarment,
  BIRD_GOALS, birdGoal, BIRD_PERSONALITIES, personalityId,
  birdClothes,
  GARMENTS,
  SLOTS,
  taskProgress,
  bonusProgress,
  CHORE_ICONS,
  childName,
  choreIcon,
  choresFor,
  diffDays,
  dutiesFor,
  dutyDone,
  effectiveReminder,
  formatDate,
  formatShortDate,
  pauseOf,
  pauseWeeks,
  pausedOn,
  formatKr,
  formatMoment,
  formatRange,
  groupsOf,
  choiceCandidates,
  guessIcon,
  installOffer,
  instanceIcon,
  occurrenceLabel,
  occurrenceOf,
  copyRows,
  catalogRows,
  choreCopies,
  weekPotential,
  MAX_TIMES,
  instructionImageOf,
  PAY_LATE_DAYS,
  unpaidDays,
  unpaidLabel,
  WEEKS_SHOWN,
  achievementHistory, indexInstances,
  goalProgress,
  GOAL_TITLE_MAX,
  LIMITS,
  adultsOf,
  approvalPreview,
  homeName,
  instanceSort,
  isHere,
  MAX_OPEN_MISSIONS,
  missionStage,
  missionsFor,
  nextPeriodStart,
  openMissions,
  payerFor,
  selectedPayers,
  MAX_ADULTS,
  payerName,
  periodForDate,
  planFor,
  periodSummaries,
  safeImage,
  streakInfo,
  THANKS_MAX,
  walletFor,
  weekdayName,
  weekdayOf,
} from "./logic.js";

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

const e = escapeHtml;
const STATUS = {
  pagar: "Pågår",
  kommer: "Kommer",
  fullfort: "Hel uke",
  venter: "Til godkjenning",
  delvis: "Delvis",
  "ikke-fullfort": "Ikke fullført",
  tom: "Ingen oppgaver",
  pause: "Pause",
};

// Om uken er på pause (F-01). En uke som pågår, følger pausen på barnet. En stengt uke viser det som ble lagret.
function weekPaused(state, child, meta) {
  if (!child || !meta) return false;
  const period = state?.periods?.[meta.id];
  return period?.closed ? Boolean(period.paused) : pausedOn(child, meta.start);
}

// «Pause til 3. januar» når uken i dag er på pause, ellers «Pause fra 21. desember til 3. januar». Tom uten pause.
function pauseLine(child, today) {
  const pause = pauseOf(child, today);
  if (!pause) return "";
  return pause.now
    ? `Pause til ${formatShortDate(pause.until)}`
    : `Pause fra ${formatShortDate(pause.from)} til ${formatShortDate(pause.until)}`;
}

// En «?» ved en overskrift. app.js viser og skjuler forklaringen uten å tegne siden på nytt,
// så det som er skrevet i et skjema, blir stående. ui.helpOpen husker hvilke som er åpne.
function helpTitle(title, id, vm) {
  const open = vm.helpOpen?.has(id);
  return `<div class="help-head"><h3>${e(title)}</h3><button class="help-btn" type="button" data-action="help" data-id="${e(id)}" aria-expanded="${open ? "true" : "false"}" aria-controls="help-${e(id)}" aria-label="Forklaring: ${e(title)}">?</button></div>`;
}

function helpBox(id, vm, lines) {
  return `<div class="help-box" id="help-${e(id)}" ${vm.helpOpen?.has(id) ? "" : "hidden"}>${lines.filter(Boolean).map((line) => `<p>${e(line)}</p>`).join("")}</div>`;
}

function dayLabel(iso) {
  return `${weekdayName(weekdayOf(iso))} ${formatDate(iso)}`;
}

// Siste dag for å sende inn er periodens siste dag. Dagen etter stenges uken av seg selv.
export function deadlineText(today, end) {
  const days = diffDays(today, end);
  if (days <= 0) return "Siste dag i dag";
  if (days === 1) return "Siste dag i morgen";
  return `Siste dag ${weekdayName(weekdayOf(end))}, om ${days} dager`;
}

// Vises i stedet for appen når siden er lagt inn i en annen side, for eksempel i en usynlig ramme som
// skal lure en forelder til å trykke «Godkjenn» (clickjacking, SEC-14). GitHub Pages kan ikke sende
// svarhodet som forbyr innramming, og frame-ancestors virker ikke i en meta-CSP. Lenken åpner appen i
// en egen fane. href er adressen uten ?-delen, så en innloggingskode i adressen ikke følger med.
export function renderFramed(href) {
  return `<section class="card">
    <h1>Åpne KryssAv i et eget vindu</h1>
    <p>Av sikkerhetshensyn vises ikke KryssAv inne i en annen side.</p>
    <p><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">Åpne KryssAv</a></p>
  </section>`;
}

// På Oppgaver består begge kolonnene av selvstendige kort. Behold like kort
// i dokumentet også når en rad flyttes til eller fra Ferdig.
function updateCards(column, fresh) {
  let current = column.firstElementChild;
  for (const card of [...fresh.children]) {
    if (current?.nextElementSibling?.isEqualNode(card) && !current.isEqualNode(card)) {
      const removed = current;
      current = current.nextElementSibling;
      removed.remove();
    }
    if (current?.isEqualNode(card)) {
      current = current.nextElementSibling;
    } else if (current && !card.nextElementSibling?.isEqualNode(current)) {
      const old = current;
      current = current.nextElementSibling;
      old.replaceWith(card);
    } else {
      column.insertBefore(card, current);
    }
  }
  while (current) {
    const old = current;
    current = current.nextElementSibling;
    old.remove();
  }
}

function updateTaskPage(root, html) {
  const selector = "main > .split.two:only-child";
  const split = root.firstElementChild?.querySelector(selector);
  if (!split || root.childElementCount !== 2 || !root.lastElementChild.matches("nav.dock")) return false;
  const template = root.ownerDocument.createElement("template");
  template.innerHTML = html;
  const next = template.content;
  const fresh = next.firstElementChild?.querySelector(selector);
  if (!fresh || next.childElementCount !== 2 || !root.lastElementChild.isEqualNode(next.lastElementChild)) return false;
  const done = fresh.querySelector(".finished-tasks");
  if (done && split.querySelector(".finished-tasks[open]")) done.open = true;
  updateCards(split.querySelector(".split-side"), fresh.querySelector(".split-side"));
  updateCards(split.querySelector(".split-main"), fresh.querySelector(".split-main"));
  return true;
}

// Sammenlign det appen ville ha vist, ikke nettleserens HTML. Nettleseren
// endrer blant annet åpne detaljer og felt mens brukeren er på siden.
export function createAppView(root) {
  let previous = null;
  let taskOwner = null;
  let offer = null;
  let install;
  return {
    show(vm, background = false) {
      const html = renderApp(vm);
      offer = vm.push?.offer;
      install = vm.install;
      if (background && previous === html) return false;
      const owner = vm.role === "child" && vm.tab === "oppgaver" && vm.authView === "app" && vm.child
        ? JSON.stringify([vm.state.familyId, vm.child.id, vm.today]) : null;
      if (!owner || owner !== taskOwner || !updateTaskPage(root, html)) root.innerHTML = html;
      taskOwner = owner;
      previous = html;
      return true;
    },
    // Ikke lukk veiledningen om KryssAv eller tøm barnets åpne skjema når nettleseren gir et tilbud.
    updateInstall(vm) {
      const slot = root.querySelector("[data-install-slot]");
      if (!slot) return;
      const settings = slot.dataset.installSlot === "settings";
      const before = installBlock({ install }, settings);
      const after = installBlock(vm, settings);
      if (before !== after) {
        slot.outerHTML = after;
        previous = previous?.replace(before, () => after) ?? null;
      }
      install = vm.install;
    },
    updatePush(vm) {
      const card = root.querySelector("[data-push-card]");
      const line = root.querySelector('.more-menu [data-page="varsler"] .row-sub');
      if (!card && !line) return;
      if (card) card.outerHTML = pushSection(vm).trim();
      if (line) line.textContent = pushStatusLine(vm.push.offer);
      // Ikke marker andre endringer som vist hvis en synkronisering pågår.
      const before = renderApp({ ...vm, push: { offer } });
      previous = before === previous ? renderApp(vm) : null;
      offer = vm.push.offer;
    },
  };
}

export function renderApp(vm) {
  if (vm.authView === "loading") return `<main class="login"><p>Laster…</p></main>`;
  if (vm.authView === "login") return loginView(vm);
  if (vm.authView === "denied") return deniedView(vm);
  const role = vm.preview ? "child" : vm.role;
  // Kun dette kallet deler beregningene. Neste tegning får alltid ferske data.
  const index = vm.state ? indexInstances(vm.state) : null;
  if ((role === "child" && vm.child) || (vm.celebrate && !vm.celebrate.outfit)) {
    const streak = streakInfo(vm.state, vm.today, vm.child?.id, null, index);
    const bird = wardrobeProgress(vm.state, vm.child?.id, streak.completedWeeks, streak.pendingWeeks);
    vm = { ...vm, index, streak, bird };
  } else if (index) {
    vm = { ...vm, index };
  }
  const body = role === "parent" ? parentView(vm) : childView(vm);
  return `${notice(vm)}${invitesCard(vm)}${deletedFamiliesCard(vm)}${body}${celebrateOverlay(vm)}`;
}

function celebrateOverlay(vm) {
  if (!vm.celebrate) return "";
  return `
    <dialog class="celebrate" aria-labelledby="celebrate-title">
      <canvas id="confetti" aria-hidden="true"></canvas>
      ${birdMarkup(vm.celebrate.outfit || birdClothes(vm.child, vm.bird), "happy")}
      <h2 id="celebrate-title">${e(vm.celebrate.title)}</h2>
      <p>${e(vm.celebrate.text)}</p>
      ${vm.celebrate.quote ? `<blockquote class="thanks"><p>«${e(vm.celebrate.quote)}»</p><footer>Hilsen fra en forelder</footer></blockquote>` : ""}
      <button class="primary" type="button" data-action="close-celebrate" autofocus>Hurra</button>
    </dialog>`;
}

// Googles «G» slik Google selv tegner den på innloggingsknapper. Fargene skal ikke endres.
const GOOGLE_G = `<svg class="google-g" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
</svg>`;

// Forelder og barn bruker samme innlogging. Valget styrer tekst og navigasjon, aldri tilgang.
function loginView(vm) {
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
  return `
    <main class="login login-start">
      <img class="login-logo" src="./icons/logo-staende.png" alt="" width="480" height="410">
      <h1 class="sr">KryssAv</h1>
      <p class="login-lead">Små oppgaver. Stor mestring.</p>
      <p class="login-description">Familiens oppgaver og lommepenger samlet på ett sted.</p>
      ${loginNotes(vm)}
      <div class="role-choice">
        <button class="role-btn" type="button" data-action="login-step" data-step="adult"><strong>Jeg er forelder</strong><span>Logg inn, opprett en familie eller bli med</span></button>
        <button class="role-btn" type="button" data-action="login-step" data-step="child"><strong>Jeg er barn</strong><span>Se oppgavene og lommepengene dine</span></button>
      </div>
      ${loginIntro()}
      ${installBlock(vm)}
      <p class="tiny pilot-note">KryssAv er i pilotfasen og fungerer stabilt i daglig bruk. Vi tar vare på opplysningene dine mens vi videreutvikler appen.</p>
      <p class="tiny privacy-link"><a href="./personvern.html">Personvern</a> · <a href="mailto:hei@kryssav.no?subject=KryssAv">Kontakt oss</a></p>
    </main>`;
}

// Kort om appen for den som lander på innloggingen uten å vite hva den er.
function loginIntro() {
  return `
    <details class="advanced about">
      <summary>Slik fungerer KryssAv</summary>
      <ul>
        <li>
          <h2>${DOCK_ICONS.oppgaver}Foreldrene fordeler oppgaver</h2>
          <p>Velg hvem som gjør hva, hvor ofte og hva hver oppgave er verdt. Legg også til hverdagsplikter uten lønn.</p>
        </li>
        <li>
          <h2>${DOCK_ICONS.godkjenn}Barna tar ansvar</h2>
          <p>Barna huker av det de har gjort, ser hva de kan tjene og kan foreslå egne ekstraoppgaver.</p>
        </li>
        <li>
          <h2>${DOCK_ICONS.penger}Foreldrene godkjenner og betaler</h2>
          <p>Godkjenn det som er gjort, og se hvem som skal betale hvor mye. Betal med Vipps eller nettbank og marker beløpet som betalt i KryssAv.</p>
        </li>
        <li>
          <h2>${svgIcon('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>')}Barna lærer å spare</h2>
          <p>Barna kan sette egne sparemål og se hvor mye de har igjen til målet.</p>
        </li>
        <li>
          <h2>${DOCK_ICONS.oversikt}Tilpasset deres familie</h2>
          <p>Flere barn, flere foreldre, ett eller to hjem. Hvert barn kan ha sin egen ukeplan.</p>
        </li>
      </ul>
      <p class="tiny">Ingen reklame. Ingen sporing.</p>
    </details>`;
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
      <p class="tiny privacy-link"><a href="./personvern.html">Personvern</a> · <a href="mailto:hei@kryssav.no?subject=KryssAv">Kontakt oss</a></p>
    </main>`;
}

// Teksten på «Send ny kode». Supabase sender ikke en ny kode før det har gått et minutt.
export function resendLabel(wait) {
  return wait > 0 ? `Send ny kode om ${wait} s` : "Send ny kode";
}

function codeStep(vm) {
  const wait = Math.max(0, Math.ceil(vm.resendIn || 0));
  return `
    <main class="login login-step">
      ${backButton(vm.childLogin ? "child-email" : "adult", "Bruk en annen e-post")}
      <h1 tabindex="-1">Sjekk e-posten</h1>
      <p>Vi har sendt en kode til <strong>${e(vm.pendingEmail)}</strong>.</p>
      ${loginNotes(vm)}
      <form class="stack" data-form="verify-code">
        <label class="field code-field"><span>Innloggingskoden fra e-posten</span><input id="login-code" name="token" required inputmode="numeric" autocomplete="one-time-code" spellcheck="false"></label>
        <button class="primary" type="submit">Logg inn</button>
      </form>
      <button class="text-btn resend" type="button" data-action="resend-code" ${wait ? "disabled" : ""}>${resendLabel(wait)}</button>
      <p class="tiny">Ser du ingen e-post, se i søppelposten. Den kan bruke noen minutter.</p>
      <p class="tiny">Lenken i e-posten virker også, men bare i nettleseren på telefonen der du åpner den. Bruker du appen fra hjemskjermen, skriv koden her.</p>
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
function invitesCard(vm) {
  const invites = vm.invites || [];
  if (vm.mode !== "cloud" || vm.preview || !invites.length) return "";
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
function deletedFamiliesCard(vm) {
  const list = vm.deletedFamilies || [];
  if (vm.mode !== "cloud" || vm.preview || !list.length) return "";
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
    <form class="stack" data-form="join-code">
      <label class="field"><span>${e(label)}</span><input name="code" required maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE-12345"></label>
      <button class="primary" type="submit">${e(button)}</button>
    </form>`;
}

// Den som oppretter familien, blir forelder i den. Barnet blir det første barnet.
function createFamilyForm() {
  return `
    <form class="stack" data-form="create-family">
      <p class="tiny">Du blir forelder i familien. Legg inn det første barnet nå. Flere barn og foreldre kan du legge til senere.</p>
      <label class="field"><span>Familiens navn</span><input name="familyName" required maxlength="60" autocomplete="off" placeholder="For eksempel Mamma og Per"></label>
      <label class="field"><span>Ditt navn</span><input name="adultName" required maxlength="40" autocomplete="given-name"></label>
      <label class="field"><span>Barnets navn</span><input name="childName" required maxlength="40" autocomplete="off"></label>
      <button class="primary" type="submit">Opprett familien</button>
    </form>`;
}

// Den som er med i flere familier, bytter her. Rollen kan være forskjellig i hver familie.
function familySwitcher(vm) {
  const families = vm.families || [];
  if (vm.mode !== "cloud" || vm.preview || families.length < 2) return "";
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
function joinOtherFamily(vm) {
  if (vm.mode !== "cloud" || vm.preview) return "";
  return `
    <details class="card advanced join">
      <summary>Bli med i en annen familie med kode</summary>
      <p class="tiny">En voksen i den andre familien lager koden under Mer → Familien → Foreldre.</p>
      ${joinCodeForm("Bli med")}
    </details>`;
}

function sameEmail(a, b) {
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
function inviteBox(vm) {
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
function joinCodeBox(vm) {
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

function installBlock(vm, settings = false) {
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

function accountLine(vm) {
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
      <p>Be en forelder åpne Mer → Familien → Barn, velge navnet ditt og trykke «Skriv inn tall fra barnets telefon».</p>
      ${loginNotes(vm)}
      <p class="tiny pair-wait">Venter på en voksen …${pairing.until ? ` Tallet gjelder til kl. ${e(pairing.until)}.` : ""}</p>
      <button class="text-btn" type="button" data-action="new-pairing">Nytt tall</button>
      ${code}`;
  } else if (pairing) {
    body = `
      <h1 tabindex="-1">Tallet virker ikke lenger</h1>
      <p>Det har gått ut, eller det er brukt. Få et nytt tall, og vis det til en voksen.</p>
      ${loginNotes(vm)}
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
function pairedBox(vm) {
  if (!vm.paired) return "";
  return `
    <div class="invite-share" role="status">
      <p>Nå står familien på telefonen til <strong>${e(vm.paired.childName || "barnet")}</strong>. Trykk «Ja, det stemmer» der.</p>
      <p class="tiny">Når det er gjort, kommer telefonen i listen over.</p>
    </div>`;
}

function deniedView(vm) {
  const invites = vm.invites || [];
  const deletedOnly = (vm.deletedFamilies || []).length > 0 && !invites.length;
  const bottom = `
      <button class="ghost" data-action="logout" type="button">Logg ut</button>
      <p class="tiny privacy-link"><a href="./personvern.html">Personvern</a> · <a href="mailto:hei@kryssav.no?subject=KryssAv">Kontakt oss</a></p>`;
  // En telefon uten e-post. Den viser et tall en voksen skriver inn, eller bruker en kode (1.22.0).
  if (vm.anonymous) return phoneView(vm, bottom);
  const email = vm.email || "";
  // Rollevalget på innloggingen styrer veiledningen. Medlemskapet bestemmes av Supabase.
  const canCreate = vm.openFamilies && email && !vm.childLogin;
  const joinOpen = !canCreate && !invites.length && !deletedOnly;
  return `
    <main class="login welcome">
      ${birdMarkup("base", "calm", true)}
      <h1>${deletedOnly ? "Familien er slettet" : "Velkommen til KryssAv"}</h1>
      <p class="account">Innlogget som ${e(email || "ukjent e-post")}</p>
      ${loginNotes(vm)}
      ${invitesCard(vm)}
      ${deletedFamiliesCard(vm)}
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
      ${canCreate ? `<details class="card advanced join family-choice" name="family-choice">
        <summary>Opprett en ny familie<span class="summary-sub">Start med deg selv og ett barn</span></summary>
        ${createFamilyForm()}
      </details>` : ""}
      ${!vm.openFamilies && !vm.childLogin ? `<p class="tiny">Det er ikke åpnet for nye familier ennå.</p>` : ""}
      ${bottom}
    </main>`;
}

function notice(vm) {
  const local = vm.mode === "local"
    ? `<div class="local-banner"><span><strong>Prøvemodus</strong> · lagres bare her</span>
        <div class="roles" aria-label="Bytt rolle">
          ${(vm.children || []).map((child) => `<button type="button" data-action="role" data-role="child" data-child="${e(child.id)}" class="${vm.role === "child" && !vm.preview && vm.child?.id === child.id ? "on" : ""}">${e(child.name)}</button>`).join("")}
          <button type="button" data-action="role" data-role="parent" class="${vm.role === "parent" && !vm.preview ? "on" : ""}">Forelder</button>
        </div>
      </div>`
    : "";
  const database = vm.dbWarning ? `<div class="local-banner" role="status"><span>${e(vm.dbWarning)}</span></div>` : "";
  const offline = vm.offline
    ? `<div class="local-banner offline-banner" role="status"><span>Ingen nettforbindelse. Endringer lagres i skyen når du er på nett igjen.</span></div>`
    : "";
  // Hører beskjeden til et sted lenger ned (vm.notePlace), står den der, ved knappen som ble trykket (1.23.1).
  return local + offline + database + (vm.notePlace ? "" : notes(vm));
}

function notes(vm, extra = "") {
  const error = vm.error && vm.authView !== "denied" ? `<div class="note${extra}" role="alert">${e(vm.error)}</div>` : "";
  const ok = vm.notice ? `<div class="note ok${extra}" role="status">${e(vm.notice)}</div>` : "";
  return error + ok;
}

// Feil og beskjeder for et sted lenger ned på siden, så de synes uten å bla opp.
function placedNotes(vm, place) {
  return vm.notePlace === place ? notes(vm, " placed") : "";
}

// En lukket uke kan fortsatt vente på en forelder, være godkjent eller mangle oppgaver.
function closedWeekLabel(items, period) {
  const own = items.filter(item => item.status !== "taken");
  if (own.some(item => item.status === "pending")) return "Til godkjenning";
  const { done, total } = taskProgress(own, period);
  if (total && done === total && own.every(item => item.status === "approved")) return "Uken er godkjent";
  return "Uken er avsluttet";
}

function weekBanner(child, today, role, home, state = null) {
  if (!child) return "";
  const here = isHere(today, child);
  const current = periodForDate(today, child);
  const next = nextPeriodStart(today, child);
  const who = role === "parent" ? `${child.name} er` : "Du er";
  if (here && current) {
    const closed = state?.periods?.[current.id]?.closed;
    const when = closed ? closedWeekLabel(state.instances.filter(i => i.periodId === current.id), state.periods[current.id]) : deadlineText(today, current.end);
    return `<section class="banner"><strong>${e(who)} hos ${e(home)} denne uken</strong><p>${e(formatRange(current.start, current.end))} · ${e(when)}</p></section>`;
  }
  if (today < child.anchorDate) {
    return `<section class="banner away"><strong>Første uke har ikke startet</strong><p>Den starter ${e(dayLabel(child.anchorDate))}.</p></section>`;
  }
  return `<section class="banner away"><strong>${e(who)} ikke hos ${e(home)} denne uken</strong><p>Neste uke starter ${e(dayLabel(next))}.</p></section>`;
}

// Barnets uke på én linje (fra 1.23.2): bare siste dag for å sende inn, så listen kommer høyt opp.
// Barnet ser listen bare når det er hos hjemmet, så hjemmet står bare med når barnet er med i flere
// familier. Ikke hos hjemmet, eller før første uke: det vanlige banneret.
function childWeekLine(vm) {
  const { child, today, state } = vm;
  const current = periodForDate(today, child);
  if (!current || !isHere(today, child)) {
    return weekBanner(child, today, "child", homeName(state), state).replace('class="banner', 'class="banner compact');
  }
  const items = periodItems(vm, current.id);
  const when = weekPaused(state, child, current) ? pauseLine(child, today) || "Pause denne uken"
    : state.periods?.[current.id]?.closed ? closedWeekLabel(items, state.periods[current.id])
    : items.some(i => i.status === "open" && i.reviewNote) ? `Må gjøres på nytt · ${deadlineText(today, current.end)}`
    : deadlineText(today, current.end);
  const many = (vm.families || []).length > 1;
  return `<p class="week-line">${e(many ? `Hos ${homeName(state)} · ${when.charAt(0).toLowerCase()}${when.slice(1)}` : when)}</p>`;
}

// Ikonene i menyene: barnets fra 1.23.0, de voksnes fra 1.23.5. Ikon over ordet, så fanene skilles
// uten å lese. Tegnet med currentColor, så de følger fargen på fanen. Fanen «oppdrag» heter Ekstra for barnet.
const svgIcon = (paths) => `<svg class="dock-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const DOCK_ICONS = {
  oversikt: svgIcon(`<path d="M3 10 12 3l9 7v10H15v-7H9v7H3z"/>`),
  oppgaver: svgIcon(`<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 10l2.5 2.5L16 7"/><path d="M8 17h8"/>`),
  ekstra: svgIcon(`<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>`),
  meg: svgIcon(`<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>`),
  godkjenn: svgIcon(`<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>`),
  penger: svgIcon(`<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>`),
  uker: svgIcon(`<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>`),
  mer: svgIcon(`<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>`),
};

function childView(vm) {
  if (!vm.child) {
    return `<main class="login">${birdMarkup("base", "calm")}<h1>Ingen barn ennå</h1><p>En forelder må legge til et barn under Mer → Familien → Barn.</p></main>`;
  }
  const tab = vm.tab === "meg" || vm.tab === "oppdrag" ? vm.tab : "oppgaver";
  if (vm.dressing && tab === "meg" && !vm.preview) return dressingRoom(vm);
  const page = tab === "meg" ? childMine(vm) : tab === "oppdrag" ? childMissions(vm) : childTasks(vm);
  const offers = missionsFor(vm.state, vm.child.id).filter((mission) => mission.status === "countered").length;
  return `
    <main>${page}</main>
    <nav class="dock two three icons" aria-label="Sider">
      ${dockButton("oppgaver", `${DOCK_ICONS.oppgaver}<span>Oppgaver</span>`, tab, true)}
      ${dockButton("oppdrag", `${DOCK_ICONS.ekstra}<span>Ekstra${offers ? ` <span class="dot">${offers}</span>` : ""}</span>`, tab, true)}
      ${dockButton("meg", `${DOCK_ICONS.meg}<span>Meg</span>`, tab, true)}
    </nav>
  `;
}

// Felles oppgaver som et søsken har tatt, vises ikke for barnet. Én jobb, ett barn.
function childTasks(vm) {
  const { state, today, child } = vm;
  const current = periodForDate(today, child);
  const week = current ? vm.index.byPeriod.get(current.id) || [] : [];
  const open = week.filter((item) => item.status === "open").sort(instanceSort);
  const pending = week.filter((item) => item.status === "pending");
  const missed = week.filter((item) => item.status === "missed");
  const approved = week.filter((item) => item.status === "approved");
  const period = current ? state.periods[current.id] || current : null;
  const here = current && isHere(today, child);
  const lists = here && period ? childLists(vm, period, open, pending, missed, approved) : null;
  return `
    <div class="split${lists ? " two" : ""}">
      <div class="split-side">
        ${childHeader(vm)}
        ${vm.preview ? `<button class="text-btn" type="button" data-action="preview">Tilbake til forelder</button>` : ""}
        ${childWeekLine(vm)}
        ${period?.feedback ? `<div class="note"><strong>Fra en forelder</strong><p>${e(period.feedback)}</p></div>` : ""}
        ${lists ? lists.side : ""}
      </div>
      ${lists ? `<div class="split-main">${lists.main}</div>` : ""}
    </div>
  `;
}

const MISSION_PILL = {
  proposed: `<span class="pill wait">Venter på svar</span>`,
  countered: `<span class="pill">Ny pris</span>`,
  rejected: `<span class="pill grey">Ikke godkjent</span>`,
  withdrawn: `<span class="pill grey">Trukket</span>`,
  waiting: `<span class="pill green">Avtalt</span>`,
  open: `<span class="pill green">Klar til å gjøres</span>`,
  pending: `<span class="pill wait">Til godkjenning</span>`,
  paid: `<span class="pill green">Betalt</span>`,
  approved: `<span class="pill green">Godkjent</span>`,
  missed: `<span class="pill grey">Ikke gjort</span>`,
};

const MISSION_LINE = {
  proposed: "En voksen ser på forslaget ditt.",
  waiting: "Den kommer i listen din når neste uke hos {home} starter.",
  open: "Den ligger i listen din under Oppgaver. Huk den av og send den inn med uken.",
  pending: "Venter på en voksen.",
  missed: "Du fikk ingen penger for denne. Du beholder ukene på rad.",
  withdrawn: "Du trakk tilbake forslaget.",
};

// Barnets egne oppdrag: foreslå et oppdrag, svar på en ny pris, se hva som har skjedd.
// Fra 1.23.0 heter fanen Ekstra for barnet. Inne i fanen ser barnet ordene «ekstra oppgave», «forslag» og
// «ny pris». Foreldrene bruker også «forslag» og «ny pris».
function childMissions(vm) {
  const { state, child } = vm;
  const missions = missionsFor(state, child.id);
  const offers = missions.filter((mission) => mission.status === "countered");
  const rest = missions.filter((mission) => mission.status !== "countered").slice(0, 12);
  const full = openMissions(state, child.id).length >= MAX_OPEN_MISSIONS;
  const draft = vm.missionDraft || {};
  const locked = vm.preview ? "disabled" : "";
  // Fra 1.23.3: svarene og forslagene står først. Skjemaet er lukket bak «Foreslå noe nytt», unntatt før
  // det første forslaget, når det er noe skrevet som ikke kom frem (missionDraft), og når barnet har åpnet det.
  const first = !missions.length;
  const showForm = first || vm.missionFormOpen || !!vm.missionDraft;
  return `
    ${childHeader(vm)}
    ${vm.preview ? `<button class="text-btn" type="button" data-action="preview">Tilbake til forelder</button>` : ""}
    ${offers.map((mission) => `
      <article class="card stack mission">
        <div class="row"><h3>${e(mission.title)}</h3>${MISSION_PILL.countered}</div>
        <p>Du ba om ${e(formatKr(mission.priceKr))}. Vil du gjøre det for <strong>${e(formatKr(mission.offerKr))}</strong> i stedet?</p>
        ${mission.parentNote ? `<p class="tiny">«${e(mission.parentNote)}»</p>` : ""}
        <button class="primary" type="button" data-action="answer-offer" data-accept="1" data-id="${e(mission.id)}" ${locked}>Ja, ${e(formatKr(mission.offerKr))}</button>
        <button class="ghost" type="button" data-action="answer-offer" data-accept="0" data-id="${e(mission.id)}" ${locked}>Nei takk</button>
      </article>`).join("")}
    ${full
      ? `<section class="card">${helpTitle("Foreslå en ekstra oppgave", "oppdrag", vm)}${missionHelp(vm)}<p>Du har ${MAX_OPEN_MISSIONS} forslag som venter på svar. Vent til en voksen har svart før du sender flere.</p></section>`
      : showForm ? `<form class="card stack" data-form="propose-mission">
      ${helpTitle("Foreslå en ekstra oppgave", "oppdrag", vm)}
      ${first ? `<details class="mission-examples">
        <summary>Vis eksempler</summary>
        <ul class="examples">
          <li>Vask sykkelen med såpe og vann.</li>
          <li>Sorter spillene i hylla.</li>
          <li>Rydd i boden og sett ting på plass.</li>
        </ul>
      </details>` : ""}
      ${missionHelp(vm)}
      <label class="field"><span>Hva vil du gjøre?</span><input name="title" maxlength="80" value="${e(draft.title || "")}" placeholder="Vaske sykkelen" ${locked}></label>
      <label class="field"><span>Hvordan vil du gjøre det?</span><textarea name="solution" rows="2" maxlength="500" placeholder="Jeg bruker såpe og vann." ${locked}>${e(draft.solution || "")}</textarea></label>
      <label class="field"><span>Hvor mange kroner vil du ha?</span><input name="price" inputmode="numeric" value="${e(draft.priceKr || "")}" placeholder="30" ${locked}></label>
      <button class="primary" type="submit" ${locked}>Send forslaget</button>
      ${first ? "" : `<button class="text-btn" type="button" data-action="close-mission-form">Avbryt</button>`}
    </form>`
      : `<button class="primary new-mission" type="button" data-action="open-mission-form">Foreslå noe nytt</button>`}
    ${rest.length ? `<h2 class="section-title">Dine ekstra oppgaver</h2>${rest.map((mission) => {
      let stage = missionStage(state, mission);
      // Én uke kan ha flere utbetalinger. Vis bare Betalt når hele beløpet for uken er betalt.
      if (stage === "approved") {
        const item = state.instances.find(i => i.id === mission.instanceId);
        const payouts = state.payouts.filter(p => p.childId === child.id && p.periodId === item?.periodId);
        if (payouts.length && payouts.every(p => p.paid)) stage = "paid";
      }
      const price = mission.status === "accepted" ? mission.amountKr : mission.priceKr;
      const line = mission.status === "rejected" ? (mission.parentNote || "") : (MISSION_LINE[stage] || "").replace("{home}", homeName(state));
      return `
      <article class="card mission">
        <div class="row"><h3>${e(mission.title)}</h3>${MISSION_PILL[stage] || ""}</div>
        <p class="tiny">${e(formatKr(price))}${mission.status === "rejected" ? " · Svar fra en voksen:" : ""}</p>
        ${line ? `<p class="tiny">${e(line)}</p>` : ""}
        ${stage === "approved" || stage === "paid" ? '<button class="text-btn" type="button" data-action="tab" data-tab="meg" data-to="mine-penger">Se pengene mine ›</button>' : ""}
        ${mission.status === "proposed" ? `<button class="text-btn" type="button" data-action="withdraw-mission" data-id="${e(mission.id)}" ${locked}>Trekk tilbake</button>` : ""}
      </article>`;
    }).join("")}` : ""}
  `;
}

function missionHelp(vm) {
  return helpBox("oppdrag", vm, [
    "Vent på svar før du starter. En voksen kan si ja, foreslå en ny pris eller si nei.",
    `Sier en voksen ja, kommer den ekstra oppgaven i listen din, denne uken eller neste gang du er hos ${homeName(vm.state)}. Du sender den inn sammen med uken, og den teller mot bonusen.`,
    "Ekstra oppgaver er frivillige. Du kan få en hel uke uten å gjøre dem.",
  ]);
}

function garmentGoal(g, progress, short = false) {
  if (g.metric === "missions") return short ? "Eget forslag" : "Foreslå en ekstraoppgave selv, gjør den og få den godkjent.";
  if (g.metric === "tasks") return short ? `${g.at} oppgaver` : `${progress.tasks} av ${g.at} godkjente oppgaver`;
  return short ? `${g.at} ${g.at === 1 ? "uke" : "uker"}` : `${progress.done} av ${g.at} ${g.at === 1 ? "hel uke" : "hele uker"}`;
}

function dressingRoom(vm) {
  const { child, today, dressing } = vm;
  const { slot, auto } = dressing;
  const progress = vm.bird;
  if (dressing.settings) return birdCloset(child, vm);
  const clothes = auto ? birdClothes(null, progress) : dressing.clothes;
  const trial = GARMENTS.find(g => g.id === dressing.trying && g.slot === slot && !hasGarment(g, progress));
  const shown = trial ? { ...clothes, [slot]: trial.id } : clothes;
  const saved = !auto && isFavorite(child, clothes);
  const starred = dressing.favoriteChange ?? saved;
  const recall = !saved && validWardrobe(child.favorite, progress);
  const christmas = today.slice(5, 7) === "12";
  const wearing = GARMENTS.filter(g => clothes[g.slot] === g.id);
  const locked = wearing.filter(g => !hasGarment(g, progress));
  const options = [{ id: "", name: "Ingen", at: 0 },
    ...GARMENTS.filter(g => g.slot === slot && (g.id !== "royal" || hasGarment(g, progress)))
      .sort((a, b) => Number(hasGarment(b, progress)) - Number(hasGarment(a, progress)))];
  const description = wearing.map(g => g.name).join(", ") || "Uten pynt";
  const goal = BIRD_GOALS.find(g => g.id === child.birdGoal);
  const saveLabel = vm.error ? "Prøv igjen" : dressing.favoriteChange === true ? "Bruk og lagre favoritt" :
    dressing.favoriteChange === false ? "Bruk og fjern favoritt" : "Bruk antrekket";
  return `<main class="dressing" data-notes="wardrobe">
    <div class="dress-header">
      <div class="dress-title">
        <h1 id="dress-title" tabindex="-1">Garderoben</h1>
        <button type="button" class="text-btn" data-action="dress-cancel">Avbryt</button>
      </div>
      <div class="dress-stage">
        ${birdMarkup(shown, "calm", true)}
        <div role="status">
          <strong>${trial ? `Prøver ${trial.name.toLowerCase()}` : e(child.birdName || "Fuglen min")}</strong>
          <span>${trial ? garmentGoal(trial, progress) : e(description)}</span>
        </div>
      </div>
      ${trial ? `<div class="trial-actions">
        <button type="button" class="text-btn" data-action="dress-back">Tilbake til antrekket</button>
        <button type="button" class="ghost" data-action="bird-goal" data-id="${goal === trial ? "" : trial.id}"
          aria-pressed="${goal === trial}">${goal === trial ? "Fjern plaggmål" : "Velg som plaggmål"}</button>
      </div>` : ""}
      ${placedNotes(vm, "wardrobe")}
    </div>
    <div class="dress-slots" role="group" aria-label="Velg kategori">
      ${Object.entries(SLOTS).map(([id, label]) => `<button type="button" data-action="dress-slot" data-id="${id}" aria-pressed="${id === slot}">
        <span aria-hidden="true">${({ head:"🧢", neck:"🧣", tail:"🎀", effect:"✨" })[id]}</span>${label}</button>`).join("")}
    </div>
    ${!trial && clothes[slot] ? `<p class="tiny dress-replace">Velger du et nytt plagg her, erstatter det «${GARMENTS.find(g => g.id === clothes[slot]).name}».</p>` : ""}
    <div class="garments count-${options.length}" role="group" aria-label="${SLOTS[slot]}">
      ${options.map(g => {
        const chosen = (trial ? trial.id : clothes[slot]) === g.id;
        const unavailable = !hasGarment(g, progress);
        return `<button type="button" data-action="dress-item" data-id="${g.id}" aria-pressed="${chosen}">
          ${birdMarkup({ [slot]: g.id }, "calm", true)}
          <strong>${g.name}</strong>
          <span>${unavailable ? chosen ? "Prøver" : `Låst · ${garmentGoal(g, progress, true)}` : chosen ? "✓ Valgt" : "Velg"}</span>
        </button>`;
      }).join("")}
    </div>
    ${locked.length ? `<div class="dress-locks" id="dress-locks">
      <p>Et plagg er ikke lenger tilgjengelig. Ta det av for å lagre.</p>
      ${locked.map(g => `<div><span>${g.name} · ${garmentGoal(g, progress)}</span>
        <button type="button" class="text-btn" data-action="dress-remove" data-id="${g.slot}" aria-label="Ta av ${g.name}">Ta av</button></div>`).join("")}
    </div>` : ""}
    <details class="dress-more"${dressing.more ? " open" : ""}>
      <summary>Flere valg</summary>
      <div class="stack">
        <button type="button" class="dress-auto" data-action="dress-auto" role="switch" aria-checked="${auto}">Bruk ukeantrekk automatisk</button>
        ${christmas ? '<button class="ghost" type="button" data-action="dress-christmas">Prøv juleantrekk</button>' : ""}
        ${recall ? '<button class="ghost" type="button" data-action="dress-recall">Prøv favoritten</button>' : ""}
        ${!auto && !locked.length && !trial ? `<button type="button" class="dress-star" data-action="dress-star" aria-pressed="${starred}">
          ${starred ? "★" : "☆"} ${saved ? "Favoritten min" : child.favorite ? "Bytt favoritt" : "Husk som favoritt"}
        </button>` : ""}
        <button class="ghost" type="button" data-action="dress-settings">Navn og personlighet</button>
      </div>
    </details>
    <div class="dress-goal">
      ${trial ? "" : goal ? `<strong>Plaggmål · ${goal.name}</strong>
        <button class="text-btn" type="button" data-action="bird-goal" data-id="">Velg automatisk</button>`
        : BIRD_GOALS.some(g => !hasGarment(g, progress)) ? '<p class="tiny">Prøv et låst plagg for å velge det som mål.</p>' : ""}
    </div>
    <div class="dress-footer">
      ${trial ? `<p class="tiny">Du lagrer antrekket uten ${trial.name.toLowerCase()}.</p>` : ""}
      <button class="primary" type="button" data-action="dress-save" ${locked.length ? 'disabled aria-describedby="dress-locks"' : ""}>${saveLabel}</button>
    </div>
  </main>`;
}

function birdCloset(child, vm) {
  const current = personalityId(child.birdPersonality);
  return `<main class="dressing bird-closet" data-notes="wardrobe">
    <div class="dress-title">
      <h1 id="dress-title" tabindex="-1">Navn og personlighet</h1>
      <button type="button" class="text-btn" data-action="dress-return">Tilbake</button>
    </div>
    ${placedNotes(vm, "wardrobe")}
    <form class="stack" data-form="set-bird">
      <fieldset class="stack" aria-label="Fuglen min">
        <label class="field"><span>Hva heter fuglen?</span>
          <input name="birdName" maxlength="24" autocomplete="off" placeholder="Velg et navn" value="${e(child.birdName || "")}">
        </label>
        <fieldset class="personalities">
          <legend>Hvordan skal fuglen heie?</legend>
          ${Object.entries(BIRD_PERSONALITIES).map(([id, style]) => `
            <label class="personality">
              <input type="radio" name="personality" value="${id}" ${current === id ? "checked" : ""}>
              <span><strong>${style.label}</strong><small>${style.first ? `«${style.first[0]}»` : "Bare bevegelse, uten snakkebobler"}</small></span>
              ${birdMarkup("base", "calm", true)}
            </label>`).join("")}
        </fieldset>
        <label class="checkline"><input type="checkbox" name="quiet" ${child.birdQuiet ? "checked" : ""}>Slå av både bevegelse og heiarop på Oppgaver</label>
        <button type="submit" class="primary">Lagre fuglen</button>
      </fieldset>
    </form>
  </main>`;
}

function birdGoalCard(child, progress) {
  const target = birdGoal(progress, child.birdGoal);
  if (!target) return '<p class="bird-target">Du har fått alle plaggene!</p>';
  const { garment: g, remaining, waiting } = target;
  const label = !remaining ? "Du fikk plagget!" : child.birdGoal === g.id ? "Mitt plaggmål" : "Neste plagg";
  const status = waiting ? "Venter på godkjenning" : !remaining ? "Klart til bruk" :
    g.metric === "missions" ? garmentGoal(g, progress) : g.metric === "tasks" ?
      `${remaining} ${remaining === 1 ? "godkjenning" : "godkjenninger"} igjen` :
      `${remaining} ${remaining === 1 ? "hel uke" : "hele uker"} igjen`;
  return `<p class="bird-target">${label} · <strong>${g.name}</strong><br>${status}</p>`;
}

function childMine(vm) {
  const { state, today, child } = vm;
  const meta = periodForDate(today, child);
  const current = meta ? state.periods[meta.id] || null : null;
  const wallet = walletFor(state, child.id, today);
  const { streak, bird } = vm;
  const week = current ? vm.index.byPeriod.get(current.id) || [] : [];
  const missed = week.filter(item => item.status === "missed");
  const failed = current?.closed && missed.some(item => !item.missionId) && !current.paused;
  const paused = meta ? weekPaused(state, child, meta) : false;
  const outfit = birdClothes(child, bird);
  const tricks = birdTricks(outfit);
  const hint = tricks.length ? "Vis triks" : "Si hei";
  const progress = current && !paused && isHere(today, child)
    ? taskProgress(week.filter(i => i.status !== "taken"), current) : null;
  const thanks = state.payouts.filter(p => p.childId === child.id && p.thanks)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0]?.thanks;
  const record = streak.best ? `<span class="tiny">Personlig rekord · <strong>${streak.best} ${streak.best === 1 ? "uke" : "uker"}</strong></span>` : "";
  const run = streak.streak ? `${streak.streak} ${streak.streak === 1 ? "uke" : "uker"} på rad`
    : streak.completedWeeks ? "Neste hele uke starter en ny rekke" : "Din første hele uke starter rekken";
  const streakNotes = [
    paused ? "Pause denne uken. Du beholder ukene på rad." : "",
    streak.pendingWouldQualify ? "Du har gjort din del. Uken teller når en forelder har godkjent den." : "",
    failed ? "Ny sjanse neste uke!" : "",
  ].filter(Boolean).map((line) => `<p class="tiny">${e(line)}</p>`).join("");
  return `
    ${childHeader(vm, false)}
    ${vm.preview ? `<button class="text-btn" type="button" data-action="preview">Tilbake til forelder</button>` : ""}
    ${childWalletCard(wallet, vm, paused || !current ? "" : weekBonus(vm, current))}
    ${goalCard(vm)}
    <section class="card bird-card">
      <h2>Fuglen min</h2>
      <div class="mascot">
        <button type="button" class="bird-tap" data-action="greet-bird" aria-label="${hint} · ${e(child.birdName || "Fuglen min")}">
          ${birdMarkup(outfit, "calm", true, true)}
          <span>${hint}</span>
        </button>
        <div>
          ${child.birdName ? `<h3>${e(child.birdName)}</h3>` : ""}
          ${progress?.total ? `<p><strong>${progress.done} av ${progress.total}</strong> ${progress.total === 1 ? "oppgave" : "oppgaver"} gjort denne uken</p>
          <progress max="${progress.total}" value="${progress.done}" aria-label="Oppgaver denne uken"></progress>`
            : `<p class="tiny">${paused ? "Pause denne uken" : "Ingen oppgaver nå"}</p>`}
        </div>
      </div>
      <details class="bird-rules">
        <summary>${streak.streak ? flameMarkup() : ""}<strong>${run}</strong>${record}</summary>
        ${streak.completedWeeks ? `<p class="tiny">${streak.completedWeeks} ${streak.completedWeeks === 1 ? "hel uke" : "hele uker"} totalt.</p>` : ""}
        <p class="tiny">Send inn alle vanlige oppgaver i tide og få dem godkjent for å få en hel uke. Ekstraoppgaver er frivillige. Du beholder plaggene dine selv om rekken brytes.</p>
      </details>
      ${streakNotes}
      ${birdGoalCard(child, bird)}
      ${vm.preview ? "" : '<button class="ghost dress-open" type="button" data-action="dress-open">Kle på fuglen</button>'}
    </section>
    ${thanks ? `<blockquote class="card thanks"><p>«${e(thanks)}»</p><footer>Siste takk fra en forelder</footer></blockquote>` : ""}
    ${achievedList(vm.state, child.id, vm.index)}
    ${feedbackCard(vm)}
    ${childSettings(vm)}
  `;
}

// Meg er fuglen, pengene og sparemålet. Det barnet sjelden trenger, ligger samlet bak én lukket
// «Innstillinger» nederst (fra 1.23.0). ui.settingsOpen husker om den er åpen, så den ikke lukkes når
// siden tegnes på nytt, for eksempel etter «Lagre påminnelse».
function childSettings(vm) {
  const inner = [
    vm.role === "parent" ? "" : pushSection(vm),
    vm.role === "parent" ? "" : reminderCard(vm.state, vm.child, placedNotes(vm, "reminder")),
    familySwitcher(vm),
    joinOtherFamily(vm),
    installBlock(vm, true),
    aboutMe(vm),
    accountLine(vm),
    vm.mode === "cloud" && !vm.preview ? `<button class="text-btn" type="button" data-action="logout">Logg ut</button>` : "",
  ].join("");
  return `
    <details class="card settings"${vm.settingsOpen ? " open" : ""}>
      <summary data-action="settings">Innstillinger</summary>
      <div class="settings-body">${inner}</div>
    </details>`;
}

function moneyRows(rows) {
  return `<dl class="money-rows">${rows.map(([label, amount]) => `<div><dt>${e(label)}</dt><dd>${e(formatKr(amount))}</dd></div>`).join("")}</dl>`;
}

function walletCard(wallet, vm) {
  const current = periodForDate(vm.today, vm.child);
  const week = current ? vm.state.instances.filter((item) => item.periodId === current.id) : [];
  const amounts = weekAmounts(week);
  const payouts = current ? wallet.payouts.filter((payout) => payout.periodId === current.id) : [];
  const approved = payouts.reduce((sum, payout) => sum + payout.amountKr, 0);
  const bonus = payouts.reduce((sum, payout) => sum + (payout.bonusKr || 0), 0);
  const title = vm.children.length > 1 ? `Til utbetaling for ${vm.child.name}` : "Til utbetaling";
  return `
    <section class="card wallet">
      <h3>${e(title)}</h3>
      <p class="wallet-num">${e(formatKr(wallet.owed))}</p>
      <p class="tiny">Alle godkjente beløp som fortsatt skal betales.</p>
      ${current ? `<p class="wallet-label">Denne uken</p>
        ${moneyRows([["Huket av", amounts.checked.total], ["Til godkjenning", amounts.pending.total], ["Godkjent denne uken", approved]])}
        ${amounts.checked.count ? `<p class="tiny">Huket av viser oppgaver som fortsatt må sendes inn.</p>` : ""}
        ${bonus ? `<p class="tiny">Godkjent: ${e(formatKr(approved - bonus))} for oppgaver + ${e(formatKr(bonus))} i bonus.</p>` : ""}`
        : `<p class="tiny">Ingen pågående uke.</p>`}
      ${wallet.pendingKr > amounts.pending.total ? `<p class="tiny">Til godkjenning fra andre uker: ${e(formatKr(wallet.pendingKr - amounts.pending.total))}.</p>` : ""}
      <p class="wallet-label">Historikk</p>
      ${moneyRows([...earnedBoxes(wallet).filter(([label]) => !current || label !== wallet.weekLabel)
        .map(([label, amount]) => [`Godkjent ${label}`, amount]), ["Betalt hittil", wallet.paid]])}
    </section>`;
}

// Historikken viser godkjent beløp for uken, måneden og totalt. Et tall som er det samme som totalt, sier ikke noe nytt og
// står ikke (fra 1.28.0). Er alt tjent denne uken, står bare «totalt».
export function earnedBoxes(wallet) {
  return [
    [wallet.weekLabel, wallet.weekKr],
    [wallet.monthLabel, wallet.monthKr],
    ["totalt", wallet.earned],
  ].filter(([label, kr]) => label === "totalt" || kr !== wallet.earned);
}

function walletEarned(wallet) {
  return `
      <p class="tiny">${wallet.paid ? `Betalt hittil ${e(formatKr(wallet.paid))}.` : "Ingenting er utbetalt ennå."}</p>
      <p class="wallet-label">Godkjent</p>
      <dl class="wallet-grid">
        ${earnedBoxes(wallet).map(([label, kr]) => `<div><dt>${e(label)}</dt><dd>${e(formatKr(kr))}</dd></div>`).join("")}
      </dl>`;
}

// Ventende arbeid skal ikke se ut som null kroner opptjent eller en del av forrige utbetaling.
function childWalletCard(wallet, vm, bonus) {
  const open = vm.helpOpen?.has("lommebok");
  const waiting = wallet.pendingKr > 0 && !wallet.owed;
  const ids = new Set(wallet.payouts.filter(p => !p.paid).map(p => p.periodId));
  const [first] = ids;
  const period = ids.size === 1 ? vm.state.periods[first] : null;
  const range = period ? formatRange(period.start, period.end) : ids.size > 1 ? `${ids.size} uker` : "";
  return `
    <section class="card wallet child-wallet" id="mine-penger" tabindex="-1">
      <h3>${waiting ? "Til godkjenning" : "Til utbetaling"}</h3>
      <p class="wallet-num">${e(formatKr(waiting ? wallet.pendingKr : wallet.owed))}</p>
      ${wallet.owed && range ? `<p class="tiny">${e(range)}</p>` : ""}
      ${waiting ? '<p class="tiny">Venter på en voksen.</p>' : wallet.pendingKr ? `<p>Til godkjenning · <strong>${e(formatKr(wallet.pendingKr))}</strong></p>` : ""}
      ${bonus ? `<div class="wallet-week"><strong>Denne uken</strong>${bonus}</div>` : ""}
      <button class="text-btn wallet-more" type="button" data-action="help" data-id="lommebok" data-open-label="Se mindre" data-closed-label="Se mer" aria-expanded="${open ? "true" : "false"}" aria-controls="help-lommebok">${open ? "Se mindre" : "Se mer"}</button>
      <div class="wallet-detail" id="help-lommebok" ${open ? "" : "hidden"}>
        ${walletEarned(wallet)}
      </div>
    </section>`;
}

// På Meg åpner barnet skjemaet ved behov, også første gang.
function goalForm(vm, goal, label) {
  const locked = vm.preview ? "disabled" : "";
  return `
    <form class="stack" data-form="set-goal">
      <label class="field"><span>Hva sparer du til?</span><input name="title" maxlength="${GOAL_TITLE_MAX}" value="${e(goal?.title || "")}" placeholder="En ny sykkel" ${locked}></label>
      <label class="field"><span>Hva koster det i kroner?</span><input name="target" inputmode="numeric" value="${e(goal?.targetKr || "")}" placeholder="500" ${locked}></label>
      <button class="primary" type="submit" ${locked}>${e(label)}</button>
    </form>`;
}

function goalCard(vm) {
  const child = vm.child;
  if (!child) return "";
  const progress = goalProgress(vm.state, child.id);
  const locked = vm.preview ? "disabled" : "";
  if (!progress) {
    return `
    <details class="card goal goal-new">
      <summary>Lag sparemål</summary>
      <p class="tiny">Det du tjener etter at du har laget målet, teller med.</p>
      ${goalForm(vm, null, "Lagre målet")}
    </details>`;
  }
  const { goal, earnedKr, leftKr, reached } = progress;
  return `
    <section class="card goal">
      <p class="tiny">Sparemålet mitt</p>
      <div class="row"><h3>${e(goal.title)}</h3>${reached ? `<span class="pill green">Nådd!</span>` : ""}</div>
      ${goalBar(progress)}
      <p class="tiny">${reached
        ? `Du har tjent ${e(formatKr(earnedKr))} siden du satte målet. Det holder til ${e(goal.title)}.`
        : `${e(formatKr(leftKr))} igjen. Vi teller det du har tjent siden du laget målet.`}</p>
      ${reached ? `<button class="primary" type="button" data-action="end-goal" data-reached="1" ${locked}>Lag et nytt mål</button>` : ""}
      <details class="goal-edit">
        <summary>Endre målet</summary>
        ${goalForm(vm, goal, "Lagre")}
        ${reached ? "" : `<button class="text-btn" type="button" data-action="end-goal" ${locked}>Avslutt målet</button>`}
      </details>
    </section>`;
}

function goalBar({ goal, earnedKr }) {
  const shown = Math.min(earnedKr, goal.targetKr);
  return `
    <div class="progress">
      <div class="progress-top"><strong>${e(formatKr(shown).replace(" kr", ""))} av ${e(formatKr(goal.targetKr))}</strong></div>
      <progress max="${e(goal.targetKr)}" value="${e(shown)}" aria-label="${e(formatKr(earnedKr))} av ${e(formatKr(goal.targetKr))} til ${e(goal.title)}"></progress>
    </div>`;
}

// Foreldrene ser barnets sparemål under Penger, men endrer det ikke. Målet er barnets.
function goalSummary(state, child) {
  const progress = goalProgress(state, child.id);
  if (!progress) return "";
  return `
    <section class="card goal">
      <div class="row"><h3>Sparemål: ${e(progress.goal.title)}</h3>${progress.reached ? `<span class="pill green">Nådd</span>` : ""}</div>
      ${goalBar(progress)}
      <p class="tiny">Teller det ${e(child.name)} har tjent siden målet ble satt. Bare ${e(child.name)} kan endre det.</p>
    </section>`;
}

// «Det jeg har fått til»: én linje per uke der noe er godkjent, med oppgavene, beløpet og takken.
function achievedList(state, childId, index) {
  const { weeks, total } = achievementHistory(state, childId, WEEKS_SHOWN, index);
  if (!weeks.length) return "";
  return `
    <details class="card child-history">
      <summary>Tidligere uker og betalinger</summary>
      <ul class="pay-list done-list">
        ${weeks.map((week) => `
          <li>
            <span>
              <strong>${week.period ? e(formatRange(week.period.start, week.period.end)) : "Uke"}</strong>
              <span class="tiny">${week.count === 1 ? "1 oppgave" : `${e(week.count)} oppgaver`} · ${e(formatKr(week.amountKr))}${week.bonusKr ? `, med bonus ${e(formatKr(week.bonusKr))}` : ""}</span>
              ${week.titles.length ? `<span class="tiny">${e(week.titles.join(", "))}</span>` : ""}
              ${week.thanks.map((text) => `<span class="tiny thanks-line">«${e(text)}»</span>`).join("")}
            </span>
            <span class="pills">
              ${week.whole ? `<span class="pill green">Hel uke</span>` : ""}
              ${!week.paid && week.paidKr > 0 ? `<span class="pill green">Betalt ${e(formatKr(week.paidKr))}</span><span class="pill wait">Til utbetaling ${e(formatKr(week.amountKr - week.paidKr))}</span>`
                : `<span class="pill ${week.paid ? "green" : "wait"}">${week.paid ? "Betalt" : "Til utbetaling"}</span>`}
            </span>
          </li>`).join("")}
      </ul>
      ${total > WEEKS_SHOWN ? `<p class="tiny">Viser de ${WEEKS_SHOWN} siste ukene.</p>` : ""}
    </details>`;
}

// Én fugl i toppen. På Meg står den store fuglen lenger ned, så der vises bare hilsenen.
function childHeader(vm, mascot = true) {
  return `
    <header class="top compact">
      <div><h1>Hei, ${e(vm.child?.name || "du")}</h1></div>
      ${mascot ? birdMarkup(birdClothes(vm.child, vm.bird), vm.celebrate ? "happy" : "calm", true) : ""}
    </header>
  `;
}

// Avkrysninger gir fremdrift. Først når en voksen godkjenner arbeidet, får barnet bonusen.
function weekBonus(vm, period, progress = taskProgress(
  vm.state.instances.filter(i => i.periodId === period.id && i.status !== "taken"), period,
)) {
  const possible = period.closed ? progress.done : progress.total - progress.missed;
  const { need, amount, awarded } = bonusProgress(vm.state, period, vm.child);
  const earned = vm.state.payouts.find(p => p.periodId === period.id && p.bonusKr > 0);
  if (earned) return `<p class="tiny task-bonus">Bonus godkjent · ${e(formatKr(earned.bonusKr))}</p>`;
  if (awarded || !need || !amount || need > possible) return "";
  const left = need - progress.done;
  const message = left > 0
    ? `Gjør ${left} ${left === 1 ? "oppgave" : "oppgaver"} til og få ${left === 1 ? "den" : "dem"} godkjent.`
    : period.closed ? "Venter på godkjenning."
    : progress.done < progress.total ? "Nok huket av. Bonus krever godkjenning." : "Send inn for å få bonusen godkjent.";
  return `<p class="tiny task-bonus"><strong>${e(formatKr(amount))} i bonus</strong> · ${message}</p>`;
}

function childLists(vm, current, open, pending, missed, approved) {
  const closed = current.closed;
  const checked = open.filter((item) => item.checked);
  const sum = checked.reduce((total, item) => total + item.amountKr, 0);
  const remaining = open.filter(item => !item.checked);
  // «Neste» er den første oppgaven i listen som ikke er huket av.
  const rows = copyRows(open, vm.state);
  const todo = [];
  const done = [];
  for (const row of rows) {
    if (!vm.reorder && row.every(copy => copy.checked)) done.push(row);
    else todo.push(row);
  }
  const rowHtml = (row, index) => choreRow(row, vm, !vm.preview, !closed && !vm.reorder && index === 0);
  const editingDone = done.some(row => row.some(copy => copy.id === vm.expandedId));
  // En uke på pause har ingen valg og ingen nye oppgaver (F-01). Det barnet alt har huket av, kan sendes inn.
  const paused = weekPaused(vm.state, vm.child, current);
  const choices = !closed && !paused ? choiceSection(vm.state, current) : "";
  const items = [...open, ...pending, ...missed, ...approved];
  const progress = taskProgress(items, current);
  const missing = choices ? progress.missing : 0;
  const empty = !open.length && !pending.length && !missed.length && !approved.length && !choices;
  const pauseCard = paused ? `<section class="card empty-card pause-card"><p><strong>Pause denne uken</strong></p><p class="tiny">${
    open.some((item) => item.checked) ? "Det du har huket av, kan du fortsatt sende inn. " : ""
  }Du beholder ukene på rad.</p></section>` : "";
  return {
    side: weekProgress(items, progress, missing) +
      (paused ? "" : weekBonus(vm, current, progress)),
    main: `
    ${pauseCard}
    ${empty && !paused ? `<section class="card empty-card"><p><strong>Ingen oppgaver denne uken</strong></p><p class="tiny">Spør en voksen hvis du savner noe.</p></section>` : ""}
    ${todo.map(rowHtml).join("")}
    ${choices}
    ${done.length ? `<details class="finished-tasks"${editingDone ? " open" : ""}>
      <summary id="finished-summary">Vis ferdige oppgaver</summary>
      ${done.map(row => choreRow(row, vm, !vm.preview)).join("")}
    </details>` : ""}
    ${todo.length || vm.reorder ? reorderButton(vm, open, closed) : ""}
    ${pending.length ? `<h2 class="section-title">Til godkjenning</h2>${copyRows(pending, vm.state).map((row) => choreRow(row, vm, false)).join("")}` : ""}
    ${approved.length ? `<h2 class="section-title">Godkjent</h2>${copyRows(approved, vm.state).map((row) => choreRow(row, vm, false)).join("")}` : ""}
    ${missed.length ? `<h2 class="section-title">Ikke gjort</h2>${copyRows(missed, vm.state).map((row) => choreRow(row, vm, false)).join("")}` : ""}
    ${dutiesBlock(vm)}
    ${closed || vm.preview || !open.length ? "" : submitButton(current, checked, remaining, missing, sum, vm.today, vm.state)}
    ${weekHelp(vm)}
  `,
  };
}

// «Endre rekkefølge» brukes sjelden, så den står under oppgavene, ikke ved fremdriften (fra 1.23.2).
function reorderButton(vm, open, closed) {
  if (closed || vm.preview || open.length < 2) return "";
  return `<div class="list-tools"><button class="text-btn" type="button" data-action="reorder" aria-pressed="${vm.reorder ? "true" : "false"}">${vm.reorder ? "Ferdig" : "Endre rekkefølge"}</button></div>`;
}

// Barnet kan fortsatt sende inn en del av uken, men ser først hva som blir stengt.
function submitButton(current, checked, remaining, missing, sum, today, state) {
  if (!checked.length) return "";
  const left = remaining.length + missing;
  const label = left
    ? `Send inn ${checked.length} av ${checked.length + left} · ${formatKr(sum)}`
    : `Send til en voksen · ${formatKr(sum)}`;
  const note = left ? `<span class="btn-note">${left} ${left === 1 ? "oppgave" : "oppgaver"} blir stengt og gir 0 kr</span>` : "";
  const style = !left || (!missing && today >= current.end) ? "primary sticky above-dock" : "ghost submit-early";
  const button = `<button class="${style}" type="button" data-action="submit-week" data-period="${e(current.id)}"${left ? ' aria-haspopup="dialog"' : ""}>${e(label)}${note}</button>`;
  if (!left) return button;
  const incomplete = !current.paused && (missing > 0 || remaining.some(item => !item.missionId));
  const rows = copyRows([...checked, ...remaining], state);
  const list = rows.map(row => {
    const count = row.filter(i => !i.checked).length;
    if (!count) return "";
    const times = count > 1 ? ` × ${count}` : row.length > 1 ? " · 1 gang igjen" : "";
    return `<li>${e(row[0].title)}${times}</li>`;
  }).join("");
  return `${button}
    <dialog class="week-confirm" aria-labelledby="submit-title">
      <h2 id="submit-title">${left === 1 ? "Du har 1 oppgave igjen" : `Du har ${left} oppgaver igjen`}</h2>
      <p>${left === 1 ? "Sender du inn nå, blir denne oppgaven stengt. Du får 0 kr for den." : "Sender du inn nå, blir disse oppgavene stengt. Du får 0 kr for dem."}</p>
      <ul>
        ${list}
        ${missing ? `<li>Du må fortsatt velge ${missing === 1 ? "1 oppgave" : `${missing} oppgaver`}.</li>` : ""}
      </ul>
      ${incomplete ? "<p>Uken teller da ikke som en hel uke. Du beholder plaggene dine.</p>" : ""}
      <div class="stack">
        <button type="button" class="primary" data-action="continue-week" autofocus>Fortsett med oppgavene</button>
        <button type="button" class="ghost" data-action="confirm-week" data-period="${e(current.id)}">Send inn likevel · ${e(formatKr(sum))}</button>
      </div>
    </dialog>`;
}

// Reglene for uken står nederst i oppgavelisten, bak «?» (fra 1.23.0 her og ikke på Meg). De forklarer
// hva som skjer når barnet sender inn, og det gjør barnet her.
function weekHelp(vm) {
  return `<section class="card week-help">${helpTitle("Slik virker uken", "uke", vm)}
    ${helpBox("uke", vm, [
      "En hel uke teller når alle vanlige oppgaver er sendt inn i tide og godkjent. Ekstraoppgaver er frivillige.",
      "Når du sender inn uken, ser en voksen på det du har gjort. Oppgaver du ikke har gjort, blir stengt og gir ingen penger.",
      vm.state.settings?.autoSubmit
        ? "Glemmer du å trykke, sendes det du har huket av, inn av seg selv når uken er over. Det som ikke er huket av, gir ingen penger."
        : "Glemmer du å trykke før uken er over, stenges hele uken. Da gir heller ikke det du har huket av, penger.",
      "Neste uke starter med en helt ny liste. Ingenting blir med fra forrige uke.",
    ])}</section>`;
}

// Ekstraoppdrag har missionId. Valggrupper og felles oppgaver følger den faktiske ukelisten.
function weekAmounts(items) {
  const totals = (list) => {
    const total = list.reduce((sum, item) => sum + item.amountKr, 0);
    const extra = list.filter((item) => item.missionId).reduce((sum, item) => sum + item.amountKr, 0);
    return { total, extra, regular: total - extra, count: list.length };
  };
  return {
    all: totals(items.filter((item) => item.status !== "taken")),
    checked: totals(items.filter((item) => weekItemStatus(item) === "checked")),
    pending: totals(items.filter((item) => item.status === "pending")),
    approved: totals(items.filter((item) => item.status === "approved")),
  };
}

function taskAmountSplit({ regular, extra }) {
  return extra ? `${formatKr(regular)} fra oppgaver + ${formatKr(extra)} fra ekstraoppgaver` : `${formatKr(regular)} fra oppgaver`;
}

function weekProgress(items, progress, missing) {
  const amounts = weekAmounts(items);
  const { all, checked } = amounts;
  const { done, total } = progress;
  if (!total || (!all.count && !missing)) return "";
  const doneKr = checked.total + amounts.pending.total + amounts.approved.total;
  const reviewed = amounts.pending.count || amounts.approved.count;
  const label = reviewed ? "Gjort" : "Huket av";
  return `
    <section class="progress">
      <div class="progress-top">
        <strong>${done} av ${total} gjort</strong>
        <span class="tiny progress-count">${e(label)} ${progress.missing ? e(formatKr(doneKr)) : `${e(formatKr(doneKr).replace(" kr", ""))} av ${e(formatKr(all.total))}`}</span>
      </div>
      <progress max="${total}" value="${done}" aria-label="${done} av ${total} oppgaver gjort"></progress>
      ${missing ? `<button type="button" class="text-btn" data-action="find-choice">Velg ${missing === 1 ? "1 oppgave" : `${missing} oppgaver`} til ↓</button>` : ""}
      ${all.extra ? `<p class="tiny">Ukelisten: ${e(taskAmountSplit(all))}.</p>` : ""}
      ${checked.extra ? `<p class="tiny">Huket av: ${e(taskAmountSplit(checked))}.</p>` : ""}
      ${reviewed ? moneyRows([["Huket av", checked], ["Til godkjenning", amounts.pending], ["Godkjent for oppgaver", amounts.approved]].filter(([, part]) => part.count).map(([name, part]) => [name, part.total])) : ""}
    </section>`;
}

function choiceSection(state, period) {
  const taken = new Set(state.instances.filter((item) => item.periodId === period.id).map((item) => item.choreId));
  const cards = groupsOf(choresFor(state, period.childId)).map((group) => {
    const chosen = (period.picks?.[group.name] || []).length;
    return { ...group, remaining: group.chores.filter((chore) => !taken.has(chore.id)), chosen };
  }).filter((group) => group.remaining.length && group.chosen < group.pick);
  if (!cards.length) return "";
  return cards.map((group) => `
    <h2 class="section-title choice-heading" tabindex="-1">Velg ${group.pick - group.chosen} av disse</h2>
    ${group.remaining.map((chore) => `
      <article class="chore row-item static">
        <div class="row-main">
          <span class="chore-icon" aria-hidden="true">${e(choreIcon(chore))}</span>
          <span class="row-text"><span class="row-title">${e(occurrenceLabel(chore, group.chores))}</span><span class="row-sub">${e(formatKr(chore.amountKr))}</span></span>
        </div>
        <button class="ghost" type="button" data-action="pick" data-id="${e(chore.id)}">Velg</button>
      </article>`).join("")}
  `).join("");
}

// Én rad per oppgave: ikon, navn og beløp. Trykk på raden for punktene og «Slik gjør du det».
// Fra 1.23.4 er row en liste: like kopier (copyRows) står på én rad med én boks per gang, over hverandre
// til venstre, så navnet får hele bredden. Hver boks er sin egen oppgave. En kopi som står alene, får
// «1. gang av 2» under navnet i stedet for «(1/2)» bak det.
function choreRow(row, vm, interactive, isNext = false) {
  const item = row[0];
  const many = row.length > 1;
  const peers = vm.index?.byPeriod.get(item.periodId) || vm.state.instances.filter((other) => other.periodId === item.periodId);
  const turnOf = (copy) => occurrenceOf(copy, peers, vm.state.chores);
  const nameOf = (copy) => {
    const { index, count } = turnOf(copy);
    return count > 1 ? `${item.title}, ${index}. gang` : item.title;
  };
  // Hver kopi har sin egen sjekkliste. Navnet åpner neste uferdige gang.
  const focus = row.find(copy => copy.id === vm.expandedId) || row.find(copy => !copy.checked) || row[row.length - 1];
  const criteria = focus.doneCriteria || [];
  const criteriaDone = focus.criteriaDone || [];
  const open = item.status === "open";
  const image = safeImage(instructionImageOf(item, vm.state));
  const canUnpick = interactive && open && item.choiceGroup && !item.checked;
  const hasMore = (criteria.length && open) || item.instructions || image || canUnpick;
  const reorder = vm.reorder && interactive && open;
  const expanded = hasMore && !reorder && row.some((copy) => copy.id === vm.expandedId);
  const end = reorder
    ? `<span class="moves"><button class="tiny-btn" type="button" data-action="up" data-id="${e(item.id)}" aria-label="Flytt opp: ${e(item.title)}">↑</button><button class="tiny-btn" type="button" data-action="down" data-id="${e(item.id)}" aria-label="Flytt ned: ${e(item.title)}">↓</button></span>`
    : "";
  // Merkelappen står først på linjen under navnet (fra 1.23.4), ikke til høyre, så navnet får hele bredden.
  const pill = item.status === "pending" ? `<span class="pill wait">Til godkjenning</span>`
    : item.status === "approved" ? `<span class="pill green">Godkjent</span>`
    : item.status === "missed" ? `<span class="pill grey">Ikke gjort</span>`
    : "";
  // Beløpet står først på linjen under navnet, så navnet får hele bredden på en smal skjerm.
  const kr = item.status === "missed" ? "" : many ? `${formatKr(item.amountKr)} per gang` : formatKr(item.amountKr);
  const turn = turnOf(item);
  const done = row.filter((copy) => copy.checked).length;
  const points = criteria.length === 1 ? "1 punkt" : `${criteria.length} punkter`;
  const sub = [
    item.missionId ? "Din ekstra oppgave" : item.egetOmrade ? "Ditt område" : item.shared ? "Felles" : "",
    many ? (open ? `${done} av ${row.length} ganger` : `${row.length} ganger`) : turn.count > 1 ? `${turn.index}. gang av ${turn.count}` : "",
    open && criteria.length && !focus.checked ? (criteriaDone.length ? `${criteriaDone.length} av ${points}` : points) : "",
    item.choiceGroup ? "Valgt av deg" : "",
  ].filter(Boolean);
  // Hver del holdes samlet (fra 1.23.4), så linjen brytes ved «·» og ikke midt i «0 av 2 ganger».
  const parts = [kr ? `<strong class="row-kr">${e(kr)}</strong>` : "", ...sub.map((part) => `<span class="part">${e(part)}</span>`)].filter(Boolean).join(" · ");
  const label = `<span class="chore-icon" aria-hidden="true">${e(instanceIcon(vm.state, item))}</span>
      <span class="row-text"><span class="row-title">${e(item.title)}</span>${parts || isNext || pill ? `<span class="row-sub">${isNext ? `<span class="next-tag">Neste</span>` : ""}${pill}${parts}</span>` : ""}</span>
      ${hasMore && !reorder ? `<span class="chevron" aria-hidden="true">${expanded ? "▴" : "▾"}</span>` : ""}`;
  const main = hasMore && !reorder
    ? `<button class="row-main" type="button" data-action="expand" data-id="${e(focus.id)}" aria-expanded="${expanded ? "true" : "false"}">${label}</button>`
    : `<div class="row-main">${label}</div>`;
  const checks = open && !reorder ? row.map(copy => {
    const name = e(nameOf(copy));
    const status = copy.checked ? "Ferdig" : "Ikke ferdig";
    if (criteria.length) {
      const selected = expanded && copy === focus;
      return `<button class="check checklist${copy.checked ? " complete" : ""}" type="button" data-action="checklist" data-id="${e(copy.id)}" aria-expanded="${selected}" aria-label="${status}: ${name}. ${selected ? "Lukk" : "Vis"} sjekkliste"><span class="box" aria-hidden="true">${copy.checked ? "" : '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 6 2 2 4-5M12 6h9M3 13h4m5 0h9M3 19h4m5 0h9"/></svg>'}</span></button>`;
    }
    return `<button class="check" type="button" data-action="toggle" data-id="${e(copy.id)}" aria-pressed="${copy.checked ? "true" : "false"}" ${interactive ? "" : "disabled"} aria-label="${status}: ${name}"><span class="box"></span></button>`;
  }).join("") : "";
  // Innsendt og godkjent får samme hake, bare til å se på. Merkelappen sier det samme med ord.
  const sent = !reorder && (item.status === "pending" || item.status === "approved")
    ? row.map(() => `<span class="check is-static" aria-hidden="true"><span class="box"></span></span>`).join("")
    : "";
  const boxes = checks || sent;
  const allChecked = row.every((copy) => copy.checked);
  return `
    <article class="chore row-item ${e(item.status)}${open && allChecked ? " checked" : ""}${many ? " copies" : ""} ${boxes ? "" : "static"} ${expanded ? "expanded" : ""}">
      ${many && boxes ? `<span class="checks">${boxes}</span>` : boxes}
      ${main}
      ${end}
      ${item.reviewNote ? `<p class="warn row-wide">${e(item.reviewNote)}</p>` : ""}
      ${expanded ? `<div class="row-wide row-more">
        ${criteria.length && open ? `<div class="criteria"><p class="criteria-turn">${many ? `${turnOf(focus).index}. gang · ` : ""}Kryss av hvert punkt</p>${criteria.map((line) => {
          const on = criteriaDone.includes(line);
          return `
          <button type="button" class="${on ? "on" : ""}" data-action="criterion" data-id="${e(focus.id)}" data-criterion="${encodeURIComponent(line)}" aria-pressed="${on ? "true" : "false"}" ${interactive ? "" : "disabled"}><span class="box" aria-hidden="true"></span><span>${e(line)}</span></button>`;
        }).join("")}</div>` : ""}
        ${item.instructions || image ? `<div class="howto"><strong>Slik gjør du det</strong>${item.instructions ? `<p>${e(item.instructions)}</p>` : ""}${image ? `<img src="${e(image)}" alt="">` : ""}</div>` : ""}
        ${canUnpick ? `<button class="tiny-btn" type="button" data-action="unpick" data-id="${e(item.id)}">Velg bort</button>` : ""}
      </div>` : ""}
    </article>`;
}

function dutiesBlock(vm) {
  const childId = vm.child?.id;
  const duties = dutiesFor(vm.state, childId).filter((duty) => duty.active).sort((a, b) => a.position - b.position);
  if (!duties.length) return "";
  return `
    <h2 class="section-title">Hverdagsplikter</h2>
    ${duties.map((duty) => {
      const done = dutyDone(vm.state, childId, vm.today, duty.id);
      return `
      <article class="duty${done ? " done" : ""}">
        <button class="check" type="button" data-action="duty" data-id="${e(duty.id)}" aria-pressed="${done ? "true" : "false"}" aria-label="${e(duty.title)}">
          <span class="box"></span>
        </button>
        <div class="duty-body"><h2>${e(duty.title)}</h2></div>
      </article>`;
    }).join("")}
  `;
}

function reminderCard(state, child, notes = "") {
  const own = child.reminderWeekday != null && child.reminderHour != null;
  const when = effectiveReminder(state.settings, child);
  const options = [0, 1, 2, 3, 4, 5, 6].map((day) => `<option value="${day}" ${day === when.weekday ? "selected" : ""}>${e(weekdayName(day))}</option>`).join("");
  const hours = Array.from({ length: 24 }, (_, hour) => `<option value="${hour}" ${hour === when.hour ? "selected" : ""}>${String(hour).padStart(2, "0")}:00</option>`).join("");
  return `
    <section class="card">
      <h3>Påminn meg</h3>
      <p class="tiny">${own ? "Du har valgt din egen tid." : "Du bruker tiden foreldrene har satt."} Påminnelsen kommer som varsel på telefonen når varsler er på. Du får den på dagen du velger og på siste dag i uken, hvis du har noe igjen.</p>
      <div class="add-row">
        <select id="remind-day" aria-label="Dag">${options}</select>
        <select id="remind-hour" aria-label="Klokkeslett">${hours}</select>
      </div>
      <button class="ghost" type="button" data-action="save-reminder">Lagre påminnelse</button>
      ${own ? `<button class="text-btn" type="button" data-action="clear-reminder">Bruk foreldrenes tid</button>` : ""}
      ${notes}
    </section>`;
}

function overview(vm) {
  const pending = vm.state.instances.filter(item => item.status === "pending");
  const proposals = (vm.state.missions || []).filter(m => m.status === "proposed");
  const unpaid = vm.state.payouts.filter(p => !p.paid);
  const sum = unpaid.reduce((total, p) => total + p.amountKr, 0);
  const waiting = [
    pending.length ? `${pending.length} ${pending.length === 1 ? "oppgave" : "oppgaver"}` : "",
    proposals.length ? `${proposals.length} forslag` : "",
  ].filter(Boolean).join(" og ");
  return `
    <section class="overview">
      <div class="home-title"><h2>Oversikt</h2><span class="tiny">${e(dayLabel(vm.today))}</span></div>
      ${waiting || unpaid.length ? `<div class="home-actions">
        ${waiting ? `<button type="button" data-action="tab" data-tab="godkjenning">
          ${DOCK_ICONS.godkjenn}<span>Venter på svar<strong>${waiting}</strong></span><span aria-hidden="true">›</span>
        </button>` : ""}
        ${unpaid.length ? `<button type="button" data-action="tab" data-tab="penger" data-to="a-betale">
          ${DOCK_ICONS.penger}<span>Til utbetaling<strong>${e(formatKr(sum))}</strong></span><span aria-hidden="true">›</span>
        </button>` : ""}
      </div>` : ""}
      <div class="home-children">
        ${vm.children.map(child => overviewChild(vm, child, pending, unpaid)).join("") ||
          `<section class="card"><h3>Ingen barn ennå</h3><button type="button" class="text-btn" data-action="new-child">Legg til barn</button></section>`}
      </div>
    </section>`;
}

function periodItems(vm, periodId) {
  return vm.index?.byPeriod.get(periodId) || vm.state.instances.filter((item) => item.periodId === periodId);
}

function overviewChild(vm, child, pending, unpaid) {
  const { state, today } = vm;
  const current = periodForDate(today, child);
  const period = current && state.periods[current.id];
  const paused = current && weekPaused(state, child, current);
  const items = current ? periodItems(vm, current.id).filter(i => i.status !== "taken") : [];
  const { done, total, missed, missing } = taskProgress(items, period);
  const left = total - done - missed;
  const waiting = pending.filter(i => i.childId === child.id);
  const owed = unpaid.filter(p => p.childId === child.id);
  const amount = owed.reduce((sum, p) => sum + p.amountKr, 0);
  const payer = listNames(familyPayers(vm, child).map(id => payerName(id, adultsOf(state))));
  const when = !current
    ? `${today < child.anchorDate ? "Første uke" : "Neste uke"} starter ${dayLabel(nextPeriodStart(today, child))}`
    : paused ? pauseLine(child, today) || "Pause denne uken"
    : period?.closed ? `${formatRange(current.start, current.end)} · ${closedWeekLabel(items, period)}` : deadlineText(today, current.end);
  const status = period?.closed
    ? (missed + missing ? `${missed + missing} ikke gjort` : "Alt er gjort")
    : left ? `${left} gjenstår` : "Alt er huket av";
  const id = e(child.id);
  const name = e(child.name);
  return `<article class="card home-child">
    <div class="home-title">
      <h3>${name}</h3>
      ${owed.length ? `<button class="home-owed" type="button" data-action="tab" data-tab="penger" data-child="${id}" data-to="a-betale" aria-label="Se penger for ${name}, ${e(formatKr(amount))} til utbetaling">${e(formatKr(amount))} til utbetaling ›</button>` : ""}
    </div>
    <p class="tiny">${e(when)}</p>
    ${current && !paused ? total ? `<div class="progress">
      <div class="progress-top"><strong>${done} av ${total} gjort</strong><span>${status}</span></div>
      <progress value="${done}" max="${total}" aria-label="Oppgaver gjort av ${name}"></progress>
    </div>` : `<p class="tiny">Ingen oppgaver denne uken.</p><button class="text-btn" type="button" data-action="tab" data-tab="oppgaver" data-child="${id}">Se oppgaver ›</button>` : ""}
    ${waiting.length ? `<button class="text-btn home-wait" type="button" data-action="tab" data-tab="godkjenning" data-child="${id}" data-review="${e(waiting[0].periodId)}">${waiting.length} til godkjenning ›</button>` : ""}
    ${payer && total ? `<p class="tiny">${e(payer)} betaler denne uken</p>` : ""}
    <div class="home-links">
      <button type="button" data-action="tab" data-tab="uker" data-child="${id}" aria-label="Se uker for ${name}">${DOCK_ICONS.uker}Se uker</button>
      <button type="button" data-action="preview" data-child="${id}">Se ${e(possessive(child.name))} side</button>
    </div>
  </article>`;
}

function parentView(vm) {
  if (vm.screen?.type === "choices") return `<main>${accountLine(vm)}${choiceEditor(vm)}</main>`;
  if (vm.screen?.type === "chore") return `<main>${accountLine(vm)}${choreEditor(vm.screen.chore, vm)}</main>`;
  if (vm.screen?.type === "duty") return `<main>${accountLine(vm)}${dutyEditor(vm.screen.duty, vm)}</main>`;
  if (vm.screen?.type === "parent") return `<main>${parentEditor(vm)}</main>`;
  if (vm.screen?.type === "child") return `<main>${accountLine(vm)}${childEditor(vm.screen.child, vm)}</main>`;
  const tabs = {
    oversikt: overview,
    oppgaver: choresTab,
    godkjenning: approveTab,
    penger: moneyTab,
    uker: weeksTab,
    mer: settingsTab,
  };
  const pending = vm.state.instances.filter((item) => item.status === "pending").length
    + (vm.state.missions || []).filter((mission) => mission.status === "proposed").length;
  const tab = tabs[vm.tab] || overview;
  const active = tab === weeksTab || tab === overview ? "oversikt" : vm.tab;
  const many = (vm.children || []).length > 1;
  const side = [choresTab, moneyTab, weeksTab].includes(tab) && vm.child;
  return `
    <header class="top app-bar">
      <img class="logo-wide" src="./icons/logo-liggende.png" alt="KryssAv" width="557" height="120">
      <div class="who">
        <h1>${e(homeName(vm.state))}</h1>
        <p class="lede">Forelder${vm.memberName && !vm.memberName.includes("@") ? ` · ${e(vm.memberName)}` : ""}</p>
      </div>
    </header>
    ${tab === weeksTab ? '<button type="button" class="text-btn" data-action="tab" data-tab="oversikt">‹ Tilbake til oversikt</button>' : ""}
    <main class="split${side ? " two" : ""}">
    ${side ? `<div class="split-side">
      ${tab === moneyTab && many ? moneyPicker(vm) : childPicker(vm, many)}
      ${tab === moneyTab && many && vm.allPayments ? "" : `<button class="text-btn" type="button" data-action="preview">Se ${e(possessive(vm.child.name))} side</button>`}
    </div>` : ""}
    <div class="split-main">${tab(vm)}</div>
    </main>
    <nav class="dock icons five" aria-label="Sider">
      ${dockButton("oversikt", `${DOCK_ICONS.oversikt}<span>Oversikt</span>`, active, true)}
      ${dockButton("oppgaver", `${DOCK_ICONS.oppgaver}<span>Oppgaver</span>`, active, true)}
      ${dockButton("godkjenning", `${DOCK_ICONS.godkjenn}<span>Godkjenn</span>${pending ? ` <span class="dot badge">${pending}</span>` : ""}`, active, true)}
      ${dockButton("penger", `${DOCK_ICONS.penger}<span>Penger</span>`, active, true)}
      ${dockButton("mer", `${DOCK_ICONS.mer}<span>Mer</span>`, active, true)}
    </nav>`;
}

// «Fugls», men «Mads'» når navnet slutter på s, x eller z.
export function possessive(name) {
  const text = String(name || "").trim();
  return /[sxz]$/i.test(text) ? `${text}'` : `${text}s`;
}

// Oversikt har egne familiekort. Her vises ukestatus bare for det valgte barnet.
function childPicker(vm, many) {
  const child = vm.child;
  const buttons = many ? `<nav class="kid-cards compact-picker" aria-label="Velg barn">
    ${vm.children.map(c => `<button type="button" class="kid-card" data-action="pick-child" data-child="${e(c.id)}" aria-pressed="${c.id === child.id}"><strong>${e(c.name)}</strong></button>`).join("")}
  </nav>` : `<strong>${e(child.name)}</strong>`;
  const current = periodForDate(vm.today, child);
  const period = current && vm.state.periods[current.id];
  const paused = current && weekPaused(vm.state, child, current);
  const owed = vm.tab === "penger" ? 0 : walletFor(vm.state, child.id, vm.today).owed;
  const status = [];
  if (paused) {
    status.push(`Hos ${homeName(vm.state)} · ${pauseLine(child, vm.today).replace("Pause", "pause") || "pause denne uken"}`);
  } else if (!current) {
    status.push(vm.today < child.anchorDate ? `Første uke starter ${dayLabel(child.anchorDate)}`
      : `Ikke hos ${homeName(vm.state)} nå · neste uke starter ${dayLabel(nextPeriodStart(vm.today, child))}`);
  } else if (vm.tab !== "uker") {
    // Uker viser allerede fremdrift og frist i kortet rett under.
    const week = periodItems(vm, current.id).filter(item => item.status !== "taken");
    const { done, total } = taskProgress(week, period);
    if (total) status.push(`${done} av ${total} gjort`);
    status.push(period?.closed ? closedWeekLabel(week, period) : deadlineText(vm.today, current.end));
  }
  if (owed) status.push(`${formatKr(owed)} til utbetaling`);
  return buttons + (status.length ? `<p class="tiny">${e(status.join(" · "))}</p>` : "");
}

// «Denne uken» for barnet som er valgt: det som gjenstår først, så det som er gjort. Står øverst under Uker.
// Bare til å lese. Forelderen endrer oppgavene under Oppgaver.
const WEEK_ORDER = ["left", "checked", "pending", "approved", "missed"];
const WEEK_STATUS = { left: "Gjenstår", checked: "Huket av", pending: "Til godkjenning", approved: "Godkjent", missed: "Ikke gjort" };

function weekItemStatus(item) {
  return item.status === "open" ? (item.checked ? "checked" : "left") : item.status;
}

function weekOverview(vm) {
  const child = vm.child;
  const current = child ? periodForDate(vm.today, child) : null;
  if (!current) return "";
  const period = vm.state.periods[current.id];
  const week = periodItems(vm, current.id).filter((item) => item.status !== "taken");
  const items = week.slice().sort(instanceSort).sort((a, b) => WEEK_ORDER.indexOf(weekItemStatus(a)) - WEEK_ORDER.indexOf(weekItemStatus(b)));
  const left = items.filter((item) => weekItemStatus(item) === "left").length;
  const { done, total, missing, missed } = taskProgress(items, period);
  const paused = weekPaused(vm.state, child, current);
  const when = paused ? "Pause denne uken" : period?.closed ? closedWeekLabel(items, period) : deadlineText(vm.today, current.end);
  const remaining = left + missing;
  const summary = period?.closed
    ? (missed + missing ? `${missed + missing} ikke gjort.` : "Alle oppgavene er gjort.")
    : remaining ? `${remaining} ${remaining === 1 ? "oppgave gjenstår" : "oppgaver gjenstår"}` : "Alt er huket av.";
  return `
    <section class="card week-overview">
      <div class="row"><h3>Denne uken</h3>${total && !paused ? `<span class="tiny">${done} av ${total} gjort</span>` : ""}</div>
      <p class="tiny">${e(formatRange(current.start, current.end))} · ${e(when)}</p>
      ${total && !paused ? `
        <p class="week-left">${e(summary)}</p>
        ${missing && !period?.closed ? `<p class="tiny">Barnet skal fortsatt velge ${missing} ${missing === 1 ? "oppgave" : "oppgaver"}.</p>` : ""}
        <ul class="week-list">
          ${items.map((item) => {
            const status = weekItemStatus(item);
            const look = status === "left" ? "" : status === "missed" ? "missed" : "done";
            return `<li class="week-item ${look}"><span class="mini-box" aria-hidden="true"></span><span class="week-title">${e(occurrenceLabel(item, week, vm.state.chores))} <small class="tiny">${e(formatKr(item.amountKr))}</small></span><span class="week-status">${e(WEEK_STATUS[status] || "")}</span></li>`;
          }).join("")}
        </ul>` : `<p class="empty">${paused ? "Ingen oppgaver og ingen påminnelse denne uken." : "Ingen oppgaver denne uken."}</p>`}
    </section>`;
}

function dockButton(tab, label, current, html = false) {
  const on = current === tab;
  return `<button type="button" data-action="tab" data-tab="${tab}" class="${on ? "on" : ""}"${on ? ' aria-current="page"' : ""}>${html ? label : e(label)}</button>`;
}

function choresTab(vm) {
  const child = vm.child;
  if (!child) return `<section class="card"><h3>Oppgaver</h3><p>Legg til et barn under Mer → Familien → Barn først.</p></section>`;
  const many = vm.children.length > 1;
  const chores = choresFor(vm.state, child.id).slice().sort((a, b) => a.position - b.position);
  const duties = dutiesFor(vm.state, child.id).slice().sort((a, b) => a.position - b.position);
  const rows = catalogRows(chores);
  const heads = rows.map((row) => row[0]);
  const editRow = (row) => {
    // Like kopier er én rad (fra 1.24.0). Har to ulike rader samme navn, skilles de med (1/2) og (2/2).
    const chore = row[0];
    const times = row.length;
    const title = occurrenceLabel(chore, heads);
    const tags = [
      times > 1 ? `${times} ganger i uken · ${formatKr(chore.amountKr)} per gang` : "",
      chore.childId ? "" : "Felles",
      vm.reorder && chore.choiceGroup ? "Barnet velger selv" : "",
    ].filter(Boolean).join(" · ");
    const label = times > 1 ? `${title}, ${times} ganger i uken, ${formatKr(chore.amountKr)} per gang` : `${title}, ${formatKr(chore.amountKr)}`;
    return `
    <div class="edit-row">
      ${vm.reorder ? moveButtons("chore", chore.id, title) : ""}
      <button class="edit-main" type="button" data-action="edit-chore" data-id="${e(chore.id)}" aria-label="Endre ${e(label)}">
        <span class="edit-title"><span class="chore-icon small" aria-hidden="true">${e(choreIcon(chore))}</span><span class="row-text"><span>${e(title)}</span>${tags ? `<span class="row-sub">${e(tags)}</span>` : ""}</span></span><span class="price">${e(formatKr(chore.amountKr * times))}</span>${vm.reorder ? "" : `<span class="chevron" aria-hidden="true">✎</span>`}
      </button>
    </div>`;
  };
  const groups = groupsOf(chores);
  return `
    <section class="card">
      ${helpTitle(many ? `${possessive(child.name)} oppgaver` : "Oppgaver", "oppgaver", vm)}
      ${helpBox("oppgaver", vm, [
        "Trykk på en oppgave for å endre den. Endringer i åpne oppgaver sees med en gang. Innsendte og godkjente oppgaver beholder beløpet. Neste uke får en ny liste.",
        "Skal samme oppgave gjøres flere ganger i uken, åpner du den og bruker pluss eller minus under «Hvor ofte?». Barnet får én boks per gang, og hver gang godkjennes for seg.",
        many ? "Felles oppgaver står hos alle barna. Den som huker av først, tar oppgaven, og den forsvinner hos de andre." : "",
      ])}
      ${rows.length > 1 || duties.length > 1 ? `<div class="progress-top"><p class="tiny">Trykk på en oppgave for å endre den.</p><button class="text-btn" type="button" data-action="reorder" aria-pressed="${vm.reorder ? "true" : "false"}">${vm.reorder ? "Ferdig" : "Endre rekkefølge"}</button></div>` : ""}
      ${vm.reorder ? rows.map(editRow).join("") : `
        ${groups.length ? "<h3>Faste oppgaver</h3>" : ""}
        ${rows.filter(([c]) => !c.choiceGroup?.trim() || c.egetOmrade).map(editRow).join("")}
        ${groups.length ? "<h3>Barnet velger selv</h3>" : ""}
        ${groups.map(g => `<section class="choice-card">
          <div class="progress-top"><strong>Velg ${g.pick} av ${g.chores.length}</strong>
            <button type="button" class="text-btn" data-action="choices" data-id="${e(g.chores[0].id)}">Rediger valgene</button>
          </div>
          ${g.chores.map(c => editRow([c])).join("")}</section>`).join("")}
        <button class="text-btn" type="button" data-action="choices">+ La barnet velge mellom oppgaver</button>`}
      ${weekTotal(vm, child, many)}
      <h3 class="new-task-title">Ny oppgave</h3>
      <form class="add-row add-chore" data-form="add-chore">
        <input name="title" placeholder="Hva skal gjøres?" maxlength="80" required aria-label="Ny oppgave">
        <span class="add-tail">
          <input class="amount-input" name="amount" inputmode="numeric" required placeholder="Kroner" aria-label="Kroner">
          <button class="ghost" type="submit">Legg til</button>
        </span>
        <button class="text-btn" type="button" data-action="new-chore">Flere detaljer</button>
      </form>
    </section>
    <section class="card">
      ${helpTitle("Hverdagsplikter", "plikter", vm)}
      ${helpBox("plikter", vm, ["Korte ting som hører med i hverdagen. Ingen lønn, og de teller ikke når barnet sender inn uken."])}
      ${duties.map((duty) => `
        <div class="edit-row">
          ${vm.reorder ? moveButtons("duty", duty.id, duty.title) : ""}
          <button class="edit-main" type="button" data-action="edit-duty" data-id="${e(duty.id)}" aria-label="Endre ${e(duty.title)}"><span>${e(duty.title)}</span>${many && !duty.childId ? `<span class="pill">Alle barna</span>` : ""}${vm.reorder ? "" : `<span class="chevron" aria-hidden="true">✎</span>`}</button>
        </div>`).join("")}
      ${duties.length ? "" : `<p class="tiny">Ingen hverdagsplikter ennå. Det er små ting uten lønn, som å re opp sengen.</p>`}
      <form class="field" data-form="add-duty">
        <label for="new-duty"><span>Ny hverdagsplikt</span></label>
        <div class="add-row">
          <input id="new-duty" name="title" placeholder="Re opp sengen" maxlength="80" required>
          <button class="ghost" type="submit">Legg til</button>
        </div>
      </form>
    </section>`;
}

// Summen under listen (1.25.0): det barnet får i en uke når alt er gjort og godkjent, med bonusen.
// Et spenn når valggruppene har ulikt beløp. Ekstra oppgaver og hverdagsplikter er ikke med.
function krRange(low, high) {
  return low === high ? formatKr(high) : `${formatKr(low).slice(0, -3)}–${formatKr(high)}`;
}

function weekTotal(vm, child, many) {
  const total = weekPotential(vm.state, child.id);
  const parts = [];
  if (total.bonusKr) parts.push(`Oppgavene ${krRange(total.choreMinKr, total.choreMaxKr)} + bonus ${formatKr(total.bonusKr)}`);
  else if (total.bonusNeed) parts.push(`Uten bonus. Den krever ${total.bonusNeed} oppgaver, og uken har ${total.count}.`);
  if (total.minKr !== total.maxKr) parts.push("Beløpet avhenger av hva barnet velger.");
  if (many && total.shared) parts.push("Felles oppgaver er med.");
  const amount = krRange(total.minKr, total.maxKr);
  const current = periodForDate(vm.today, child);
  const week = current ? weekAmounts(vm.state.instances.filter((item) => item.periodId === current.id)).all : null;
  const differs = week && (week.extra || week.total !== total.choreMinKr || week.total !== total.choreMaxKr || week.count !== total.count);
  const actual = week?.count && differs ? `<p class="tiny">Oppgaver på ukelisten: ${e(taskAmountSplit(week))}${week.extra ? ` = ${e(formatKr(week.total))}` : ""}${total.bonusNeed ? " før eventuell bonus" : ""}.</p>` : "";
  if (!total.count) return actual;
  return `
      <div class="chore-total">
        <span class="row-text"><span class="total-label">Mulig ukelønn</span>${parts.length ? `<span class="row-sub">${e(parts.join(" "))}</span>` : ""}</span>
        <span class="price total">${e(amount)}</span>
      </div>${actual}`;
}

// Pilene vises bare i «Endre rekkefølge», så listen ellers er rolig.
function moveButtons(kind, id, title) {
  return `<button class="tiny-btn" type="button" data-action="${kind}-up" data-id="${e(id)}" aria-label="Flytt opp: ${e(title)}">↑</button><button class="tiny-btn" type="button" data-action="${kind}-down" data-id="${e(id)}" aria-label="Flytt ned: ${e(title)}">↓</button>`;
}

function whoField(name, label, selected, vm, everyone) {
  const children = vm.children || [];
  if (children.length < 2) {
    return `<input type="hidden" name="${name}" value="${e(selected ?? children[0]?.id ?? "")}">`;
  }
  return `
    <label class="field"><span>${e(label)}</span>
      <select name="${name}">
        ${children.map((child) => `<option value="${e(child.id)}" ${selected === child.id ? "selected" : ""}>${e(child.name)}</option>`).join("")}
        <option value="" ${selected ? "" : "selected"}>${e(everyone)}</option>
      </select>
    </label>`;
}

// Filvelgeren er skjult bak knappen «Velg bilde». app.js bytter teksten og viser bildet.
function imageField(chore) {
  const image = safeImage(chore?.instructionImage) || "";
  return `
    <div class="field image-field">
      <span>Bilde, hvis barnet trenger det</span>
      <img class="preview" alt="" ${image ? `src="${e(image)}"` : "hidden"}>
      <div class="inline">
        <label class="ghost file-btn"><input name="image" type="file" accept="image/*"><span class="file-label">${image ? "Bytt bilde" : "Velg bilde"}</span></label>
        <button class="text-btn" type="button" data-action="remove-image" ${image ? "" : "hidden"}>Fjern bildet</button>
      </div>
    </div>`;
}

// Ikonene som runde knapper. «Automatisk» bruker ikonet appen gjetter fra navnet.
function iconField(chore) {
  const chosen = CHORE_ICONS.includes(chore?.icon) ? chore.icon : "";
  const option = (value, text, label) => `<label class="icon-choice" title="${e(label)}"><input type="radio" name="icon" value="${e(value)}" ${chosen === value ? "checked" : ""}><span aria-hidden="true">${e(text)}</span><span class="sr">${e(label)}</span></label>`;
  return `
    <fieldset class="field icons">
      <legend>Ikon</legend>
      <div class="icon-grid">
        ${option("", `Auto ${guessIcon(chore?.title)}`, "Automatisk fra navnet")}
        ${CHORE_ICONS.map((icon) => option(icon, icon, icon)).join("")}
      </div>
    </fieldset>`;
}

function stepper(name, count, label) {
  return `<fieldset class="field"><legend>${label}</legend>
    <div class="stepper">
      <button class="ghost" type="button" data-action="step" data-step="-1" aria-label="Reduser antallet">−</button>
      <input type="hidden" name="${name}" value="${count}"><strong data-count>${count}</strong>
      <button class="ghost" type="button" data-action="step" data-step="1" aria-label="Øk antallet">+</button>
    </div></fieldset>`;
}

function choiceEditor(vm) {
  const name = vm.screen.name;
  const options = choiceCandidates(vm.state, vm.child.id, name);
  const group = groupsOf(options).find(g => g.name === name);
  if (!group && options.length < 2) return `
    <button class="text-btn" type="button" data-action="close-screen">Tilbake</button>
    <section class="card stack"><h3>La ${e(vm.child.name)} velge</h3>
      <p>Du trenger minst to ledige oppgaver som bare ${e(vm.child.name)} gjør én gang i uken.</p>
      <button class="primary" type="button" data-action="new-chore">Legg til oppgave</button>
    </section>`;
  return `<button class="text-btn" type="button" data-action="close-screen">Tilbake</button>
    <form class="card stack" data-form="choices">
      <h3>La ${e(vm.child.name)} velge</h3>
      <fieldset class="field"><legend>Hvilke oppgaver kan barnet velge mellom?</legend>
      <p class="tiny">Velg minst to oppgaver. Felles oppgaver og oppgaver som gjentas flere ganger i uken, kan ikke velges.</p>
      ${options.map(c => `<label class="checkline"><input type="checkbox" name="option" value="${e(c.id)}" data-price="${c.amountKr}" ${name && c.choiceGroup?.trim() === name ? "checked" : ""}>${e(c.title)} · ${formatKr(c.amountKr)}</label>`).join("")}
      </fieldset>
      ${stepper("pick", group?.pick || 1, "Hvor mange skal barnet gjøre?")}
      <output class="estimate"></output>
      <p class="tiny">${name ? "Oppgaver du tar ut, blir faste igjen. " : ""}Endringen gjelder også åpne uker. Påbegynte oppgaver teller som valgt.</p>
      <p role="alert" class="tiny" data-choice-error hidden></p>
      <button class="primary" type="submit" disabled>Lagre valgene</button>
      <button class="text-btn" type="button" data-action="close-screen">Avbryt</button>
      ${name ? `<button type="button" class="text-btn" data-action="dissolve">Gjør alle oppgavene faste</button>` : ""}
    </form>`;
}

function choreEditor(chore, vm) {
  const isNew = !chore?.id;
  const who = isNew ? vm.child?.id : chore.childId;
  const times = isNew ? 1 : Math.max(1, choreCopies(vm.state, chore.id).length);
  const group = chore?.choiceGroup && groupsOf(choresFor(vm.state, who)).find(g => g.name === chore.choiceGroup.trim());
  return `
    <button class="text-btn" type="button" data-action="close-screen">Tilbake</button>
    <form class="card stack" data-form="save-chore" data-id="${e(chore?.id || "")}" data-position="${chore?.position ?? ""}" data-image="${e(safeImage(chore?.instructionImage) || "")}">
      <h3>${isNew ? "Ny oppgave" : "Rediger oppgave"}</h3>
      <div class="field"><label for="task-title">Hva skal gjøres?</label>
        <div class="task-line">
          <button type="button" class="ghost" data-action="icon-menu" aria-expanded="false" aria-controls="task-icons" aria-label="Bytt ikon">${e(choreIcon(chore))}</button>
          <input id="task-title" name="title" required maxlength="80" value="${e(chore?.title || "")}">
        </div>
        <div id="task-icons" hidden>${iconField(chore)}</div>
      </div>
      ${group ? `<input type="hidden" name="who" value="${e(who)}">
        <div class="estimate">${e(vm.child.name)} velger ${group.pick} av ${group.chores.length} oppgaver hver uke.
        <button class="text-btn" type="button" data-action="choices" data-id="${e(chore.id)}">Rediger valgene</button></div>` :
        `${vm.children.length > 1 ? `<fieldset class="field"><legend>Hvem kan gjøre oppgaven?</legend><div class="task-options">
          ${[...vm.children, {id: "", name: "Felles"}].map(c => `<label><input type="radio" name="who" value="${e(c.id)}" ${(who || "") === c.id ? "checked" : ""}>${e(c.name)}</label>`).join("")}
        </div></fieldset>` : `<input type="hidden" name="who" value="${e(who || "")}">`}
        <p class="tiny" data-shared hidden>Den som gjør oppgaven først, får betalt.</p>`}
      <label class="field"><span>Betaling per gang (kr)</span><input name="amount" inputmode="numeric" required value="${e(chore?.amountKr ?? "")}"></label>
      ${group ? '<input type="hidden" name="times" value="1">' : stepper("times", times, "Hvor ofte?")}
      <output class="estimate"></output>
      <details class="advanced">
        <summary>Sjekkliste<span class="summary-sub" data-list-summary></span></summary>
        <p class="tiny">Barnet må krysse av alle punktene før oppgaven er ferdig.</p>
        <div data-list>${Array.from({length: LIMITS.criteria}, (_, i) => `<div class="task-line" ${i >= (chore?.doneCriteria?.length || 0) ? "hidden" : ""}>
          <input name="criterion" aria-label="Punkt ${i+1}" maxlength="${LIMITS.criterionChars}" value="${e(chore?.doneCriteria?.[i] || "")}">
          <button class="ghost" type="button" data-action="remove-point" aria-label="Fjern punkt ${i+1}">×</button></div>`).join("")}</div>
        <button type="button" class="text-btn" data-action="add-point">+ Legg til punkt</button>
      </details>
      <details class="advanced">
        <summary>Forklaring og bilde<span class="summary-sub" data-help-summary></span></summary>
        <label class="field"><span>Hvordan gjør barnet oppgaven?</span><textarea name="instructions" rows="3" maxlength="${LIMITS.instructionsChars}">${e(chore?.instructions || "")}</textarea></label>
        ${imageField(chore)}
      </details>
      ${isNew ? "" : `<p class="tiny">Endringer gjelder åpne oppgaver og kommende uker. Innsendte og godkjente oppgaver beholdes.</p>`}
      <button class="primary" type="submit" disabled>${isNew ? "Legg til oppgave" : "Lagre endringer"}</button>
      <button class="text-btn" type="button" data-action="close-screen">Avbryt</button>
      ${isNew ? "" : `<button class="text-btn delete-link" type="button" data-action="delete-chore" data-id="${e(chore.id)}">Slett oppgaven</button>`}
    </form>`;
}

function dutyEditor(duty, vm) {
  const who = duty?.id ? duty.childId : vm.child?.id;
  return `
    <button class="text-btn" type="button" data-action="close-screen">Tilbake</button>
    <form class="card stack" data-form="save-duty" data-id="${e(duty?.id || "")}" data-position="${duty?.position ?? ""}">
      <h3>Hverdagsplikt</h3>
      <label class="field"><span>Navn</span><input name="title" required maxlength="80" value="${e(duty?.title || "")}"></label>
      ${whoField("who", "Hvem gjelder den?", who, vm, "Alle barna")}
      <button class="primary" type="submit">Lagre</button>
      ${duty?.id ? `<button class="text-btn delete-link" type="button" data-action="delete-duty" data-id="${e(duty.id)}">Slett plikten</button>` : ""}
    </form>`;
}

function hourOptions(selected, blank = null) {
  const first = blank ? `<option value="" ${selected == null ? "selected" : ""}>${e(blank)}</option>` : "";
  return first + Array.from({ length: 24 }, (_, hour) => `<option value="${hour}" ${selected === hour ? "selected" : ""}>${String(hour).padStart(2, "0")}:00</option>`).join("");
}

function dayOptions(selected, blank = null) {
  const first = blank ? `<option value="" ${selected == null ? "selected" : ""}>${e(blank)}</option>` : "";
  return first + [0, 1, 2, 3, 4, 5, 6].map((day) => `<option value="${day}" ${selected === day ? "selected" : ""}>${e(weekdayName(day))}</option>`).join("");
}

// Ukeplanen i skjemaet for barnet (fra 1.28.0). Den voksne velger første og siste dag i én uke og hvor
// ofte en ny uke kommer. Appen regner ut stayDays og skriver hvordan uken blir, så ingen må telle dager.
// app.js bruker samme tekst når feltene endres, og sperrer Lagre når error ikke er tom.
export const CYCLE_CHOICES = [[7, "Hver uke"], [14, "Annenhver uke"], [21, "Hver tredje uke"], [28, "Hver fjerde uke"]];

export function planText(first, last, cycleDays, today = first) {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(first || "") || !iso.test(last || "")) return { text: "", error: "" };
  const stay = diffDays(first, last);
  const cycle = Number(cycleDays) || 7;
  if (stay < 0) return { text: "", error: "Siste dag kan ikke være før første dag." };
  if (stay >= cycle) {
    return { text: "", error: `Uken varer ${stay + 1} dager, men en ny uke starter etter ${cycle} dager. Velg en tidligere siste dag, eller at uken kommer sjeldnere.` };
  }
  const span = stay === 0
    ? `Uken er én dag, ${weekdayName(weekdayOf(first))}.`
    : `Uken går fra ${weekdayName(weekdayOf(first))} til ${weekdayName(weekdayOf(last))}, ${stay + 1} dager.`;
  // Neste uke regnes fra i dag, så teksten ikke viser en dato som har vært når første dag er tilbake i tid.
  if (first > today) return { text: `${span} Første uke starter ${dayLabel(first)}.`, error: "" };
  const next = addDays(first, (Math.floor(diffDays(first, today) / cycle) + 1) * cycle);
  return { text: `${span} Neste uke hos dere starter ${dayLabel(next)}.`, error: "" };
}

function cycleOptions(selected) {
  const choices = CYCLE_CHOICES.some(([days]) => days === selected) ? CYCLE_CHOICES : [...CYCLE_CHOICES, [selected, `Hver ${selected}. dag`]];
  return choices.map(([days, label]) => `<option value="${days}" ${days === selected ? "selected" : ""}>${e(label)}</option>`).join("");
}

function childSchedule(child) {
  const cycle = CYCLE_CHOICES.find(([days]) => days === child.cycleDays)?.[1] || `Hver ${child.cycleDays}. dag`;
  if (child.cycleDays % 7) return cycle;
  const start = weekdayName(weekdayOf(child.anchorDate));
  const end = weekdayName(weekdayOf(addDays(child.anchorDate, child.stayDays)));
  return cycle + " · " + start + (child.stayDays ? "–" + end : "");
}

function childAccess(vm, child) {
  const hasPhone = vm.codeMembers?.some(m => m.role === "child" && m.childId === child.id);
  const invited = vm.state.allowedEmails?.some(p => p.role === "child" && p.childId === child.id);
  return hasPhone || vm.childAccounts?.includes(child.id) ? "Har tilgang" :
    !vm.childAccounts ? "Tilgang ukjent" : invited ? "Invitert" : "Ingen app-tilgang";
}

// Samme tekster for lagrede valg og utkast. Oppdater bare teksten når et felt endres.
export function childSummaries(state, child) {
  const adults = adultsOf(state);
  const payers = child.payerSelection ? adults.filter(a => child.payerSelection.includes(a.id)) : selectedPayers(child, adults);
  const names = listNames(payers.map(a => a.name));
  const when = effectiveReminder(state.settings, child);
  const count = Number(child.bonusChores);
  const validPlan = child.anchorDate && child.stayDays !== "" && child.stayDays >= 0 && child.stayDays < Number(child.cycleDays);
  return {
    plan: validPlan ? childSchedule({ ...child, cycleDays: Number(child.cycleDays) }) : "Sjekk datoene",
    payment: !payers.length ? "Velg en betaler" : payers.length === 1 ? `${names} betaler fast` : `${names} betaler etter tur`,
    bonus: count > 0 && child.bonusAmount > 0
      ? `${formatKr(child.bonusAmount)} ved ${count} ${count === 1 ? "godkjent oppgave" : "godkjente oppgaver"}` : "Av",
    reminder: `${child.reminderWeekday == null ? "Familien · " : ""}${weekdayName(when.weekday)} kl. ${String(when.hour).padStart(2, "0")}:00`,
  };
}

function childSection(key, title, text, body, open = false) {
  return `<details class="advanced child-setting"${open ? " open" : ""}>
    <summary>${title}<span class="summary-sub" data-child-summary="${key}">${e(text)}</span></summary>
    <div class="stack">${body}</div>
  </details>`;
}

function payerFields(child, vm) {
  const adults = adultsOf(vm.state);
  const current = child?.id && periodForDate(vm.today, child);
  const chosen = selectedPayers(child, adults);
  const first = payerFor({ index: 0 }, child, adults);
  return `<fieldset class="payer-selection stack">
    <legend>Hvem betaler lommepengene?</legend>
    <p class="tiny">Velg én fast betaler eller flere som betaler etter tur. Godkjente beløp beholder betaleren.</p>
    ${adults.map(a => `<label class="checkline"><input type="checkbox" name="payerSelection" value="${e(a.id)}"${chosen.includes(a) ? " checked" : ""}> ${e(a.name)}</label>`).join("")}
    <label class="field" data-first-payer${chosen.length < 2 ? " hidden" : ""}><span>Hvem starter i ukeplanens første uke?</span>
      <select name="firstPayer">${adults.map(a => `<option value="${e(a.id)}"${first === a.id ? " selected" : ""}${chosen.includes(a) ? "" : " disabled hidden"}>${e(a.name)}</option>`).join("")}</select>
    </label>
    <p class="tiny" data-payer-preview aria-live="polite"></p>
    ${current && vm.state.periods[current.id]
      ? `<button type="button" class="text-btn" data-action="tab" data-tab="uker" data-child="${e(child.id)}" data-to="current-payer">Velg betaler bare for denne uken ›</button>`
      : '<p class="tiny">Du kan bytte betaler for én uke under Oversikt → Se uker.</p>'}
  </fieldset>`;
}

function childEditor(child, vm) {
  const isNew = !child?.id;
  const name = child?.name || "";
  const first = child?.anchorDate || vm.today;
  const stay = child?.stayDays ?? 6;
  const cycle = child?.cycleDays ?? 7;
  const plan = planText(first, addDays(first, stay), cycle, vm.today);
  // Rett etter at barnet er lagt til, står spørsmålet om telefonen øverst, under beskjeden (1.34.0).
  const fresh = !isNew && vm.screen?.fresh;
  const summary = childSummaries(vm.state, { ...child, anchorDate: first, stayDays: stay, cycleDays: cycle });
  return `
    <button class="text-btn" type="button" data-action="close-screen">Tilbake</button>
    ${fresh ? childPhoneCard(child, vm) : ""}
    <form class="card stack" data-form="save-child" data-id="${e(child?.id || "")}" data-stay="${stay}" data-today="${e(vm.today)}">
      <h3>${isNew ? "Nytt barn" : e(name)}</h3>
      <label class="field"><span>Navn</span><input name="name" required maxlength="40" value="${e(name)}"></label>
      ${childSection("plan", "Ukeplan", summary.plan, `
      ${helpTitle("Når er barnet hos dere?", "ukeplan", vm)}
      ${helpBox("ukeplan", vm, ["Hvert barn har sin egen plan. Søsken kan være hos dere i ulike uker.", "Velg en uke barnet er hos dere, gjerne den neste. Setter du første dag tilbake i tid for å treffe samværet, lages ingen gamle uker.", "Kommer barnet fredag og drar fredag uken etter, er begge fredagene med i uken."])}
      <p class="tiny" id="plan-hint">Velg første og siste dag i en uke ${name ? e(name) : "barnet"} er hos dere.</p>
      <div class="field-pair">
        <label class="field"><span>Første dag</span><input name="anchorDate" type="date" required value="${e(first)}" aria-describedby="plan-hint"></label>
        <label class="field"><span>Siste dag</span><input name="lastDate" type="date" required min="${e(first)}" value="${e(addDays(first, stay))}" aria-describedby="plan-text"></label>
      </div>
      <label class="field"><span>Hvor ofte kommer en ny uke?</span><select name="cycleDays" aria-describedby="plan-text">${cycleOptions(cycle)}</select></label>
      <p class="tiny plan-text${plan.error ? " warn" : ""}" id="plan-text" aria-live="polite">${e(plan.error || plan.text)}</p>
      `, isNew)}
      ${childSection("payment", "Betaling", summary.payment, payerFields(child, vm))}
      ${childSection("bonus", "Ukebonus", summary.bonus, `
    <label class="checkline bonus-toggle"><input type="checkbox" name="bonusEnabled"${child?.bonusAmount > 0 && child?.bonusChores > 0 ? " checked" : ""}> Bruk ukebonus</label>
    <div class="stack bonus-fields">
      <label class="field"><span>Bonus når så mange oppgaver er godkjent i uken</span><input name="bonusChores" inputmode="numeric" value="${child?.bonusChores || 3}"></label>
      <label class="field"><span>Bonusbeløp i kroner</span><input name="bonusAmount" inputmode="numeric" value="${child?.bonusAmount || 50}"></label>
    </div>
      `)}
      ${childSection("reminder", "Påminnelse", summary.reminder, `
      <label class="field"><span>Dag og tid</span>
        <span class="add-row">
          <select name="reminderWeekday" aria-label="Dag">${dayOptions(child?.reminderWeekday ?? null, "Familiens dag")}</select>
          <select name="reminderHour" aria-label="Klokkeslett">${hourOptions(child?.reminderHour ?? null, "Familiens tid")}</select>
        </span>
      </label>
      <p class="tiny">Barnet kan også velge sin egen tid under Meg.</p>
      `)}
      <button class="primary" type="submit">${isNew ? "Legg til barnet" : "Lagre"}</button>
    </form>
    ${isNew || fresh || vm.mode !== "cloud" ? "" : childSection("access", "Tilgang til appen", childAccess(vm, child),
      childPhoneCard(child, vm), !!vm.addWay || vm.notePlace === "child-phone")}
    ${isNew ? "" : pauseCard(child, vm)}
    ${isNew ? "" : deleteChildCard(child, vm)}`;
}

// Telefonen til barnet (1.34.0). Et barn kobles til der barnet står, under Mer → Familien → Barn, og ikke under Konto og
// personvern. Kortet viser kontoene og telefonene som hører til barnet, og legger til en ny med barnet valgt.
// Skjemaene er de samme som før (add-email, pair-phone og make-code), med barnet i skjulte felt. Rett etter at
// barnet er lagt til (vm.screen.fresh), spør kortet om barnet skal ha appen på sin egen telefon.
function childPhoneCard(child, vm) {
  if (vm.mode !== "cloud") return "";
  const name = child.name || "barnet";
  const fresh = !!vm.screen?.fresh;
  const emails = (vm.state.allowedEmails || []).filter((person) => person.role === "child" && person.childId === child.id);
  const phones = (vm.codeMembers || []).filter((device) => device.role !== "parent" && device.childId === child.id);
  const ways = addWays(vm);
  const way = ways.includes(vm.addWay) ? vm.addWay : null;
  const intro = {
    email: `${name} logger inn med sin egen e-post eller Google. KryssAv sender ingen e-post, så du deler invitasjonen selv etterpå.`,
    number: `Trykk «Jeg er barn» og «Vis et tall» på telefonen til ${name}. Skriv tallet her.`,
    code: `Koden skrives inn på telefonen til ${name}. Den gjelder i 15 minutter og kan brukes én gang.`,
  }[way];
  const form = {
    email: `
      <form class="stack" data-form="add-email">
        <input type="hidden" name="role" value="child">
        <input type="hidden" name="childId" value="${e(child.id)}">
        <input type="hidden" name="displayName" value="${e(name.slice(0, LIMITS.accountNameChars))}">
        <label class="field"><span>E-posten til ${e(name)}</span><input name="email" type="email" required autocomplete="off" spellcheck="false" placeholder="navn@eksempel.no"></label>
        <button class="ghost" type="submit">Legg til</button>
      </form>`,
    number: `
      <form class="stack" data-form="pair-phone">
        <input type="hidden" name="childId" value="${e(child.id)}">
        <label class="field"><span>Tallet på telefonen til ${e(name)}</span><input name="number" required inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="123 456"></label>
        <button class="ghost" type="submit">Koble til</button>
      </form>`,
    code: `
      <form class="stack" data-form="make-code">
        <input type="hidden" name="who" value="${e(child.id)}">
        <button class="ghost" type="submit">Lag en kode for ${e(name)}</button>
      </form>`,
  }[way] || "";
  const box = { email: inviteBox(vm), number: pairedBox(vm), code: joinCodeBox(vm) }[way] || "";
  return `
    <section class="card stack child-phone" id="child-phone" data-notes="child-phone">
      ${helpTitle(fresh ? `Skal ${name} ha appen på sin egen telefon?` : `Telefonen til ${name}`, "barnetelefon", vm)}
      ${helpBox("barnetelefon", vm, [
        `Med appen på sin egen telefon huker ${name} av oppgavene selv. ${name} ser bare sine egne oppgaver og penger.`,
        `E-post: ${name} logger inn med sin egen e-post eller Google, og svarer ja på invitasjonen.`,
        vm.codeLogin ? `Tall: for et barn uten e-post. Telefonen til ${name} viser et tall, og du skriver det her. Tallet gjelder i 10 minutter.` : "",
        `Kode: du lager en kode som skrives inn på telefonen til ${name}. Den gjelder i 15 minutter og kan brukes én gang.`,
      ])}
      ${emails.map((person) => `<div class="row"><span>Med e-post<br><span class="tiny">${e(person.email)}</span></span><span class="row-actions"><button class="tiny-btn" type="button" data-action="share-invite" data-email="${e(person.email)}" aria-label="Del invitasjonen til ${e(person.email)}">Del</button><button class="tiny-btn" type="button" data-action="delete-email" data-email="${e(person.email)}" aria-label="Fjern ${e(person.email)}">Fjern</button></span></div>`).join("")}
      ${phones.map((device) => `<div class="row"><span>Med kode eller tall<br><span class="tiny">Med siden ${e(formatDate(device.since))}</span></span><button class="tiny-btn" type="button" data-action="remove-code-member" data-user="${e(device.userId)}" data-name="${e(name)}">Fjern</button></div>`).join("")}
      ${emails.length || phones.length ? "" : `<p class="tiny">Ingen telefon er koblet til ${e(name)} ennå.</p>`}
      <p class="tiny" id="child-way">Hvordan skal ${e(name)} logge inn?</p>
      <div class="way-choice" role="group" aria-labelledby="child-way">
        ${ways.map((item) => `<button class="ghost" type="button" data-action="add-way" data-way="${item}" aria-pressed="${item === way ? "true" : "false"}">${ADD_WAY_LABELS[item]}</button>`).join("")}
      </div>
      ${intro ? `<p class="tiny${way === "number" ? " pair-help" : ""}">${e(intro)}</p>` : ""}
      ${form}
      ${placedNotes(vm, "child-phone")}
      ${box}
      ${fresh && !way ? `<button class="text-btn" type="button" data-action="close-screen">Senere</button>` : ""}
    </section>`;
}

// Pause eller ferieuke for et barn (F-01). Forelderen velger første og siste uke blant ukene barnet er hos
// dere, fra uken som pågår. Eget skjema, så pausen kan endres uten å lagre resten av barnet.
function pauseCard(child, vm) {
  const weeks = pauseWeeks(child, vm.today, 26);
  if (!weeks.length) return "";
  const pause = pauseOf(child, vm.today);
  const from = weeks.some((week) => week.start === pause?.from) ? pause.from : weeks[0].start;
  const until = weeks.some((week) => week.end === pause?.until) ? pause.until : weeks[0].end;
  // Bare datoen, så valget får plass på en smal telefon: første dag i uken under Fra, siste dag under Til.
  const option = (value, selected) => `<option value="${e(value)}" ${value === selected ? "selected" : ""}>${e(formatShortDate(value))}</option>`;
  return childSection("pause", "Pause", pauseLine(child, vm.today) || "Ingen pause", `
    <form class="stack" data-form="save-pause" data-id="${e(child.id)}">
      ${helpTitle("Pause", "pause", vm)}
      ${helpBox("pause", vm, [
        "En uke på pause har ingen oppgaver og ingen påminnelse. Den verken teller eller bryter ukerekken.",
        "Settes pausen midt i en uke, forsvinner det barnet ikke har huket av. Det som er huket av, sendt inn eller godkjent, blir.",
        "Ekstra oppgaver dere har sagt ja til, venter til neste uke uten pause.",
      ])}
      <p class="tiny" id="pause-now">${e(pauseLine(child, vm.today) ? `${pauseLine(child, vm.today)}.` : `${child.name} har ingen pause. Velg ukene ${child.name} er hos dere, men har fri.`)}</p>
      <div class="field-pair">
        <label class="field"><span>Fra</span><select name="pauseFrom" aria-describedby="pause-now">${weeks.map((week) => option(week.start, from)).join("")}</select></label>
        <label class="field"><span>Til og med</span><select name="pauseUntil" aria-describedby="pause-now">${weeks.map((week) => option(week.end, until)).join("")}</select></label>
      </div>
      <button class="ghost" type="submit">${pause ? "Lagre pausen" : "Sett på pause"}</button>
      ${pause ? `<button class="text-btn" type="button" data-action="end-pause" data-id="${e(child.id)}">${pause.now ? "Avslutt pausen nå" : "Ta bort pausen"}</button>` : ""}
    </form>`);
}

// Sletter barnet med alt som er barnets. Det siste barnet slettes sammen med hele familien.
function deleteChildCard(child, vm) {
  if ((vm.children || []).length < 2) {
    return `<p class="tiny">Det siste barnet kan ikke slettes alene. Hele familien slettes under Mer → Konto og personvern.</p>`;
  }
  return `
    <details class="card advanced">
      <summary>Slett ${e(child.name)}</summary>
      <p class="tiny">Ukene, pengene, forslagene, sparemålene, kontoene og oppgavene bare ${e(child.name)} har, slettes for godt. Felles oppgaver blir. Telefonen laster ned alt familien har før slettingen, så du har en kopi.</p>
      <button class="ghost danger" type="button" data-action="delete-child" data-id="${e(child.id)}">Slett ${e(child.name)} for godt</button>
    </details>`;
}

// Anbud fra barna (fra 1.24.1): tre knapper, Godta forslag, Foreslå pris og Avslå. Feltene vises først når forelderen
// trykker Foreslå pris eller Avslå (vm.missionReply), så ett anbud ikke fyller skjermen. Knappene er lyse, så de
// ikke konkurrerer med «Godkjenn N oppgaver» for uken.
function offerCards(vm, proposed) {
  const { state } = vm;
  if (!proposed.length) return "";
  return `
    <h2 class="section-title" id="review-offers" tabindex="-1">Forslag til ekstraoppgaver</h2>
    ${proposed.map((mission) => {
      const name = childName(state, mission.childId);
      const reply = vm.missionReply?.id === mission.id ? vm.missionReply : null;
      const id = e(mission.id);
      const answer = reply?.kind === "counter" ? `
        <label class="field"><span>Ny pris i kroner</span><input name="offer" inputmode="numeric" required value="${e(reply.offer || "")}" placeholder="For eksempel ${e(String(Math.max(1, Math.round(mission.priceKr / 2))))}"></label>
        <label class="field"><span>Beskjed til ${e(name)} (valgfritt)</span><textarea name="note" rows="2" maxlength="500">${e(reply.note || "")}</textarea></label>
        <div class="answer-actions">
          <button class="ghost" type="button" data-action="counter-mission" data-id="${id}">Send ny pris</button>
          <button class="text-btn" type="button" data-action="mission-reply-cancel" data-id="${id}">Avbryt</button>
        </div>`
        : reply?.kind === "reject" ? `
        <label class="field"><span>Hvorfor sier du nei? ${e(name)} får beskjeden.</span><textarea name="note" rows="2" maxlength="500" required>${e(reply.note || "")}</textarea></label>
        <div class="answer-actions">
          <button class="ghost danger" type="button" data-action="reject-mission" data-id="${id}">Send avslag</button>
          <button class="text-btn" type="button" data-action="mission-reply-cancel" data-id="${id}">Avbryt</button>
        </div>`
        : `
        <div class="answer-actions">
          <button class="ghost" type="button" data-action="approve-mission" data-id="${id}">Godta forslag · ${e(formatKr(mission.priceKr))}</button>
          <button class="ghost" type="button" data-action="mission-reply" data-kind="counter" data-id="${id}">Foreslå pris</button>
          <button class="ghost" type="button" data-action="mission-reply" data-kind="reject" data-id="${id}">Avslå</button>
        </div>`;
      return `
      <form class="card stack mission" data-form="mission-answer" data-id="${id}">
        <div class="row"><h3>${e(mission.title)}</h3><span class="price">${e(formatKr(mission.priceKr))}</span></div>
        <p class="tiny">Forslag fra ${e(name)}${mission.createdAt ? ` · ${e(formatDate(String(mission.createdAt).slice(0, 10)))}` : ""}</p>
        ${mission.problem ? `<p><strong>Problemet:</strong> ${e(mission.problem)}</p>` : ""}
        <p><strong>Løsningen:</strong> ${e(mission.solution)}</p>
        ${reply ? "" : '<p class="tiny">Du avtaler oppgaven og prisen nå. Du godkjenner arbeidet når det er gjort.</p>'}
        ${answer}
      </form>`;
    }).join("")}`;
}

// Motbud som venter på barnet og godkjente oppdrag som kan avlyses. Står nederst, for de krever ingenting nå.
function missionStatus(vm) {
  const { state } = vm;
  const many = (vm.children || []).length > 1;
  const all = missionsFor(state).slice().reverse();
  const countered = all.filter((mission) => mission.status === "countered");
  const active = all.filter((mission) => ["waiting", "open"].includes(missionStage(state, mission)));
  const name = (mission) => childName(state, mission.childId);
  return `
    ${countered.length ? `<section class="card"><h3>Venter på svar fra barnet</h3>${countered.map((mission) => `
      <p class="status-line"><span>${many ? `${e(name(mission))}: ` : ""}${e(mission.title)}</span><span>${e(formatKr(mission.offerKr))} (ba om ${e(formatKr(mission.priceKr))})</span></p>`).join("")}</section>` : ""}
    ${active.length ? `<section class="card"><h3>Avtalte ekstraoppgaver</h3>${active.map((mission) => `
      <div class="status-line"><span>${many ? `${e(name(mission))}: ` : ""}${e(mission.title)} · ${e(formatKr(mission.amountKr))}<br><span class="tiny">${missionStage(state, mission) === "open" ? "I listen denne uken" : "Kommer i neste uke"}</span></span>
        <button class="tiny-btn" type="button" data-action="cancel-mission" data-id="${e(mission.id)}">Avlys</button></div>`).join("")}</section>` : ""}
  `;
}

// Alt som venter, er godkjent som standard. Det som må gjøres på nytt, sendes tilbake på raden.
// Vis innsendte uker først, så forslag og til slutt avtalte ekstraoppgaver.
function approveTab(vm) {
  const groups = new Map();
  for (const item of vm.state.instances) {
    if (item.status !== "pending") continue;
    if (!groups.has(item.periodId)) groups.set(item.periodId, []);
    groups.get(item.periodId).push(item);
  }
  const proposed = missionsFor(vm.state).filter(mission => mission.status === "proposed").reverse();
  const offers = offerCards(vm, proposed);
  const recent = vm.notice && vm.state.payouts.find(p => !p.paid && `betaling-${p.id}` === vm.paymentTarget);
  const link = recent ? `<button class="text-btn" type="button" data-action="tab" data-tab="penger" data-child="${e(recent.childId)}" data-to="betaling-${e(recent.id)}">Se utbetaling til ${e(childName(vm.state, recent.childId))} · ${e(formatKr(recent.amountKr))} ›</button>` : "";
  const weeks = weekApprovals(vm, groups);
  const checked = vm.state.instances.filter((item) => weekItemStatus(item) === "checked").length;
  const empty = weeks || offers ? "" : `<section class="card"><h3>Godkjenning</h3><p>Ingen oppgaver til godkjenning.</p>
    ${checked ? `<p class="tiny">${checked} ${checked === 1 ? "oppgave er huket av, men ikke sendt inn." : "oppgaver er huket av, men ikke sendt inn."}</p>` : ""}</section>`;
  const count = [...groups.values()].reduce((sum, items) => sum + items.length, 0);
  const shortcuts = weeks && offers ? `
    <nav class="review-links" aria-label="Gå til vurdering">
      <button type="button" class="ghost" data-action="review-jump" data-to="review-tasks">Oppgaver (${count})</button>
      <button type="button" class="ghost" data-action="review-jump" data-to="review-offers">Forslag (${proposed.length})</button>
    </nav>
    <h2 class="section-title" id="review-tasks" tabindex="-1">Oppgaver til godkjenning</h2>` : "";
  return link + empty + shortcuts + weeks + offers + missionStatus(vm);
}

function weekApprovals(vm, groups) {
  const many = (vm.children || []).length > 1;
  const adults = adultsOf(vm.state);
  return [...groups.entries()]
    .map(([periodId, items]) => ({ periodId, items, period: vm.state.periods[periodId] }))
    .filter((group) => group.period)
    .sort((a, b) => a.period.start.localeCompare(b.period.start))
    .map(({ periodId, items, period }) => {
      const over = vm.today > period.end;
      const child = planFor(vm.state, period);
      const range = formatRange(period.start, period.end);
      const preview = approvalPreview(vm.state, periodId);
      const peers = periodItems(vm, periodId);
      const payer = payerName(preview.payer, adults);
      return `
      <form class="card stack approve" data-form="approve" data-period="${e(periodId)}" id="vurder-${e(periodId)}" tabindex="-1">
        <h3>${many ? `${e(child.name)} · ${e(range)}` : e(range)}</h3>
        <p class="tiny">Godkjenningen gjelder alle oppgavene i listen. ${over ? "Velg «Avvis» for oppgaver som ikke skal betales." : "Velg «Send tilbake» hvis noe må gjøres på nytt."}</p>
        <ul class="approve-list">
          ${items.map((item) => approveRow(item, peers, vm, periodId, over)).join("")}
        </ul>
        <label class="field"><span>Takk til ${e(child.name)} (valgfritt)</span><textarea name="thanks" rows="2" maxlength="${THANKS_MAX}" placeholder="Takk for at du tok badet så grundig!"></textarea></label>
        <div class="approval-total">
          ${moneyRows([["Oppgaver", preview.choreKr], ...(preview.bonusKr ? [["Bonus", preview.bonusKr]] : []), ["Ved godkjenning", preview.amountKr]])}
          <p class="tiny">${e(payer)} betaler ${e(child.name)} etter godkjenning.</p>
        </div>
        <button class="primary" type="submit">Godkjenn ${preview.count} ${preview.count === 1 ? "oppgave" : "oppgaver"}</button>
      </form>`;
    }).join("");
}

function approveRow(item, peers, vm, periodId, over) {
  const title = occurrenceLabel(item, peers, vm.state.chores);
  const criteria = item.doneCriteria || [];
  const sub = [
    formatKr(item.amountKr),
    item.missionId ? "Ekstraoppgave" : "",
    criteria.length ? `${(item.criteriaDone || []).length} av ${criteria.length} punkter` : "",
  ].filter(Boolean).join(" · ");
  const verb = over ? "Avvis" : "Send tilbake";
  return `
    <li class="approve-row">
      <div class="approve-main">
        <span class="chore-icon small" aria-hidden="true">${e(instanceIcon(vm.state, item))}</span>
        <span class="row-text"><span class="row-title">${e(title)}</span><span class="row-sub">${e(sub)}</span></span>
      </div>
      <details class="back">
        <summary>${verb}</summary>
        <label class="field"><span>${over ? "Hvorfor ble oppgaven avvist?" : "Hva må gjøres på nytt?"}</span><textarea name="note-${e(item.id)}" rows="2" placeholder="Speilet er ikke klart."></textarea></label>
        <button class="ghost danger" type="button" data-action="send-back-one" data-id="${e(item.id)}" data-period="${e(periodId)}">${verb} «${e(title)}»</button>
      </details>
    </li>`;
}

function moneyPicker(vm) {
  const totals = new Map();
  let total = 0;
  for (const p of vm.state.payouts) {
    if (p.paid) continue;
    totals.set(p.childId, (totals.get(p.childId) || 0) + p.amountKr);
    total += p.amountKr;
  }
  const choice = (name, id, amount, active) => `
    <button type="button" class="kid-card" data-action="tab" data-tab="penger" ${id ? `data-child="${e(id)}"` : 'data-to="a-betale"'} aria-pressed="${!!active}">
      <strong>${e(name)}</strong><span class="tiny">${e(formatKr(amount))}</span>
    </button>`;
  return `<nav class="kid-cards money-picker" aria-label="Velg barn">
    ${choice("Alle", null, total, vm.allPayments)}
    ${vm.children.map(c => choice(c.name, c.id, totals.get(c.id) || 0, !vm.allPayments && c.id === vm.child.id)).join("")}
  </nav>`;
}

function payoutDetails(payout) {
  const lines = (payout.detail || []).map(line => `${e(line.title)} ${e(formatKr(line.amountKr))}`);
  return lines.length ? `<p class="tiny">${lines.join(" · ")}</p>` : "";
}

function toPay(vm, unpaid) {
  const adults = adultsOf(vm.state);
  if (!unpaid.length) return "";
  const selected = unpaid.findIndex(p => `betaling-${p.id}` === vm.paymentTarget);
  if (selected > 0) unpaid.unshift(...unpaid.splice(selected, 1));
  return `
    <h2 class="section-title" id="a-betale" tabindex="-1">${vm.allPayments && vm.children.length > 1 ? "Til utbetaling for alle" : "Til utbetaling"}</h2>
    ${unpaid.map((payout) => {
      const period = vm.state.periods[payout.periodId];
      const who = childName(vm.state, payout.childId);
      const range = period ? formatRange(period.start, period.end) : "";
      const label = [who, formatKr(payout.amountKr), range].filter(Boolean).join(", ");
      const days = unpaidDays(payout, vm.today);
      const late = days !== null && days >= PAY_LATE_DAYS ? `<span class="pill coral">${e(unpaidLabel(days))}</span>` : "";
      return `
      <article class="card pay-row" id="betaling-${e(payout.id)}" tabindex="-1" aria-label="${e(label)}"${selected >= 0 && unpaid[0] === payout ? ' aria-current="true"' : ""}>
        <div class="row"><strong>${e(who)} · ${e(formatKr(payout.amountKr))}</strong>${late}</div>
        <p class="tiny">${e(payerName(payout.payer, adults))} betaler${range ? ` · ${e(range)}` : ""}${payout.bonusKr ? ` · med bonus ${e(formatKr(payout.bonusKr))}` : ""}</p>
        ${payout.detail?.length ? `<details><summary>Se oppgaver</summary>${payoutDetails(payout)}</details>` : ""}
        <div class="pay-actions">
          <button class="primary" type="button" data-action="open-vipps" data-amount="${e(payout.amountKr)}" data-id="${e(payout.id)}" aria-label="Åpne Vipps og kopier beløp for ${e(label)}">Åpne Vipps</button>
          <button class="ghost" type="button" data-action="copy-amount" data-amount="${e(payout.amountKr)}" data-id="${e(payout.id)}" aria-label="Kopier beløp for ${e(label)}">Kopier beløp</button>
          <button class="ghost" type="button" data-action="mark-paid" data-id="${e(payout.id)}" aria-label="Marker som betalt for ${e(label)}">Marker som betalt</button>
        </div>
      </article>`;
    }).join("")}`;
}

// Så mange uker og betalte utbetalinger vises før «Vis eldre». Etter tre år var fanen Uker 160 kB HTML,
// og hele appen tegnes på nytt ved hvert trykk (PERF-10, fra 1.20.0).
export const HISTORY_SHOWN = 12;

function showOlder(vm, list) {
  return !!vm.showOlder?.has?.(list);
}

function olderButton(list, hidden, label) {
  if (hidden <= 0) return "";
  return `<button class="ghost" type="button" data-action="show-older" data-list="${list}">${label} (${hidden})</button>`;
}

function moneyTab(vm) {
  const child = vm.child;
  if (!child) return `<section class="card"><h3>Penger</h3><p>Legg til et barn under Mer → Familien → Barn først.</p></section>`;
  if (vm.allPayments && vm.children.length > 1) {
    const unpaid = vm.state.payouts.filter(p => !p.paid).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return toPay(vm, unpaid) || `<section class="card"><h2 id="a-betale" tabindex="-1">Alt er betalt</h2><p>Velg et barn for å se lommebok og historikk.</p></section>`;
  }
  const wallet = walletFor(vm.state, child.id, vm.today);
  const unpaid = wallet.payouts.filter(p => !p.paid);
  const paid = wallet.payouts.filter(p => p.paid);
  const payouts = showOlder(vm, "payouts") ? paid : paid.slice(0, HISTORY_SHOWN);
  return `
    ${toPay(vm, unpaid)}
    ${walletCard(wallet, vm)}
    ${goalSummary(vm.state, child)}
    ${paid.length ? `<h2 class="section-title">Tidligere utbetalinger</h2>` : ""}
    ${payouts.map((payout, index) => {
      const period = vm.state.periods[payout.periodId];
      const start = index === HISTORY_SHOWN ? ` tabindex="-1" data-older-start="payouts"` : "";
      return `
        <article class="card"${start}>
          <div class="row"><strong>${e(formatKr(payout.amountKr))}</strong><span class="pill green">Betalt</span></div>
          <p class="tiny">${period ? e(formatRange(period.start, period.end)) + " · " : ""}${e(payerName(payout.payer, adultsOf(vm.state)))} har betalt${payout.bonusKr ? ` · inkludert bonus ${e(formatKr(payout.bonusKr))}` : ""}</p>
          ${payoutDetails(payout)}
        </article>`;
    }).join("")}
    ${wallet.payouts.length ? "" : `<p class="help">Ingen utbetalinger ennå.</p>`}
    ${olderButton("payouts", paid.length - payouts.length, "Vis eldre utbetalinger")}
  `;
}

function weekPayments(vm, period, child, adults) {
  const plan = payerFor(period, child, adults);
  const payouts = vm.state.payouts.filter(p => p.periodId === period.id);
  return payouts.map(p => `<div class="week-payment">
    <p class="tiny">${e(formatKr(p.amountKr))} · ${e(payerName(p.payer, adults))} ${p.paid ? "har betalt" : "skal betale"}</p>
    ${!p.paid ? `<button class="text-btn" type="button" data-action="tab" data-tab="penger" data-child="${e(child.id)}" data-to="betaling-${e(p.id)}">Se utbetaling på ${e(formatKr(p.amountKr))} ›</button>` : ""}
    ${!p.paid && p.payer !== plan ? `<button class="text-btn" type="button" data-action="apply-payer" data-id="${e(p.id)}">Bytt betaler til ${e(payerName(plan, adults))} for ${e(formatKr(p.amountKr))}</button>` : ""}
  </div>`).join("");
}

function weekControls(vm, period, child, adults, current = false) {
  return `
      ${weekPayments(vm, period, child, adults)}
      <label class="field week-payer"><span>Betaler ved ny godkjenning</span>
        <select data-action="payer" data-period="${e(period.id)}"${current ? ' id="current-payer"' : ""}>
          <option value="" ${period.payerOverride ? "" : "selected"}>Standard (${e(payerName(payerFor({ ...period, payerOverride: null }, child, adults), adults))})</option>
          ${adults.map((adult) => `<option value="${e(adult.id)}" ${period.payerOverride === adult.id ? "selected" : ""}>${e(adult.name)}</option>`).join("")}
        </select>
      </label>
      <p class="tiny">Valget gjelder bare denne uken. Godkjente beløp beholder betaleren. Du kan bytte betaler for beløp som ikke er betalt ennå.</p>
  `;
}

function weeksTab(vm) {
  const child = vm.child;
  if (!child) return `<section class="card"><h3>Uker</h3><p>Legg til et barn under Mer → Familien → Barn først.</p></section>`;
  const current = periodForDate(vm.today, child);
  const weeks = periodSummaries(vm.state, vm.today, child.id).filter(row => row.period.start <= vm.today);
  const now = weeks.find(row => row.period.id === current?.id);
  const all = weeks.filter(row => row !== now);
  const rows = showOlder(vm, "weeks") ? all : all.slice(0, HISTORY_SHOWN);
  const adults = adultsOf(vm.state);
  const itemStatus = (item) => item.status === "taken"
    ? `Tatt av ${childName(vm.state, item.takenBy) || "et søsken"}`
    : WEEK_STATUS[weekItemStatus(item)] || item.status;
  const statusRows = (instances) => instances.map((item) => `<p class="status-line"><span>${e(occurrenceLabel(item, instances, vm.state.chores))}</span><span class="status-kr">${e(itemStatus(item))} · ${e(formatKr(item.amountKr))}</span></p>`).join("");
  const present = weekOverview(vm) + (now ? `<section class="card history current-payment">
    <details><summary>Betaling denne uken<span class="row-sub">${e(weekLine(vm.state, now.period, now.instances, now.status))}</span></summary>
    ${statusRows(now.instances.filter(item => item.status === "taken"))}
    ${weekControls(vm, now.period, child, adults, true)}</details></section>` : "");
  if (!all.length) return present || '<section class="card"><h3>Uker</h3><p>Ingen uker ennå.</p></section>';
  return `${present}<section class="card history"><h3>Tidligere uker</h3>${rows.map(({ period, instances, status }, index) => `
    <details>
      <summary${showOlder(vm, "weeks") && index === HISTORY_SHOWN ? ` data-older-start="weeks"` : ""}><span class="week-range">${e(formatRange(period.start, period.end))}</span><span class="row-sub">${e(weekLine(vm.state, period, instances, status))}</span></summary>
      ${statusRows(instances)}
      ${weekControls(vm, period, child, adults)}
    </details>
  `).join("")}${olderButton("weeks", all.length - rows.length, "Vis eldre uker")}</section>`;
}

// Linjen under datoene for en uke (fra 1.28.0): statusen, og så hva som står i listen under, med tall.
// «Delvis» blir for eksempel «Delvis · 3 godkjent, 2 ikke gjort · 150 kr». Beløpet er utbetalingen for
// uken, med bonus, og står bare når uken er godkjent. Oppgaver et søsken tok, telles ikke.
const WEEK_COUNTS = [["approved", "godkjent", "godkjent"], ["pending", "til godkjenning", "til godkjenning"], ["missed", "ikke gjort", "ikke gjort"], ["checked", "huket av", "huket av"], ["left", "gjenstår", "gjenstår"]];

export function weekLine(state, period, instances, status) {
  const counts = WEEK_COUNTS.map(([key, one, many]) => {
    const count = instances.filter((item) => weekItemStatus(item) === key).length;
    return count ? `${count} ${count === 1 ? one : many}` : "";
  }).filter(Boolean);
  const { missing } = taskProgress(instances, period);
  if (missing) counts.push(`${missing} ikke valgt`);
  const approvedKr = (state.payouts || []).filter((payout) => payout.periodId === period.id).reduce((sum, payout) => sum + payout.amountKr, 0);
  return [STATUS[status] || status, counts.join(", "), approvedKr ? `${formatKr(approvedKr)} godkjent` : ""].filter(Boolean).join(" · ");
}

// Mer har Familien, Varsler og Konto og personvern. null i ui.morePage viser menyen.
export const MORE_PAGES = ["familien", "varsler", "konto"];

function settingsTab(vm) {
  const page = MORE_PAGES.includes(vm.morePage) ? vm.morePage : null;
  if (!page) return moreMenu(vm);
  const body = page === "familien" ? familyPage(vm) : page === "varsler" ? notifyPage(vm) : accountPage(vm);
  return `
    <div class="more-page" data-page="${page}">
      <button class="text-btn" type="button" data-action="more-back">Tilbake til Mer</button>
      ${body}
    </div>`;
}

// Menyen: én rad per side, med det viktigste fra siden under navnet, så forelderen vet hva som står der.
function feedbackCard(vm) {
  if (vm.mode !== "cloud" || vm.preview) return "";
  const child = vm.role === "child";
  return `<details class="card settings feedback">
    <summary>${child ? "Hva synes du om KryssAv?" : "Gi tilbakemelding"}</summary>
    <form class="stack" data-form="feedback">
      <p class="tiny">${child ? "Nils som lager KryssAv får meldingen. Ikke skriv navn, koder eller andre private ting." : "Meldingen går til Nils som lager KryssAv. Unngå navn, koder og andre private opplysninger."}</p>
      <label class="field"><span>Hva gjelder det?</span>
        <select name="topic" required>
          <option value="">Velg det som passer</option>
          <option value="bug">Noe fungerer ikke</option>
          <option value="idea">Jeg har et forslag</option>
          <option value="like">Noe jeg liker</option>
          <option value="other">Annet</option>
        </select>
      </label>
      <label class="field"><span>${child ? "Hva vil du fortelle?" : "Fortell oss mer"}</span>
        <textarea name="message" rows="4" required maxlength="1500" autocomplete="off"></textarea>
      </label>
      ${!child && vm.email ? `<label class="checkline"><input type="checkbox" name="reply"> Jeg ønsker svar på innloggingsadressen min</label>` : ""}
      <p class="tiny">Vi får også vite at du er ${child ? "barn" : "forelder"}, hvilken side du er på, tidspunkt, appversjon, type enhet og nettleser. <a href="./personvern.html" target="_blank" rel="noopener">Personvern</a></p>
      <button class="primary" type="submit">Send tilbakemelding</button>
      <p class="tiny" role="status" tabindex="-1"></p>
    </form>
  </details>`;
}

function moreMenu(vm) {
  const adults = adultsOf(vm.state);
  const children = vm.children || [];
  const rows = [
    ["familien", "Familien", `${vm.state.familyName || "Uten navn"} · ${adults.length === 1 ? "1 forelder" : `${adults.length} foreldre`} · ${children.length} barn`],
    ["varsler", "Varsler", pushStatusLine(vm.push?.offer || "local")],
    ["konto", "Konto og personvern", vm.mode === "cloud" ? "Personvern, last ned og slett" : "Prøvemodus. Lagres bare her."],
  ];
  return `
    ${familySwitcher(vm)}
    <nav class="card more-menu" aria-label="Mer">
      <h3>Mer</h3>
      ${rows.map(([id, title, sub]) => `
        <button class="edit-main" type="button" data-action="more-page" data-page="${id}">
          <span class="row-text"><span class="edit-title">${e(title)}</span><span class="row-sub">${e(sub)}</span></span><span class="chevron" aria-hidden="true">›</span>
        </button>`).join("")}
    </nav>
    ${feedbackCard(vm)}
    ${vm.mode === "cloud" ? `<section class="card stack">${accountLine(vm)}<button class="ghost" type="button" data-action="logout">Logg ut</button></section>` : ""}
    ${installBlock(vm, true)}
  `;
}

function parentAccounts(vm) {
  const emails = (vm.state.allowedEmails || []).filter((person) => person.role === "parent").map((person) => ({
    key: `email:${person.email.toLowerCase()}`,
    label: person.email,
    person,
    access: sameEmail(person.email, vm.email) || vm.parentEmails?.includes(person.email.toLowerCase())
      ? "Har tilgang" : vm.parentEmails ? "Invitert" : "Tilgang ukjent",
  }));
  const codes = (vm.codeMembers || []).filter((device) => device.role === "parent").map((device) => ({
    key: `code:${device.userId}`,
    label: `Kodekonto fra ${formatDate(device.since)} · ${device.userId.slice(-6)}`,
    device,
    access: "Har tilgang",
  }));
  return [...emails, ...codes];
}

function parentAccessActions(account, vm) {
  if (account.device) return `<button class="text-btn" type="button" data-action="remove-code-member" data-user="${e(account.device.userId)}" data-name="forelderen med kode">Fjern tilgang</button>`;
  const { email, displayName } = account.person;
  if (sameEmail(email, vm.email)) return "";
  const pending = account.access === "Invitert";
  const action = pending ? "Trekk tilbake invitasjon" : "Fjern tilgang";
  if (!pending && account.access !== "Har tilgang") return "";
  return `${pending ? `<button class="text-btn" type="button" data-action="share-invite" data-email="${e(email)}">Del invitasjon</button>` : ""}
    <button class="text-btn" type="button" data-action="delete-email" data-email="${e(email)}" data-pending="${pending}" aria-label="${action} for ${e(displayName || email)}">${action}</button>`;
}

function familyRow(action, id, name, lines) {
  return `<button class="edit-main family-row" type="button" data-action="${action}" data-id="${e(id)}">
    <span class="row-text"><span class="edit-title">${e(name)}</span>
    ${lines.filter(Boolean).map(line => `<span class="row-sub">${e(line)}</span>`).join("")}</span>
    <span class="chevron" aria-hidden="true">›</span></button>`;
}

function familyPayers(vm, child) {
  const current = periodForDate(vm.today, child);
  if (!current || weekPaused(vm.state, child, current)) return [];
  const period = vm.state.periods[current.id] || current;
  const payouts = vm.state.payouts.filter(p => p.periodId === current.id);
  const payers = payouts.map(p => p.payer);
  if (!period.closed || !payers.length || vm.state.instances.some(i => i.periodId === current.id && i.status === "pending"))
    payers.push(payerFor(period, child, adultsOf(vm.state)));
  return [...new Set(payers)];
}

function parentPayment(vm, adult) {
  const names = vm.children.filter(child => familyPayers(vm, child).includes(adult.id)).map(child => child.name);
  return names.length ? `Betaler for ${listNames(names)} denne uken` : "Betaler ikke denne uken";
}

function parentEditor(vm) {
  const adult = adultsOf(vm.state).find(a => a.id === vm.screen.id);
  const back = '<button class="text-btn" type="button" data-action="close-screen">Tilbake til Familien</button>';
  if (!adult) return back;
  const accounts = vm.mode === "cloud" ? parentAccounts(vm) : [];
  const account = accounts.find(a => a.key === adult.accountRef);
  const available = accounts.filter(a => !adultsOf(vm.state).some(other => other.accountRef === a.key) && a.access === "Har tilgang");
  const plan = vm.children.filter(c => selectedPayers(c, adultsOf(vm.state)).some(a => a.id === adult.id));
  return `${back}
    <form class="card stack" data-form="save-settings" data-page="foreldre">
      <h3>${e(adult.name)}</h3>
      <label class="field"><span>Navn</span><input name="adultName-${e(adult.id)}" required maxlength="40" value="${e(adult.name)}"></label>
      ${!account && available.length ? `<label class="field"><span>Har forelderen allerede tilgang?</span>
        <select name="adultAccount-${e(adult.id)}"><option value="">Velg eksisterende konto</option>
        ${available.map(a => `<option value="${e(a.key)}">${e(a.label)}</option>`).join("")}</select></label>` : ""}
      <button class="primary" type="submit">Lagre navn${!account && available.length ? " og konto" : ""}</button>
    </form>
    <section class="card stack"><h3>Betalingsansvar</h3><p>${e(parentPayment(vm, adult))}</p>
      ${plan.map(c => familyRow("edit-child", c.id, c.name, [c.payerMode.startsWith("alternate_") ? "Etter tur" : "Fast betaler"])).join("")}
      <p class="tiny">Velg hvem som betaler i innstillingene for hvert barn.</p></section>
    ${vm.mode === "cloud" ? `<section class="card stack"><h3>App-tilgang</h3>
      ${account ? `<p>${e(account.access)} · ${e(account.label)}</p>${parentAccessActions(account, vm)}
        ${inviteBox(vm)}` : `<p>Ingen konto koblet til. Eksisterende betalingsavtaler beholdes.</p>
        ${parentInvitation(vm, adult)}`}</section>` : ""}
    ${!account && adultsOf(vm.state).length > 1 ? `<button type="button" class="text-btn" data-action="remove-adult" data-id="${e(adult.id)}">Fjern ${e(adult.name)} fra betalingsoppsettet</button>` : ""}`;
}

function familyPage(vm) {
  const adults = adultsOf(vm.state);
  const cloud = vm.mode === "cloud";
  const accounts = cloud ? parentAccounts(vm) : [];
  const unlinked = accounts.filter(a => !adults.some(adult => adult.accountRef === a.key));
  const pending = unlinked.filter(a => a.access === "Invitert");
  const existing = unlinked.filter(a => a.access !== "Invitert");
  const adding = cloud && vm.inviteAdultId === "new";
  return `
    <h3>Familien</h3>
    ${childrenPage(vm)}
    <section class="card stack">
      <h3>Foreldre</h3>
      ${adults.map(adult => {
        const account = accounts.find(a => a.key === adult.accountRef);
        const me = account?.person && sameEmail(account.label, vm.email);
        const status = !cloud ? "" : !account ? "Ingen konto koblet til" :
          account.access === "Invitert" ? "Venter på svar" : account.access;
        return familyRow("edit-parent", adult.id, adult.name + (me ? " · Deg" : ""),
          [parentPayment(vm, adult), [status, account?.label].filter(Boolean).join(" · ")]);
      }).join("")}
      ${pending.map(a => `<div class="stack pending-parent">
        <strong>${e(a.person.displayName || a.label)} · Venter på svar</strong>
        <span class="tiny">${e(a.label)}</span>${parentAccessActions(a, vm)}</div>`).join("")}
      ${existing.length ? `<h4>Foreldrekontoer uten kobling</h4>
        <p class="tiny">Åpne riktig forelder ovenfor for å koble kontoen til en eksisterende betalingsavtale.</p>
        ${existing.map(a => `<div class="stack"><span>${e(a.label)} · ${e(a.access)}</span>
          ${a.person && a.access === "Har tilgang" && adults.length < MAX_ADULTS ? `<form class="stack" data-form="existing-parent">
            <input type="hidden" name="email" value="${e(a.label)}">
            <label class="field"><span>Navn hvis dette er en annen forelder</span><input name="displayName" required maxlength="40"></label>
            <button class="ghost" type="submit">Opprett egen foreldrerad</button></form>` : ""}
          ${parentAccessActions(a, vm)}</div>`).join("")}` : ""}
      ${cloud && !adding && adults.length + pending.length >= MAX_ADULTS ? `<p class="tiny">Familien kan ha høyst ${MAX_ADULTS} foreldre, inkludert ventende invitasjoner.</p>` : ""}
      ${cloud && !adding && adults.length + pending.length < MAX_ADULTS ? `<button class="ghost" type="button" data-action="invite-parent">Inviter forelder</button>` : ""}
      ${adding ? parentInvitation(vm) : ""}
      ${inviteBox(vm)}
    </section>
    <section class="card stack"><h3>Felles innstillinger</h3>
      <details><summary>${e(vm.state.familyName)} · Automatisk innsending ${vm.state.settings.autoSubmit ? "på" : "av"}</summary>
      <form class="stack" data-form="save-settings" data-page="familien">
        <label class="field"><span>Familienavn</span><input name="familyName" required maxlength="60" value="${e(vm.state.familyName || "")}"></label>
        <label class="checkline"><input name="autoSubmit" type="checkbox" aria-describedby="auto-submit-help" ${vm.state.settings.autoSubmit ? "checked" : ""}> Send det som er huket av til godkjenning ved ukeslutt</label>
        <p class="tiny" id="auto-submit-help">Når dette er av, må barnet sende inn selv. En uke som ikke sendes inn, gir 0 kr.</p>
        <button class="primary" type="submit">Lagre felles innstillinger</button>
      </form></details>
    </section>`;
}

function childFamilyRow(vm, child) {
  const payer = listNames(familyPayers(vm, child).map(id => payerName(id, adultsOf(vm.state))));
  const bonus = child.bonusAmount > 0 && child.bonusChores > 0
    ? `Bonus ${formatKr(child.bonusAmount)} ved ${child.bonusChores} godkjente` : "Bonus av";
  const payment = payer ? `${payer} betaler denne uken`
    : `Neste uke starter ${formatShortDate(nextPeriodStart(vm.today, child))}`;
  const access = childAccess(vm, child);
  const pause = pauseLine(child, vm.today);
  const schedule = childSchedule(child);
  return familyRow("edit-child", child.id, child.name, [schedule, pause, payer || !pause ? payment : "",
    [bonus, vm.mode === "cloud" && access].filter(Boolean).join(" · ")]);
}

function childrenPage(vm) {
  const children = vm.children || [];
  const unlinked = (vm.state.allowedEmails || []).filter((person) => person.role === "child" && !children.some((child) => child.id === person.childId));
  return `
    <section class="card">
      ${helpTitle("Barn", "barna", vm)}
      ${helpBox("barna", vm, [
        "Hvert barn har egen ukeplan, bonus, betaler og påminnelse. Barna ser bare sine egne oppgaver og penger.",
        vm.mode === "cloud" ? `Trykk på et barn for å koble til telefonen til barnet, med e-post${vm.codeLogin ? ", et tall" : ""} eller en kode.` : "",
      ])}
      ${children.length ? "" : `<p>Ingen barn ennå.</p>`}
      ${children.map(child => childFamilyRow(vm, child)).join("")}
      <button class="ghost" type="button" data-action="new-child">Legg til barn</button>
      ${unlinked.length ? `<h4>Barnekontoer uten kobling</h4>${unlinked.map((person) => `<div class="row"><span>${e(person.email)}</span><button class="text-btn" type="button" data-action="delete-email" data-email="${e(person.email)}">Fjern tilgang</button></div>`).join("")}` : ""}
    </section>`;
}

// Varsler på telefonen (fra 1.30.0). Hver voksen slår på varsler på sin egen telefon. Fra 1.31.0 kan barna
// også slå på varsler, under Meg og Innstillinger. vm.push.offer kommer fra pushOffer i js/logic.js.
// Fra 1.32.0 kommer påminnelsen til barna og påminnelsen om ukelønn som ikke er betalt, også som varsler.
const PUSH_TEXT = {
  local: "Varsler på telefonen virker bare når du er logget inn.",
  setup: "Varsler er ikke satt opp for denne appen ennå. Den som drifter appen, legger inn nøkkelen i js/config.js.",
  install: "På iPhone og iPad virker varsler bare når KryssAv ligger på Hjem-skjermen. Trykk Del og «Legg til på Hjem-skjerm». Åpne appen derfra og kom tilbake hit.",
  unsupported: "Denne nettleseren kan ikke vise varsler fra KryssAv. Prøv Chrome, Edge, Firefox eller Safari. På iPhone trengs iOS 16.4 eller nyere.",
  denied: "Telefonen har sagt nei til varsler fra KryssAv. Slå dem på for KryssAv i innstillingene på telefonen, og kom tilbake hit.",
  off: "Varsler er av på denne telefonen.",
  on: "Varsler er på for denne telefonen.",
};

export function pushStatusLine(offer) {
  if (offer === "on") return "På for denne telefonen";
  if (offer === "off") return "Av på denne telefonen";
  if (offer === "local") return "Bare når du er logget inn";
  if (offer === "setup") return "Ikke satt opp ennå";
  return "Ikke på denne telefonen";
}

// Det barnet og de voksne får varsel om. Står både i «?» og over knappen når varsler er av.
const PUSH_ABOUT = {
  parent: "Du får varsel når et barn sender inn uken, foreslår en ekstraoppgave eller svarer på en ny pris, og når en ukelønn ikke er betalt dagen etter.",
  child: "Du får en påminnelse når du har noe igjen i uken. Du får også varsel når uken er godkjent, når en oppgave må gjøres på nytt, og når en voksen svarer på en ekstra oppgave du har foreslått.",
};

function pushSection(vm) {
  const offer = vm.push?.offer || "local";
  const child = vm.role !== "parent";
  const about = child ? PUSH_ABOUT.child : PUSH_ABOUT.parent;
  const stateText = child && offer === "setup" ? "Varsler er ikke satt opp for KryssAv ennå." : PUSH_TEXT[offer] || PUSH_TEXT.local;
  const help = child
    ? [
      `${about} Trykker du på varselet, åpnes appen der det gjelder.`,
      "En beskjed eller takk fra de voksne står ikke i varselet. Du leser den i appen.",
      "Logger du ut, slås varsler av på telefonen.",
    ]
    : [
      `${about} Trykker du på varselet, åpnes Godkjenn.`,
      "Varselet sier hvem det gjelder og hva som venter. Apple, Google, Mozilla eller Microsoft leverer det kryptert, så de kan ikke lese det.",
      "Hver voksen slår på varsler på sin egen telefon. Barna kan slå på sine egne under Meg og Innstillinger. Logger du ut, slås varsler av på telefonen.",
    ];
  const busy = vm.busy ? " disabled" : "";
  const buttons = offer === "off"
    ? `<button class="primary" type="button" data-action="push-on"${busy}>Slå på varsler på denne telefonen</button>`
    : offer === "on"
      ? `<button class="ghost" type="button" data-action="push-test"${busy}>Send testvarsel</button>
        <button class="text-btn" type="button" data-action="push-off"${busy}>Slå av på denne telefonen</button>`
      : "";
  return `
    <section class="card stack" data-push-card>
      ${helpTitle("Varsler på telefonen", "varsler", vm)}
      ${helpBox("varsler", vm, help)}
      <p class="push-state" data-push="${e(offer)}">${e(stateText)}</p>
      ${offer === "off" ? `<p class="tiny">${e(about)}</p>` : ""}
      ${buttons}
    </section>`;
}

function notifyPage(vm) {
  const settings = vm.state.settings;
  // Når påminnelsen kjørte sist (OPS-03). Bare foreldrene får tidspunktet, og bare med Supabase.
  const reminderRan = formatMoment(vm.reminderRanAt);
  return `
    ${pushSection(vm)}
    <form class="card stack" data-form="save-settings" data-page="varsler">
      <h3>Påminnelse</h3>
      <p class="tiny">Barna får påminnelsen som varsel på sin egen telefon når de har slått på varsler. Den kommer på dagen og klokkeslettet under, og på siste dag i uken, hvis noe ikke er sendt inn. Velg Mer → Familien → Barn og åpne barnet for å endre tidspunktet for bare det barnet.</p>
      <p class="tiny">Er en ukelønn ikke markert som betalt dagen etter, får de voksne med varsler på en påminnelse på klokkeslettet under.</p>
      ${reminderRan ? `<p class="tiny">Påminnelsen kjørte sist ${e(reminderRan)}.</p>` : ""}
      <label class="field"><span>Standard påminnelse</span>
        <span class="add-row">
          <select name="reminderWeekday" aria-label="Dag">${dayOptions(settings.reminderWeekday)}</select>
          <select name="reminderHour" aria-label="Klokkeslett">${hourOptions(settings.reminderHour)}</select>
        </span>
      </label>
      <button class="primary" type="submit">Lagre påminnelsen</button>
    </form>`;
}

// Måtene å legge til en person på (fra 1.27.0): e-post, tallet på telefonen til et barn (bare med codeLogin) og en
// kode. ui.addWay velger skjemaet under Familien → Barn eller Familien → Foreldre.
export const ADD_WAYS = ["email", "number", "code"];
const ADD_WAY_LABELS = { email: "Inviter med e-post", number: "Skriv inn tall fra barnets telefon", code: "Lag en engangskode" };

function addWays(vm) {
  return vm.codeLogin ? ADD_WAYS : ADD_WAYS.filter((way) => way !== "number");
}

// En voksen legges til med e-post eller kode. Tallet er bare for et barn (offer_pairing trenger barnet).
const ACCOUNT_WAYS = ["email", "code"];

function parentInvitation(vm, adult = null) {
  const way = !adult && vm.addWay === "code" ? "code" : "email";
  return `<section class="stack" id="parent-invitation">
    <h3>${adult ? `Inviter ${e(adult.name)}` : "Inviter forelder"}</h3>
    <p class="tiny">Forelderen får tilgang til alle barna, oppgavene og pengene når invitasjonen godtas. Betalingsavtalene beholdes.</p>
    ${adult ? "" : `<div class="way-choice" role="group" aria-label="Hvordan vil du invitere?">
      ${ACCOUNT_WAYS.map(item => `<button class="ghost" type="button" data-action="add-way" data-way="${item}" aria-pressed="${item === way}">${ADD_WAY_LABELS[item]}</button>`).join("")}
    </div>`}
    ${way === "email" ? `<form class="stack" data-form="add-email">
      <input type="hidden" name="role" value="parent">
      ${adult ? `<input type="hidden" name="adultId" value="${e(adult.id)}">` : `<label class="field"><span>Navn</span><input name="displayName" maxlength="40" required></label>`}
      <label class="field"><span>E-post</span><input name="email" type="email" required maxlength="254" autocomplete="off" spellcheck="false"></label>
      <p class="tiny">Del invitasjonen selv etterpå. Forelderen må logge inn med denne e-postadressen.</p>
      <button class="primary" type="submit">Lag invitasjon</button>
    </form>` : `<p class="tiny">Koden kan brukes én gang innen fem minutter. Forelderen må logge inn med sin egen bekreftede e-postadresse. Du kan endre navnet etterpå.</p>
      <form class="stack" data-form="make-code">
        <input type="hidden" name="who" value="parent">
        <button class="ghost" type="submit">Lag foreldrekode</button>
      </form>${joinCodeBox(vm)}
      <button class="text-btn" type="button" data-action="refresh-family-accounts">Oppdater kontolisten</button>`}
    ${adult ? "" : '<button type="button" class="text-btn" data-action="cancel-parent">Avbryt</button>'}
  </section>`;
}

function accountPage(vm) {
  return `
    <section class="card">
      <h3>Konto og personvern</h3>
      ${accountLine(vm)}
      <button class="text-btn" type="button" data-action="more-page" data-page="familien">Administrer tilganger under Familien</button>
      <h4>Personvern</h4>
      <p class="tiny">Appen har ingen reklame og ingen analyseverktøy. Dataene lagres i Supabase, i Irland (EU). Skriften og Supabase-biblioteket ligger sammen med appen på GitHub Pages. Når sjekken mot roboter er på, ser Cloudflare Turnstile innloggingen.</p>
      ${privacyDetails(vm)}
      <p class="tiny"><a class="tap-link" href="./personvern.html">Les hele personvernerklæringen</a></p>
      <h4>Last ned</h4>
      <p class="tiny">${vm.mode === "cloud" ? "Du trenger nett for å laste ned hele historikken (JSON)." : "Du kan laste ned alt du har lagt inn her."} Filen har navn, e-poster og beløp, så legg den et trygt sted.</p>
      <div class="pay-actions">
        <button class="ghost" type="button" data-action="export-data">Alt (JSON)</button>
        <button class="ghost" type="button" data-action="export-payouts">Utbetalinger (CSV)</button>
      </div>
      ${vm.mode === "cloud" ? deleteFamilyBox(vm) : ""}
    </section>
    ${joinOtherFamily(vm)}
    ${vm.mode === "cloud" && vm.openFamilies && !vm.anonymous ? `
      <details class="card advanced join">
        <summary>Opprett en ny familie</summary>
        ${createFamilyForm()}
      </details>` : ""}`;
}

// Sletter hele familien. Navnet må skrives, så ingen gjør det ved et uhell. En forelder kan angre i sju dager.
function deleteFamilyBox(vm) {
  const name = vm.state.familyName || "";
  return `
    <details class="advanced">
      <summary>Slett hele familien</summary>
      <p class="tiny">Ingen kommer inn i familien lenger, og kodene slettes. En forelder i familien kan angre i sju dager. Så slettes alt for godt: barna, de voksne, oppgavene, ukene, pengene, forslagene, sparemålene og kontoene. Telefonen laster ned alt familien har før slettingen, så du har en kopi.</p>
      <form class="stack" data-form="delete-family">
        <label class="field"><span>Skriv «${e(name)}» for å slette familien</span><input name="confirm" required autocomplete="off" spellcheck="false"></label>
        <button class="ghost danger" type="submit">Slett familien</button>
      </form>
    </details>`;
}

// Hva appen lagrer, for foreldrene. Listen må endres når appen lagrer noe nytt.
function privacyDetails(vm) {
  const home = homeName(vm.state);
  return `
    <details class="privacy">
      <summary>Hva appen lagrer</summary>
      <ul>
        <li>Frivillige tilbakemeldinger til KryssAv lagres separat i inntil 90 dager. Kun foreldre som ber om svar deler innloggingsadressen sin.</li>
        <li>Familiens navn og de voksnes navn.</li>
        <li>E-postadressene i familielisten, og hvem som er forelder og barn. Supabase lagrer også e-posten til den som logger inn.</li>
        <li>For telefoner som logget inn med kode: en konto uten e-post, hvilket barn den er, og når den ble med. Kodene lagres bare som en hash, sammen med hvem som laget og brukte dem, og ryddes bort når de er over et døgn gamle. Det samme gjelder feil forsøk på å bruke en kode eller et tall. Et tall for å koble til en telefon lagres også bare som en hash, og slettes når telefonen har svart, eller når det har gått ut.</li>
        <li>For hvert barn: navnet, hvilke uker barnet er hos ${e(home)}, hvilke uker barnet har pause, bonusen, hvem som betaler, tiden for påminnelsen og hvilke dager den ble sendt.</li>
        <li>Oppgavene og pliktene, med beløp, forklaringer og bilder.</li>
        <li>For hver uke: hva barnet har huket av, når uken ble sendt inn, beskjeder og hva som ble godkjent.</li>
        <li>Forslagene barna har sendt, og svarene.</li>
        <li>Sparemålene barna har laget: navnet, beløpet og når målet ble satt og avsluttet.</li>
        <li>Utbetalingene, med takken og om de er betalt, og når de voksne fikk påminnelse om dem.</li>
        <li>For voksne og barn som har slått på varsler: adressen telefonen får varsler på, og nøklene som krypterer dem. Den slettes når varsler slås av, ved utlogging, og når telefonen ikke tar imot varsler lenger.</li>
      </ul>
      <p class="tiny">Alt ligger i Supabase. Søsken ser ikke hverandres oppgaver, penger, forslag eller sparemål. Kontoer og barn administreres under Familien, og hele familien nederst her.</p>
    </details>`;
}

// For barnet på Meg: hva appen vet, med enkle ord.
function aboutMe(vm) {
  const home = homeName(vm.state);
  return `
    <details class="card privacy">
      <summary>Dette vet appen om meg</summary>
      <ul>
        <li>Hvis du skriver til KryssAv, lagres meldingen i opptil 90 dager. Vi legger ikke ved navnet ditt eller e-posten din.</li>
        <li>Navnet ditt, og e-posten du logger inn med hvis du har en.</li>
        <li>Hvilke uker du er hos ${e(home)}.</li>
        <li>Oppgavene dine, hva du har huket av, og beskjedene du har fått.</li>
        <li>De ekstra oppgavene du har foreslått.</li>
        <li>Sparemålet ditt, og de du har hatt før.</li>
        <li>Navnet og personligheten til fuglen, plaggene du har valgt og om du har dempet reaksjonene.</li>
        <li>Pengene du har tjent, og takken du har fått.</li>
        <li>Har du slått på varsler: adressen telefonen din får varsler på. Den slettes når du slår av varsler eller logger ut.</li>
      </ul>
      <p class="tiny">De voksne i familien kan se alt dette. Søsknene dine kan ikke se oppgavene, pengene, de ekstra oppgavene eller sparemålet ditt. Vil du at noe skal slettes, spør en voksen. <a href="./personvern.html">Personvern</a> · <a href="mailto:hei@kryssav.no?subject=KryssAv">Kontakt oss</a></p>
    </details>`;
}

// «Nils», «Nils og Fugl», «Nils, Mamma og Fugl».
function listNames(names) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} og ${names[names.length - 1]}`;
}
