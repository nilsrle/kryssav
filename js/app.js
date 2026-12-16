import { birdTricks } from "./bird.js";
import {
  addDays,
  birdAwards,
  wardrobeProgress,
  newGarments,
  birdReaction, BIRD_PERSONALITIES, personalityId,
  streakInfo,
  taskProgress,
  birdClothes,
  GARMENTS, BIRD_GOALS,
  SLOTS,
  validWardrobe, CHRISTMAS, isFavorite,
  diffDays,
  answerOffer,
  approveMission,
  approvePending,
  cancelMission,
  childById,
  counterMission,
  childrenOf,
  adultById,
  adultsOf,
  LIMITS,
  deleteChoreRow,
  choreCopies,
  deleteDuty,
  dutyDone,
  markPaid,
  materialize,
  occurrenceLabel,
  copyRows,
  moveRow,
  stepMoves,
  instanceSort,
  osloToday,
  payerName,
  formatRange,
  payerFor,
  nextPeriodStart,
  pausedOn,
  payerOrder,
  MAX_ADULTS,
  periodForDate,
  pickChore,
  removeAdult,
  removeChild,
  planFor,
  endGoal,
  proposeMission,
  setGoal,
  validateGoal,
  rejectMission,
  reorderChore,
  reorderDuty,
  reorderInstances,
  sendBack,
  setChildReminder,
  setPayerOverride,
  submitWeek,
  toggleCriterion,
  toggleDuty,
  toggleInstance,
  unpickChore,
  updateFamily,
  updateSettings,
  upsertChild,
  setPause,
  formatShortDate,
  upsertChore,
  saveChoreRow,
  parseTimes,
  saveChoices,
  guessIcon,
  parseAmountKr,
  MAX_TIMES,
  upsertDuty,
  validateMission,
  withdrawMission,
  formatKr,
  installDevice,
  pushOffer,
  vapidKeyBytes,
} from "./logic.js";
import { authNeedsReload, changeFromPayload, createInstaller, createReloadQueue } from "./live.js";
import { ADD_WAYS, MORE_PAGES, inviteMessage, planText, createAppView, renderFramed, resendLabel } from "./render.js";
import { emailFromRow, exportFamily, payoutsCsv, stateFromTables } from "./map.js";
import {
  OUTDATED_DATABASE,
  createClient,
  familyRole,
  isConfigured,
  loadLocal,
  loadTables,
  readMembership,
  sameData,
  refreshRows,
  childCheck,
  applySaved,
  selectAll,
  CLOUD_TABLES,
  missingChoreAmount,
  outdatedDatabase,
  approveCloud,
  sendBackCloud,
  codeLoginError,
  sendCodeError,
  verifyCodeError,
  databaseWarning,
  missingFunction,
  OUTDATED_CODES,
  OUTDATED_PAIRING,
  PAIRING_KEY,
  PAIRING_POLL_MS,
  readPairing,
  reminderWarning,
  schemaInfo,
  redirectUrl,
  readPendingLogin,
  resendWait,
  saveCloud,
  saveLocal,
} from "./storage.js";

const root = document.querySelector("#app");
const appView = createAppView(root);
const ui = {
  dressing: null,
  tab: null,
  screen: null,
  notice: "",
  dbWarning: "",
  // Når påminnelsen kjørte sist (OPS-03). Bare foreldrene ser det.
  reminderRanAt: null,
  error: "",
  celebrate: null,
  preview: false,
  previewFrom: null,
  // Oppgaven barnet har åpnet i listen, med punktene og «Slik gjør du det».
  expandedId: null,
  // Barnet flytter oppgavene opp og ned.
  reorder: false,
  // Forklaringene bak «?» som er åpne.
  helpOpen: new Set(),
  // «Innstillinger» nederst på barnets Meg er åpen (1.23.0). Huskes, så den står åpen når siden tegnes på nytt.
  settingsOpen: false,
  // Skjemaet «Foreslå en ekstra oppgave» er åpnet med «Foreslå noe nytt» (1.23.3).
  missionFormOpen: false,
  // Anbudet forelderen svarer på med Motbud eller Avslå, med det som er skrevet: { id, kind, offer, note } (1.24.1).
  missionReply: null,
  // Siden under Mer som er åpen: "familien", "varsler" eller "konto". null er menyen (1.26.0).
  morePage: null,
  paymentTarget: null,
  allPayments: false,
  // Invitasjoner ligger under Familien. Bare barn kan kobles til med tall.
  addWay: null,
  // Stedet der neste feil eller beskjed skal stå, i stedet for øverst, for eksempel "reminder" (1.23.1).
  // Nullstilles ved hvert trykk og hver innsending, så en senere beskjed aldri havner på feil sted.
  notePlace: null,
  // Listene der forelderen har bedt om å se de eldre ukene og utbetalingene (PERF-10).
  showOlder: new Set(),
  // Varsler er på for denne telefonen: nettleseren har et abonnement som er lagret for kontoen (1.30.0).
  pushOn: false,
  roleLocal: localStorage.getItem("kryssav-rolle") || "child",
  // Barnet forelderen ser på, eller barnet som prøves i prøvemodus.
  childId: localStorage.getItem("kryssav-barn") || null,
  busy: false,
  authView: "loading",
  email: "",
  memberName: "",
  // Steget på innloggingen (1.21.0): start, adult, code eller child. pendingEmail og codeSentAt gjelder
  // koden som er sendt på e-post.
  loginStep: "start",
  childLogin: false,
  pendingEmail: "",
  codeSentAt: 0,
  // Det barnet har skrevet i et forslag til oppdrag, så teksten ikke forsvinner hvis sendingen feiler.
  missionDraft: null,
  // Innlogget med kode, uten e-post (Anonymous Sign-Ins i Supabase).
  anonymous: false,
  // Om appen tar imot nye familier (app_settings), og for hvilken innlogging det ble lest.
  openFamilies: false,
  settingsUser: null,
  // Familiene kontoen er med i, når den er med i flere: [{ id, name, role }].
  families: [],
  // Koden forelderen nettopp laget, og telefonene som logget inn med kode.
  joinCode: null,
  codeMembers: [],
  childAccounts: null, parentEmails: null,
  inviteAdultId: null,
  // E-posten forelderen nettopp la inn. Da vises «Del invitasjonen» under skjemaet (1.22.0).
  invite: null,
  // Paringstall (1.22.0). På telefonen til barnet: { number, expiresAt, until, status, familyName,
  // childName, parentName }, der status er waiting, offered eller expired. Hos forelderen som skrev
  // tallet: { childName, count }, til telefonen er med.
  pairing: null,
  paired: null,
  // Familier som har invitert e-posten, men som kontoen ikke har sagt ja til (SEC-06).
  invites: [],
  // Familier kontoen var forelder i, som er slettet de siste sju dagene og kan hentes tilbake (1.12.0).
  deletedFamilies: [],
};

let state = null;
let client = null;
let mode = "local";
// Medlemskapet i familien som er åpen. En konto kan være med i flere familier.
let member = null;
const FAMILY_KEY = "kryssav-familie";
// Det telefonen husker om familien etter en innlogging. Det fjernes ved utlogging, så den neste som logger
// inn på telefonen, ikke får den forrige familien, det forrige barnet eller hvilke utbetalinger som er sett
// (CODE-04). Prøvedataene (LOCAL_KEY) og valget i prøvemodus («kryssav-rolle») er ikke familiens og blir stående.
// E-posten det er sendt en kode til (PENDING_KEY), glemmes også, både ved innlogging og utlogging.
const PENDING_KEY = "kryssav-innlogging";
const SIGNED_IN_KEYS = [FAMILY_KEY, "kryssav-barn", "kryssav-sett-utbetaling", PENDING_KEY, PAIRING_KEY];

// Kun veiledning. Etter Google-omdirigering og på velkomsten skal barnet fortsatt se barnets valg.
// Rettigheter og rolle kommer alltid fra Supabase.
const CHILD_LOGIN_KEY = "kryssav-innlogging-barn";
function setChildLogin(child) {
  ui.childLogin = child;
  try {
    if (child) sessionStorage.setItem(CHILD_LOGIN_KEY, "1");
    else sessionStorage.removeItem(CHILD_LOGIN_KEY);
  } catch {
    // Nettleseren kan nekte lagring. Valget virker fortsatt på denne siden.
  }
}

function forgetSignedIn() {
  setChildLogin(false);
  for (const key of SIGNED_IN_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Nettleseren kan nekte. Da blir verdien stående, som før.
    }
  }
  ui.dressing = null;
  ui.childId = null;
  ui.missionDraft = null;
  ui.tab = null;
  ui.preview = false;
  ui.paymentTarget = null;
  ui.showOlder.clear();
}

// Koden som er sendt på e-post, så steget med koden er der etter en omstart (se readPendingLogin).
function rememberPending(email, sentAt) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ email, sentAt, childLogin: ui.childLogin }));
  } catch {
    // Nettleseren kan nekte. Da starter innloggingen forfra etter en omstart, som før.
  }
}

function forgetPending() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // Se rememberPending.
  }
}

function restorePending() {
  let raw = null;
  try {
    raw = localStorage.getItem(PENDING_KEY);
  } catch {
    return;
  }
  const pending = readPendingLogin(raw, Date.now());
  if (pending) {
    setChildLogin(!!pending.childLogin);
    Object.assign(ui, { loginStep: "code", pendingEmail: pending.email, codeSentAt: pending.sentAt });
  } else {
    if (raw !== null) forgetPending();
    try {
      ui.childLogin = sessionStorage.getItem(CHILD_LOGIN_KEY) === "1";
    } catch {
      // Ingen lagret veiledning.
    }
  }
}

// Innloggingen er ferdig, eller avbrutt med «Logg ut». Neste gang starter den på forsiden.
function resetLogin() {
  forgetPending();
  Object.assign(ui, { loginStep: "start", pendingEmail: "", codeSentAt: 0 });
}
let session = null;
let quietUntil = 0;
// Familien lastes ikke på nytt mens appen lagrer, rett etter en lagring (quietUntil), mens et skjema
// er åpent, eller når noe er skrevet uten å være sendt. Da venter innlastingen her til det er trygt,
// i stedet for å bli forkastet (FUGL-04). Flere hendelser blir én innlasting. Se js/live.js.
const reloads = createReloadQueue({
  blocked: () => ui.busy || Date.now() < quietUntil || !!ui.screen || typing() || unsavedInput(),
  currentFamily: () => familyId(),
  // Fra 1.20.0 (PERF-08): en hendelse fra sanntid laster bare radene den gjelder. Medlemskapet, versjonen
  // og kontoene med kode lastes bare ved innlogging, når appen kommer tilbake fra bakgrunnen og når dagen er ny.
  reload: (work) => (work.session ? queueRefresh() : queueData(work)),
});
let celebrateTimer = null;
let baseline = null;
let bootstrapping = false;
let refreshLock = Promise.resolve();
const installer = createInstaller();
// Dagen listen sist ble lastet fra databasen. En ny dag lastes på nytt, så en ny uke ikke bare finnes på denne skjermen.
let loadedDay = null;
let dayReloadAfter = 0;

function today() {
  const host = location.hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    const date = new URLSearchParams(location.search).get("dato");
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  }
  return osloToday();
}

function role() {
  if (mode === "local") return ui.roleLocal;
  return member?.role || null;
}

function familyId() {
  return member?.family_id || null;
}

// Radene fra databasen for familien som er åpen, slik de ble lest sist (fra 1.20.0, PERF-08). En hendelse
// fra sanntid oppdaterer bare radene den gjelder her, og state lages på nytt fra dem.
let cloudTables = null;

// Leser familien som er åpen på nytt. Med names bare de tabellene, for eksempel etter en handling hos
// barnet, som bare endrer ukene, oppgavene, pliktene, oppdragene og sparemålene.
async function reloadCloud(names = null) {
  const family = familyId();
  if (!names || !cloudTables || cloudTables.family?.id !== family) {
    cloudTables = await loadTables(client, family);
    return stateFromTables(cloudTables);
  }
  const results = await Promise.all(names.map((table) => selectAll(client, table, CLOUD_TABLES[table].order, family)));
  const next = { ...cloudTables };
  results.forEach((result, index) => {
    // Som i loadTables: mangler sparemålene (databasen er eldre enn 1.8.0), virker resten.
    if (result.error && names[index] === "goals" && outdatedDatabase(result.error)) result = { data: [], error: null };
    if (result.error) throw result.error;
    next[CLOUD_TABLES[names[index]].key] = result.data;
  });
  cloudTables = next;
  return stateFromTables(cloudTables);
}

// Det barnet kan endre med child_action, og det en vurdering endrer.
const CHILD_TABLES = ["chore_instances", "periods", "duty_checks", "missions", "goals"];
const REVIEW_TABLES = ["chore_instances", "periods", "payouts", "missions", "goals"];

// Familien som var åpen sist på denne enheten, ellers den første.
function pickMembership(rows) {
  const saved = localStorage.getItem(FAMILY_KEY);
  return rows.find((row) => row.family_id === saved) || rows[0] || null;
}

// Barnekontoen er alltid sitt eget barn. Ellers barnet som er valgt, eller det første.
function activeChild() {
  if (!state) return null;
  if (mode === "cloud" && role() === "child") return childById(state, member?.childId) || null;
  return childById(state, ui.childId) || childrenOf(state)[0] || null;
}

// Bare i minnet. Et annet barn, en annen familie og forhåndsvisning skal aldri få utkastet.
function childDraftOwner() {
  const child = activeChild();
  return role() === "child" && child && !ui.preview && ui.authView === "app"
    ? JSON.stringify([session?.user.id, familyId(), child.id]) : null;
}

function rememberMission(input) {
  const owner = childDraftOwner();
  ui.missionDraft = owner && Object.values(input).some(Boolean) ? { owner, input } : null;
}

function viewModel() {
  const device = installDevice(navigator.userAgent, navigator.maxTouchPoints || 0);
  if (ui.dressing && (ui.tab !== "meg" || ui.dressing.owner !== childDraftOwner())) ui.dressing = null;
  if (ui.missionDraft && ui.missionDraft.owner !== childDraftOwner()) ui.missionDraft = null;
  return {
    mode,
    role: role(),
    today: today(),
    state,
    child: activeChild(),
    dressing: ui.dressing,
    children: state ? childrenOf(state) : [],
    tab: ui.tab || (role() === "parent" ? "oversikt" : "oppgaver"),
    screen: ui.screen,
    notice: ui.notice,
    error: ui.error,
    dbWarning: mode === "cloud" && role() === "parent" ? ui.dbWarning || "" : "",
    reminderRanAt: mode === "cloud" && role() === "parent" ? ui.reminderRanAt : null,
    celebrate: ui.celebrate,
    preview: ui.preview,
    expandedId: ui.expandedId,
    reorder: ui.reorder,
    helpOpen: ui.helpOpen,
    settingsOpen: ui.settingsOpen,
    notePlace: ui.notePlace,
    missionFormOpen: ui.missionFormOpen,
    missionReply: ui.missionReply,
    morePage: ui.morePage,
    paymentTarget: ui.paymentTarget,
    allPayments: ui.allPayments,
    addWay: ui.addWay,
    showOlder: ui.showOlder,
    authView: ui.authView,
    email: ui.email,
    memberName: ui.memberName,
    loginStep: ui.loginStep,
    childLogin: ui.childLogin,
    pendingEmail: ui.pendingEmail,
    resendIn: resendWait(ui.codeSentAt, Date.now()),
    busy: ui.busy,
    missionDraft: ui.missionDraft?.input || null,
    codeLogin: window.KRYSSAV_CONFIG?.codeLogin === true,
    anonymous: ui.anonymous,
    openFamilies: ui.openFamilies,
    families: ui.families,
    familyId: familyId(),
    joinCode: ui.joinCode,
    invite: ui.invite,
    pairing: ui.pairing,
    paired: ui.paired,
    canShare: typeof navigator.share === "function",
    appUrl: mode === "cloud" ? redirectUrl() : "",
    codeMembers: ui.codeMembers,
    childAccounts: ui.childAccounts,
    parentEmails: ui.parentEmails,
    inviteAdultId: ui.inviteAdultId,
    invites: ui.invites,
    deletedFamilies: ui.deletedFamilies,
    install: {
      standalone: standalone(),
      ...installer.snapshot(),
      device,
      apple: device === "ios",
    },
    push: {
      offer: pushOffer({
        cloud: mode === "cloud",
        configured: !!pushKey(),
        supported: pushSupported(),
        apple: device === "ios",
        standalone: standalone(),
        permission: pushPermission(),
        subscribed: ui.pushOn,
      }),
    },
  };
}

function standalone() {
  return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}

// Varsler på telefonen (fra 1.30.0). Se docs/arkitektur.md under «Varsler på telefonen».
// Den offentlige nøkkelen står i js/config.js. Uten den er varsler ikke satt opp, og appen spør ikke etter dem.
// Kontoen som slo på varsler på denne telefonen, huskes, så en annen konto ikke arver varslene.
const PUSH_KEY = "kryssav-varsler";
const PUSH_WAIT_MS = 5000;
// Det barnet gjør som gir de voksne et varsel. Databasen legger varselet i kø, og appen ber Supabase sende.
// Det de voksne gjør som gir barnet et varsel (fra 1.31.0), sender kickParentPush etter at det er lagret.
const PUSH_ACTIONS = new Set(["submit_week", "propose_mission", "answer_offer"]);
let pushRegistration = null;

function pushKey() {
  return vapidKeyBytes(window.KRYSSAV_CONFIG?.vapidPublicKey);
}

function pushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function pushPermission() {
  return "Notification" in window ? Notification.permission : "default";
}

// Venter høyst PUSH_WAIT_MS. Svarer ikke telefonen, blir svaret fallback.
function withTimeout(promise, fallback = null) {
  let timer;
  const wait = new Promise((resolve) => {
    timer = setTimeout(() => resolve(fallback), PUSH_WAIT_MS);
  });
  return Promise.race([Promise.resolve(promise).catch(() => fallback), wait]).finally(() => clearTimeout(timer));
}

// Abonnementet telefonen har nå, eller null. getRegistration svarer med en gang, også uten service worker.
async function localPushSubscription() {
  if (!pushSupported()) return null;
  const registration = pushRegistration || await withTimeout(navigator.serviceWorker.getRegistration());
  if (!registration?.pushManager) return null;
  return withTimeout(registration.pushManager.getSubscription());
}

// Nøklene skal være base64url uten = på slutten, slik databasen sjekker dem.
function base64url(value) {
  return String(value || "").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function savePushSubscription(subscription) {
  const json = subscription.toJSON();
  return client.rpc("save_push_subscription", {
    p_endpoint: json.endpoint || subscription.endpoint,
    p_p256dh: base64url(json.keys?.p256dh),
    p_auth: base64url(json.keys?.auth),
  });
}

function sameKey(subscription, key) {
  const used = subscription.options?.applicationServerKey;
  if (!used) return true;
  const bytes = new Uint8Array(used);
  return bytes.length === key.length && bytes.every((byte, index) => byte === key[index]);
}

function setPushOn(on) {
  if (ui.pushOn === on) return;
  ui.pushOn = on;
  if (ui.authView === "app" && state && !ui.busy) appView.updatePush(viewModel());
}

// Ved oppstart: står varsler på for kontoen som er logget inn, lagres abonnementet på nytt. Telefonen kan ha
// byttet adresse, og databasen glemmer telefonen etter en dag uten familie. Et abonnement fra en annen konto,
// eller med en gammel nøkkel, slås av. Da må den voksne trykke på knappen igjen.
async function syncPush() {
  const key = pushKey();
  if (mode !== "cloud" || !session || !key || !pushSupported()) return setPushOn(false);
  const user = session.user.id;
  const subscription = await localPushSubscription();
  if (!session || session.user.id !== user) return;
  if (!subscription) {
    localStorage.removeItem(PUSH_KEY);
    return setPushOn(false);
  }
  if (localStorage.getItem(PUSH_KEY) !== user || !sameKey(subscription, key)) {
    // Ny nøkkel for samme konto: databasen glemmer telefonen også. En annen kontos telefon kan bare tjenesten fjerne.
    if (localStorage.getItem(PUSH_KEY) === user) await withTimeout(client.rpc("forget_push_subscription", { p_endpoint: subscription.endpoint }));
    await withTimeout(subscription.unsubscribe());
    localStorage.removeItem(PUSH_KEY);
    return setPushOn(false);
  }
  if (pushPermission() !== "granted") return setPushOn(false);
  setPushOn(true);
  try {
    await savePushSubscription(subscription);
  } catch {
    // Neste oppstart prøver igjen.
  }
}

function pushError(error) {
  const name = error?.name || "";
  if (pushPermission() === "denied") return "";
  if (name === "NotAllowedError") return "Varsler ble ikke slått på. Trykk på knappen igjen og velg Tillat.";
  if (name === "AbortError" || name === "NetworkError") return "Fikk ikke kontakt med tjenesten for varsler på telefonen. Prøv igjen om litt.";
  if (error && missingFunction(error)) return OUTDATED_DATABASE;
  if (error?.code || error?.details !== undefined) return sentence(error.message);
  return error?.message ? sentence(error.message) : "Kunne ikke slå på varsler.";
}

// Slår på varsler på denne telefonen. subscribe kommer før alt annet som venter, fordi Safari bare spør om
// lov rett etter et trykk. Telefonen spør om lov selv.
async function enablePush() {
  const key = pushKey();
  if (ui.busy || mode !== "cloud" || !session || !key || !pushSupported()) return;
  ui.busy = true;
  Object.assign(ui, { error: "", notice: "" });
  render();
  let subscription = null;
  try {
    const registration = pushRegistration || await withTimeout(navigator.serviceWorker.ready);
    if (!registration) throw new Error("Appen er ikke klar for varsler ennå. Last inn siden på nytt og prøv igjen.");
    try {
      subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    } catch (error) {
      if (error?.name !== "InvalidStateError") throw error;
      // Telefonen har et abonnement med en annen nøkkel. Det fjernes, og appen prøver igjen.
      const old = await registration.pushManager.getSubscription();
      if (old) await old.unsubscribe();
      subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    const { error } = await savePushSubscription(subscription);
    if (error) throw error;
    localStorage.setItem(PUSH_KEY, session.user.id);
    ui.pushOn = true;
    ui.notice = "Varsler er på for denne telefonen. Trykk «Send testvarsel» for å prøve.";
  } catch (error) {
    if (subscription) await withTimeout(subscription.unsubscribe());
    ui.pushOn = false;
    ui.error = pushError(error);
  } finally {
    ui.busy = false;
    render();
  }
}

// Slår av varsler på denne telefonen: databasen glemmer telefonen, og telefonen sier opp abonnementet.
// Uten nett sier telefonen likevel opp, og tjenesten for varsler svarer da at adressen er borte.
async function stopPush(forget) {
  const subscription = await localPushSubscription();
  if (subscription && forget && client && session) {
    try {
      await withTimeout(client.rpc("forget_push_subscription", { p_endpoint: subscription.endpoint }));
    } catch {
      // Sendefunksjonen fjerner adressen når tjenesten for varsler svarer at den er borte.
    }
  }
  if (subscription) await withTimeout(subscription.unsubscribe());
  localStorage.removeItem(PUSH_KEY);
  ui.pushOn = false;
}

async function disablePush() {
  if (ui.busy) return;
  ui.busy = true;
  Object.assign(ui, { error: "", notice: "" });
  render();
  try {
    await stopPush(true);
    ui.notice = "Varsler er av på denne telefonen.";
  } finally {
    ui.busy = false;
    render();
  }
}

async function testPush() {
  if (ui.busy || !client || !session) return;
  ui.busy = true;
  Object.assign(ui, { error: "", notice: "" });
  render();
  try {
    const subscription = await localPushSubscription();
    if (subscription) {
      const saved = await savePushSubscription(subscription);
      if (saved.error) throw saved.error;
    }
    const { data, error } = await client.rpc("push_test");
    if (error) throw error;
    if (!data) {
      ui.pushOn = false;
      ui.error = "Slå på varsler på denne telefonen først.";
      return;
    }
    const result = await kickPush();
    if (result?.sent) ui.notice = "Testvarselet er sendt. Det kommer om noen sekunder.";
    else if (result) ui.error = "Tjenesten for varsler tok ikke imot testvarselet. Slå av varsler på denne telefonen og slå dem på igjen.";
    else ui.error = "Testvarselet ble ikke sendt. Funksjonen som sender varsler, svarer ikke ennå. Prøv igjen om litt.";
  } catch (error) {
    ui.error = pushError(error);
  } finally {
    ui.busy = false;
    render();
  }
}

// Ber Supabase sende varslene som ligger i kø. Funksjonen tar ingen data fra appen. Den sender bare det
// databasen har lagt i kø. Feil her stopper ikke det barnet gjorde. Varselet sendes neste gang.
async function kickPush() {
  if (!client || !session || !pushKey()) return null;
  try {
    const { data, error } = await client.functions.invoke("send-push", { body: {} });
    return error ? null : data;
  } catch {
    return null;
  }
}

// Etter at en voksen har godkjent, sendt tilbake eller svart på et anbud. Venter ikke på svaret.
function kickParentPush() {
  kickPush();
}

// Et trykk på et varsel åpner fanen det gjelder, i familien det gjelder. Foreldrene og barna har ulike faner
// (barna fra 1.31.0). En fane som ikke finnes for rollen, gir forsiden.
const PARENT_PUSH_TABS = ["oversikt", "oppgaver", "godkjenning", "penger", "uker", "mer"];
const CHILD_PUSH_TABS = ["oppgaver", "oppdrag", "meg"];
const PUSH_TABS = [...new Set([...PARENT_PUSH_TABS, ...CHILD_PUSH_TABS])];
let pushTarget = null;

function pushTabFor(tab) {
  const tabs = role() === "parent" ? PARENT_PUSH_TABS : role() === "child" ? CHILD_PUSH_TABS : [];
  return tabs.includes(tab) ? tab : null;
}

function openPushTab(tab) {
  Object.assign(ui, { tab, allPayments: tab === "penger", paymentTarget: null, screen: null, morePage: null, addWay: null, settingsOpen: false, missionFormOpen: false, missionReply: null });
}

function readPushTarget() {
  const params = new URLSearchParams(location.search);
  const tab = params.get("fane");
  const family = params.get("familie");
  if (!params.has("fane") && !params.has("familie")) return;
  // Samme form som families.id i schema.sql. pickMembership bruker den bare hvis kontoen er med i familien.
  if (family && /^[a-z0-9][a-z0-9-]{0,39}$/.test(family)) localStorage.setItem(FAMILY_KEY, family);
  if (PUSH_TABS.includes(tab)) pushTarget = tab;
  params.delete("fane");
  params.delete("familie");
  const rest = params.toString();
  history.replaceState({}, "", location.pathname + (rest ? `?${rest}` : "") + location.hash);
}

function applyPushTarget() {
  if (!pushTarget) return;
  const tab = pushTabFor(pushTarget);
  if (tab && !ui.preview) openPushTab(tab);
  pushTarget = null;
}

async function openFromPush(tab, family) {
  if (mode !== "cloud" || !session || !state) return;
  const task = root.querySelector(taskSelector);
  if ((parentHasDraft() || (task && hasTaskDraft(task))) && !confirmDiscard()) return;
  const target = PUSH_TABS.includes(tab) ? tab : null;
  if (family && family !== familyId() && ui.families.some((item) => item.id === family)) {
    pushTarget = target;
    await switchFamily(family);
    return;
  }
  const own = pushTabFor(target);
  if (!own || ui.preview) return;
  openPushTab(own);
  Object.assign(ui, { notice: "", error: "" });
  render();
}

function render({ background = false } = {}) {
  if (state && mode === "cloud" && loadedDay && loadedDay !== today() && Date.now() > dayReloadAfter) {
    dayReloadAfter = Date.now() + 30000;
    scheduleReload();
  }
  if (state) materialize(state, today());
  root.classList.toggle("child-tabs", ui.authView === "app" && !!state && (role() === "child" || ui.preview));
  const enteringWelcome = ui.authView === "denied" && !root.querySelector(".welcome");
  const focus = focusKey();
  const restoreReview = reviewDrafts();
  if (!appView.show(viewModel(), background)) return;
  restoreReview();
  if (enteringWelcome) {
    window.scrollTo(0, 0);
    const heading = root.querySelector(".welcome h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  const task = root.querySelector(taskSelector);
  if (task) {
    taskInitial.set(task, JSON.stringify(taskValues(task)));
    updateTask(task);
  }
  restoreFocus(focus);
  if (ui.screen?.type === "child") updatePayerPreview(root.querySelector('[data-form="save-child"]'));
  tickResend();
  if (ui.celebrate) {
    const overlay = root.querySelector(".overlay");
    if (overlay && !overlay.contains(document.activeElement)) overlay.querySelector("[data-action='close-celebrate']")?.focus({ preventScroll: true });
    startConfetti();
  }
}

// Står øverst så lenge en forelder ser barnets side.
const PREVIEW_NOTICE = "Forhåndsvisning. Ingenting lagres.";

// Hele appen tegnes på nytt ved hver handling. Fokuset settes tilbake på samme knapp eller felt,
// så den som bruker tastatur, bryter eller skjermleser, ikke havner øverst på siden igjen.
const FOCUS_KEYS = ["action", "id", "tab", "child", "period", "criterion", "role", "email", "position", "field", "accept", "step", "way"];
function focusKey() {
  const element = document.activeElement;
  if (!element || element === document.body || !root.contains(element)) return null;
  if (element.id) return { selector: `#${CSS.escape(element.id)}`, start: element.selectionStart, end: element.selectionEnd };
  if (!element.dataset?.action) return null;
  const parts = FOCUS_KEYS.filter((key) => element.dataset[key] !== undefined)
    .map((key) => `[data-${key}="${CSS.escape(element.dataset[key])}"]`);
  return { selector: parts.join("") };
}

function restoreFocus(key) {
  if (!key || root.contains(document.activeElement) && document.activeElement !== root) return;
  const element = root.querySelector(key.selector);
  if (!element) return;
  element.focus({ preventScroll: true });
  if (typeof key.start === "number" && typeof element.setSelectionRange === "function") {
    try { element.setSelectionRange(key.start, key.end); } catch { /* ikke alle felt har markering */ }
  }
}

function remember() {
  baseline = state ? structuredClone(state) : null;
}

function roleLabel(value) {
  if (value === "parent") return "Forelder";
  if (value === "child") return activeChild()?.name || "barn";
  return "ingen rolle";
}

function identityLine() {
  if (mode === "local") return "Ikke innlogget. Prøvemodus lagrer bare på denne telefonen.";
  return `Innlogget som ${ui.email || "ukjent e-post"} · ${roleLabel(role())}`;
}

async function persist(before, { background = false } = {}) {
  if (!state) return;
  materialize(state, today());
  if (mode === "local") {
    saveLocal(state);
    return;
  }
  // Barnets endringer er allerede lagret av child_action og set_my_reminder i databasen.
  if (role() === "child") return;
  if (role() !== "parent") {
    throw new Error(`${identityLine()} Bare en forelder kan lagre beløp og oppgaver.`);
  }
  const prior = before || baseline;
  quietUntil = Date.now() + 4000;
  try {
    const plan = await saveCloud(client, prior, state);
    if (cloudTables && cloudTables.family?.id === state.familyId) cloudTables = applySaved(cloudTables, plan);
  } catch (error) {
    quietUntil = 0;
    // Rollen ble lest da familien ble lastet, og reglene i databasen stopper feil rolle uansett.
    // Bare når lagringen feiler, spør appen hva databasen mener, for å forklare feilen (PERF-06).
    const databaseRole = await familyRole(client, familyId()).catch(() => null);
    if (databaseRole && !databaseRole.error && databaseRole.data !== "parent") {
      const got = databaseRole.data || "ingen";
      throw new Error(`Databasen sier at rollen er «${got}», ikke forelder. ${identityLine()} Google-e-posten må stå i allowed_emails som parent, og members.user_id må være samme id som i auth.users. Se docs/diagnose.sql.`);
    }
    throw new Error(`${error.message || "Kunne ikke lagre."} ${identityLine()}`);
  }
  remember();
  if (!background && !ui.notice) ui.notice = "Lagret.";
}

function cloudChild() {
  return mode === "cloud" && role() === "child";
}

// Databasen stopper også en forelder som prøver å fjerne seg selv (guard_own_account).
function ownEmail(email) {
  return mode === "cloud" && !!ui.email && String(email || "").toLowerCase() === ui.email.toLowerCase();
}

// Feilmeldingene fra databasen starter med liten bokstav.
function sentence(text) {
  const value = String(text || "").trim();
  if (!value) return "Kunne ikke lagre.";
  const first = value.charAt(0).toUpperCase() + value.slice(1);
  return /[.!?]$/.test(first) ? first : `${first}.`;
}

// Barnet sier hvilket barn det er, fordi samme konto kan være barn i flere familier.
// reload false hopper over omlastingen etter et steg som følges av flere, for eksempel når en rad med
// kopier flyttes (fra 1.23.4). Siste steg laster inn på nytt. En feil laster alltid inn på nytt.
async function childDo(action, payload = {}, reload = true) {
  const tables = ["set_bird", "set_wardrobe", "set_bird_goal"].includes(action) ? [...CHILD_TABLES, "children"] : CHILD_TABLES;
  const args = { action, payload: { ...payload, child_id: member?.childId } };
  const before = cloudTables;
  const { error, updated } = action === "set_checked" || action === "set_criterion"
    ? await childCheck(client, args, before)
    : await client.rpc("child_action", args);
  if (error) {
    state = await reloadCloud(tables);
    remember();
    throw new Error(outdatedDatabase(error) ? OUTDATED_DATABASE : sentence(error.message));
  }
  if (PUSH_ACTIONS.has(action)) kickPush();
  if (!reload) return;
  if (updated && before === cloudTables && updated.family.id === familyId() && args.payload.child_id === member?.childId) {
    cloudTables = updated;
    state = stateFromTables(updated);
  } else {
    state = await reloadCloud(tables);
  }
  remember();
}

function changed(result) {
  if (result && result.ok === false) {
    ui.error = result.message;
    return false;
  }
  ui.error = "";
  return true;
}

// after kjøres når endringen er lagret, for eksempel et varsel som ikke skal sendes hvis lagringen feiler.
// save lagrer i stedet for persist, for eksempel godkjenningen, som databasen lagrer samlet.
async function commit(work, after = null, save = null) {
  if (ui.busy) return;
  ui.busy = true;
  ui.notice = "";
  if (ui.tab === "godkjenning") ui.paymentTarget = null;
  // Barnets RPC lagrer selv. Baseline er fortsatt tilgjengelig ved feil.
  const before = state && !cloudChild() && (mode === "cloud" || save) ? structuredClone(state) : null;
  try {
    const result = await work(before);
    if (result === false) {
      render();
      return;
    }
    await (save ? save(before) : persist(before));
    if (after) await after();
    render();
  } catch (error) {
    if (baseline) state = structuredClone(baseline);
    ui.notice = "";
    ui.error = error.message || "Kunne ikke lagre.";
    render();
  } finally {
    ui.busy = false;
  }
}

// Kopierer tekst til utklippstavlen. Gir false når nettleseren ikke lar appen gjøre det.
async function copyAmount(amount) {
  try {
    await navigator.clipboard.writeText(String(amount));
    return true;
  } catch {
    return false;
  }
}

// Invitasjonen til en e-post i familielisten (inviteMessage i render.js), med adressen appen ligger på.
function invitation(email) {
  const wanted = String(email || "").toLowerCase();
  const person = (state?.allowedEmails || []).find((item) => item.email.toLowerCase() === wanted);
  if (!person) return null;
  return inviteMessage({
    familyName: state.familyName,
    email: person.email,
    role: person.role,
    displayName: person.displayName,
    url: redirectUrl(),
    codeLogin: window.KRYSSAV_CONFIG?.codeLogin === true,
  });
}

// «Del» åpner delingsmenyen på telefonen. Nettleseren krever at den åpnes rett etter trykket, så ingenting
// ventes på før navigator.share. Uten delingsmeny vises boksen med «Kopier teksten» og «Send på e-post».
async function shareInvite(email) {
  const message = invitation(email);
  if (!message) return;
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: message.title, text: message.text, url: message.url });
      return;
    } catch (error) {
      // Lukket menyen: ingenting å gjøre. Annen feil: vis boksen under.
      if (error?.name === "AbortError") return;
    }
  }
  ui.invite = String(email).toLowerCase();
  render();
  root.querySelector(".invite-share")?.scrollIntoView({ block: "nearest" });
}

async function copyInvite(button, email) {
  const message = invitation(email);
  if (!message) return;
  const copied = await copyAmount(message.full);
  if (copied) {
    button.textContent = "Kopiert";
    return;
  }
  ui.error = "Fikk ikke kopiert teksten. Bruk «Send på e-post», eller skriv den av.";
  render();
}

// Åpner Vipps-appen. Forlater ikke siden telefonen innen litt over to sekunder, åpnet Vipps seg ikke,
// for eksempel på en PC eller en telefon uten Vipps. Da sier appen det i stedet for å late som.
const VIPPS_APP = "vipps://";
function openVipps(amount) {
  let left = false;
  const away = () => {
    left = true;
  };
  document.addEventListener("visibilitychange", away);
  window.addEventListener("pagehide", away);
  window.addEventListener("blur", away);
  setTimeout(() => {
    document.removeEventListener("visibilitychange", away);
    window.removeEventListener("pagehide", away);
    window.removeEventListener("blur", away);
    if (left || document.visibilityState !== "visible") return;
    ui.notice = "";
    ui.error = `Vipps åpnet seg ikke på denne enheten. Beløpet er ${formatKr(amount)}. Betal i Vipps eller nettbanken, og trykk «Marker som betalt» etterpå.`;
    render();
  }, 2500);
  window.location.href = VIPPS_APP;
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Takk, nye antrekk og rekorder blir stående til barnet lukker feiringen selv.
function celebrate(title, text, quote = "", { outfit = "", record = 0 } = {}) {
  ui.celebrate = { title, text, quote, outfit };
  clearTimeout(celebrateTimer);
  if (quote || outfit || record) return;
  celebrateTimer = setTimeout(() => {
    ui.celebrate = null;
    render();
  }, 4200);
}

// Utbetalingene barnet allerede har sett feiringen for. En ødelagt verdi skal ikke stoppe appen.
function seenPayouts() {
  try {
    const list = JSON.parse(localStorage.getItem("kryssav-sett-utbetaling") || "[]");
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

const CELEBRATE_WITHIN_MS = 1000 * 60 * 60 * 24 * 7;
function maybeCelebrateApproval() {
  if (role() !== "child" && !ui.preview) return;
  const child = activeChild();
  if (!child) return;
  const seen = seenPayouts();
  // Feiringen vises én gang per godkjenning, neste gang barnet åpner appen innen en uke.
  const fresh = state.payouts.filter((item) =>
    item.childId === child.id && !seen.has(item.id) && Date.now() - Date.parse(item.createdAt) < CELEBRATE_WITHIN_MS);
  const progress = wardrobeProgress(state, child.id, 0);
  const count = seen.size;
  const garments = newGarments(progress, seen, JSON.stringify([familyId(), child.id]));
  if (!fresh.length && seen.size === count) return;
  const amount = fresh.reduce((sum, item) => sum + item.amountKr, 0);
  const thanks = fresh.filter((item) => item.thanks).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0]?.thanks || "";
  fresh.forEach((item) => seen.add(item.id));
  try {
    localStorage.setItem("kryssav-sett-utbetaling", JSON.stringify([...seen]));
  } catch { /* Fortsett selv om nettleseren ikke kan huske feiringen. */ }
  if (!fresh.length && !garments.length) return;
  const { outfits, record } = birdAwards(state, today(), child.id, fresh);
  const lines = fresh.length ? [`Du fikk ${formatKr(amount)}.`] : [];
  for (const outfit of outfits) lines.push(`Nytt antrekk til fuglen din – ${outfit.name}!`);
  if (record) lines.push(`Ny personlig rekord! ${record} ${record === 1 ? "uke" : "uker"} på rad.`);
  if (garments.length) lines.push(`Nytt i garderoben – ${garments.map(g => g.name).join(", ")}!`);
  const newest = garments.at(-1);
  const outfit = newest ? { [newest.slot]: newest.id } : outfits.at(-1)?.id;
  celebrate(fresh.length ? "Godkjent!" : "Nye plagg!", lines.join(" "), thanks, { outfit, record });
}

async function boot() {
  if (!isConfigured()) {
    mode = "local";
    state = loadLocal();
    ui.authView = "app";
    // I prøvemodus vises feiringen også, så den kan prøves ved å bytte til barnet.
    maybeCelebrateApproval();
    render();
    return;
  }
  mode = "cloud";
  readPushTarget();
  restorePending();
  try {
    client = await createClient(window.KRYSSAV_CONFIG.supabaseUrl.trim(), window.KRYSSAV_CONFIG.supabaseAnonKey.trim());
  } catch (error) {
    ui.authView = "login";
    ui.error = "Fikk ikke kontakt med innloggingen. Prøv igjen.";
    appView.show(viewModel());
    console.error(error);
    return;
  }
  bootstrapping = true;
  client.auth.onAuthStateChange((event, next) => {
    const before = session?.user?.id || null;
    session = next;
    // Også når innloggingen går ut eller avsluttes et annet sted, ikke bare med «Logg ut».
    if (event === "SIGNED_OUT") {
      forgetSignedIn();
      stopPush(false);
    }
    // Et nytt token for samme konto bytter bare økten. Familien lastes ikke, så et åpent skjema
    // blir stående (AUTH-01, se js/live.js).
    if (!bootstrapping && authNeedsReload(event, before, next?.user?.id || null)) queueRefresh();
  });
  const { data } = await client.auth.getSession();
  session = data.session;
  if (location.search.includes("code=")) {
    history.replaceState({}, "", location.pathname);
  }
  // Etter getSession skal også et kontobytte under første lasting havne i køen.
  bootstrapping = false;
  await queueRefresh();
}

// Sanntid bare for familien som er åpen, og bare for tabellene appen viser.
// E-postlisten og medlemskapene er ikke med: slettinger der filtreres ikke av RLS.
const LIVE_TABLES = ["families", "adults", "children", "chores", "duties", "periods", "chore_instances", "payouts", "duty_checks", "missions", "goals"];
let liveChannel = null;
let liveFamily = null;

function subscribeFamily(family) {
  if (!client || family === liveFamily) return;
  // En endring som venter, gjelder familien som var åpen. Ved bytte og utlogging glemmes den (FUGL-04).
  reloads.forget();
  if (liveChannel) client.removeChannel(liveChannel);
  liveChannel = null;
  liveFamily = family || null;
  if (!family) return;
  const channel = client.channel(`kryssav-${family}`);
  for (const table of LIVE_TABLES) {
    const filter = table === "families" ? `id=eq.${family}` : `family_id=eq.${family}`;
    channel.on("postgres_changes", { event: "*", schema: "public", table, filter }, (payload) => scheduleReload(changeFromPayload(payload)));
  }
  // Har forbindelsen vært borte, kan hendelser ha gått tapt. Da lastes alle tabellene når den er tilbake.
  let joined = false;
  liveChannel = channel.subscribe((status) => {
    if (status !== "SUBSCRIBED") return;
    if (joined && liveFamily === family) scheduleReload({ data: true });
    joined = true;
  });
}

function queueRefresh() {
  const job = refreshLock.then(() => refreshMember());
  refreshLock = job.catch(() => {});
  return job;
}

async function refreshMember() {
  try {
    await refreshMemberBody();
  } catch (error) {
    ui.authView = session ? "denied" : "login";
    ui.error = error.message || "Kunne ikke åpne listen. Kjør supabase/schema.sql på nytt.";
    render();
  }
}

async function refreshMemberBody() {
  if (!session) {
    subscribeFamily(null);
    member = null;
    state = null;
    baseline = null;
    cloudTables = null;
    Object.assign(ui, { anonymous: false, openFamilies: false, settingsUser: null, families: [], joinCode: null, invite: null, paired: null, settingsOpen: false, missionFormOpen: false, missionReply: null, morePage: null, addWay: null, codeMembers: [], childAccounts: null, parentEmails: null, inviteAdultId: null, invites: [], deletedFamilies: [] });
    // Uten innlogging finnes ikke telefonen som tallet var for lenger.
    setPairing(null);
    ui.pushOn = false;
    ui.authView = "login";
    render();
    return;
  }
  // Innlogget. Koden som ble sendt, trengs ikke lenger.
  if (ui.loginStep !== "start" || ui.pendingEmail) resetLogin();
  ui.email = session.user.email || "";
  ui.anonymous = session.user.is_anonymous === true;
  const userId = session.user.id;
  const [{ claim, rows, error }, openFamilies] = await Promise.all([
    readMembership(client, userId),
    loadAppSettings(userId),
  ]);
  if (session?.user.id !== userId) return;
  ui.openFamilies = openFamilies;
  ui.settingsUser = userId;
  ui.invites = (claim.data?.invites || []).map((invite) => ({
    familyId: invite.family_id,
    familyName: invite.family_name || "",
    role: invite.role,
    childName: invite.child_name || "",
  }));
  ui.deletedFamilies = (claim.data?.deleted || []).map((family) => ({
    familyId: family.family_id,
    familyName: family.family_name || "",
    deletedBy: family.deleted_by || "",
    purgeDay: family.purge_at ? osloToday(new Date(family.purge_at)) : "",
  }));
  if (claim.error) {
    member = null;
    state = null;
    baseline = null;
    ui.authView = "denied";
    const message = claim.error.message || "";
    ui.error = /schema|claim_membership|function/i.test(message)
      ? "Kunne ikke sjekke familielisten. Kjør supabase/schema.sql på nytt."
      : message;
    render();
    return;
  }
  if (claim.data && claim.data.ok === false) {
    member = null;
    state = null;
    baseline = null;
    ui.authView = "denied";
    // En telefon uten e-post som ikke er med ennå, er ingen feil. Den viser tallet eller feltet for koden
    // (1.22.0). Databasen svarer fortsatt «Skriv inn koden», så eldre apper sier det samme som før.
    if (ui.anonymous && !ui.deletedFamilies.length) resumePairing();
    else ui.error = claim.data.message || `${ui.email || "Denne kontoen"} har ingen rolle.`;
    render();
    return;
  }
  if (error && outdatedDatabase(error)) throw new Error(OUTDATED_DATABASE);
  if (error || !rows?.length) {
    // Ikke med i noen familie ennå. Velkomsten sier hva man kan gjøre, så her trengs ingen feil (1.21.0).
    // En feil fra koden eller den nye familien blir stående.
    member = null;
    ui.authView = "denied";
    // En telefon uten e-post viser tallet den hadde, om appen startet på nytt (1.22.0).
    if (ui.anonymous) resumePairing();
    render();
    return;
  }
  if (ui.pairing) setPairing(null);
  if (rows.some((row) => !row.family_id)) throw new Error(OUTDATED_DATABASE);
  const data = pickMembership(rows);
  member = { ...data, childId: data.child_id || null };
  localStorage.setItem(FAMILY_KEY, data.family_id);
  subscribeFamily(data.family_id);
  ui.memberName = data.display_name || data.email;
  if (data.role === "child" && !member.childId) {
    member = null;
    state = null;
    baseline = null;
    ui.authView = "denied";
    const families = await readFamilies(rows);
    if (session?.user.id !== userId) return;
    ui.families = families;
    ui.error = `${ui.email || "Kontoen"} er ikke koblet til et barn ennå. En forelder kobler den til under Mer → Familien → Barn.`;
    render();
    return;
  }
  // Hent familien først etter tilgangskontrollen. Barnets uke må være
  // oppdatert før vi leser oppgavene. Resten kan hentes samtidig.
  const parent = data.role === "parent";
  const [tables, info, families] = await Promise.all([
    readFamilyTables(data),
    parent ? schemaInfo(client).catch(() => ({ version: null, reminderRanAt: null })) : null,
    readFamilies(rows),
    parent ? loadFamilyAccounts() : null,
  ]);
  if (session?.user.id !== userId || familyId() !== data.family_id) return;
  ui.families = families;
  cloudTables = tables;
  state = stateFromTables(tables);
  loadedDay = today();
  if (parent) {
    ui.dbWarning = databaseWarning(info.version) || reminderWarning(info);
    ui.reminderRanAt = info.reminderRanAt;
  } else {
    ui.dbWarning = "";
    ui.reminderRanAt = null;
    ui.codeMembers = [];
    ui.childAccounts = null;
    ui.parentEmails = null;
  }
  ui.authView = "app";
  if (ui.childLogin) setChildLogin(false);
  applyPushTarget();
  await afterLoad();
  syncPush();
}

async function readFamilyTables(data) {
  if (data.role === "child") {
    const { error } = await client.rpc("child_action", { action: "maintain", payload: { child_id: data.child_id } });
    if (error) throw new Error(outdatedDatabase(error) ? OUTDATED_DATABASE : sentence(error.message));
  }
  return loadTables(client, data.family_id);
}

// Etter en innlasting: hos en forelder lagres det materialize har laget, for eksempel en ny uke.
async function afterLoad() {
  if (role() === "parent") {
    const loaded = structuredClone(state);
    materialize(state, today());
    baseline = loaded;
    if (!sameData(state, loaded)) {
      // En lagringsfeil her betyr ikke at kontoen mangler tilgang. Listen vises med feilen.
      try {
        await persist(loaded, { background: true });
      } catch (error) {
        ui.error = error.message || "Kunne ikke lagre.";
      }
    }
  } else {
    remember();
  }
  maybeCelebrateApproval();
  render({ background: true });
}

// En hendelse fra sanntid (fra 1.20.0, PERF-08). Bare dataene lastes, ikke medlemskapet. Med changes
// bare radene hendelsene gjelder. Feiler det, eller mangler det som skal oppdateres, lastes alt.
function queueData(work) {
  const job = refreshLock.then(() => refreshData(work));
  refreshLock = job.catch(() => {});
  return job;
}

async function refreshData(work) {
  if (!session || !member || !state || !cloudTables || cloudTables.family?.id !== familyId()) return refreshMember();
  try {
    if (work.data) cloudTables = await loadTables(client, familyId());
    else {
      const before = cloudTables;
      const next = await refreshRows(client, familyId(), before, work.changes);
      // En sanntidsmelding kan bekrefte krysset vi nettopp har vist.
      if (next === before && cloudChild() && today() === loadedDay) return;
      cloudTables = next;
    }
    state = stateFromTables(cloudTables);
    if (ui.morePage === "familien" && role() === "parent" && (work.data || work.changes?.some(change => change.table === "adults"))) await loadFamilyAccounts(true);
  } catch {
    return refreshMember();
  }
  await afterLoad();
}

// Om appen tar imot nye familier. Leses én gang per innlogging. En eldre database har ikke tabellen, og da er svaret nei.
async function loadAppSettings(userId) {
  if (ui.settingsUser === userId) return ui.openFamilies;
  try {
    const { data, error } = await client.from("app_settings").select("open_families").limit(1);
    return !error && data?.[0]?.open_families === true;
  } catch {
    return false;
  }
}

// Navnene på familiene kontoen er med i, til «Bytt familie». Bare når den er med i flere.
async function readFamilies(rows) {
  if (rows.length < 2) return [];
  const { data, error } = await client.from("families").select("id, name").in("id", rows.map((row) => row.family_id));
  const names = new Map((error ? [] : data || []).map((family) => [family.id, family.name]));
  return rows.map((row) => ({ id: row.family_id, role: row.role, name: names.get(row.family_id) || "" }));
}

// Foreldrenes medlemskap og telefonene som logget inn med kode. Bare foreldrene leser dette.
async function loadFamilyAccounts(refreshInvites = false) {
  const owner = member;
  const id = familyId();
  const [{ data, error }, invites] = await Promise.all([
    client.from("members").select("user_id, child_id, role, email, via, created_at").eq("family_id", id).order("created_at"),
    refreshInvites ? selectAll(client, "allowed_emails", CLOUD_TABLES.allowed_emails.order, id) : null,
  ]);
  if (member !== owner || familyId() !== id || member?.role !== "parent") return;
  if (invites && !invites.error && cloudTables?.family?.id === id && state?.familyId === id) {
    cloudTables.emails = invites.data;
    state.allowedEmails = invites.data.map(emailFromRow);
    if (baseline?.familyId === id) baseline.allowedEmails = structuredClone(state.allowedEmails);
  }
  ui.childAccounts = error ? null : (data || []).filter(row => row.role === "child").map(row => row.child_id);
  ui.parentEmails = error ? null : (data || []).filter((row) => row.role === "parent" && row.email).map((row) => row.email.toLowerCase());
  ui.codeMembers = error ? [] : (data || []).filter((row) => row.via === "code").map((row) => ({
    userId: row.user_id,
    childId: row.child_id,
    role: row.role,
    since: row.created_at ? osloToday(new Date(row.created_at)) : "",
  }));
}

// Se reloads øverst i filen (FUGL-04). Uten change lastes alt, med change bare det den gjelder.
function scheduleReload(change = null) {
  reloads.request(change);
}

function typing() {
  const element = document.activeElement;
  return element && ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName);
}

// Noe er skrevet i et skjema, men ikke sendt, for eksempel et anbud. Da lastes ikke siden på nytt.
function unsavedInput() {
  if (document.querySelector("[data-form='save-chore'], [data-form='choices'], [data-form='save-duty'], [data-form='save-child']")) return true;
  return [...document.querySelectorAll("form input, form textarea, form select")].some(fieldChanged);
}

// Bare felt på samme godkjenningsside og for samme konto og familie
// kan få tilbake en kladd. Ingen takk eller beskjed lagres på telefonen.
let reviewOwner = null;
function reviewDrafts() {
  const owner = state && role() === "parent" && !ui.preview && ui.authView === "app" && ui.tab === "godkjenning"
    ? JSON.stringify([session?.user.id, familyId()]) : null;
  const drafts = [];
  if (owner && owner === reviewOwner) {
    for (const field of root.querySelectorAll('form[data-form="approve"] textarea')) {
      if (fieldChanged(field)) drafts.push([field.form.dataset.period, field.name, field.value]);
    }
  }
  reviewOwner = owner;
  return () => {
    for (const [period, name, value] of drafts) {
      const form = root.querySelector(`form[data-form="approve"][data-period="${CSS.escape(period)}"]`);
      const field = form?.elements.namedItem(name);
      if (!field) continue;
      field.value = value;
      const details = field.closest("details");
      if (details) details.open = true;
    }
  };
}

function parentHasDraft(except = null, preserveReviews = false) {
  if (!state || role() !== "parent" || ui.preview || ui.authView !== "app") return false;
  return [...root.querySelectorAll("form[data-form]")].some(form =>
    form !== except && !form.matches(taskSelector) && !(preserveReviews && form.dataset.form === "approve") &&
    [...form.querySelectorAll("input:not([type=hidden]), textarea, select")].some(fieldChanged));
}

function confirmDiscard() {
  return confirm("Forkaste endringene du ikke har lagret?");
}

function fieldChanged(field) {
  // Uten selected i HTML er det første valget standard.
  if (field.tagName === "SELECT") return field.selectedIndex !== Math.max(0, [...field.options].findIndex((option) => option.defaultSelected));
  if (field.type === "checkbox" || field.type === "radio") return field.checked !== field.defaultChecked;
  if (field.type === "file") return field.files?.length > 0;
  return field.value !== field.defaultValue;
}

function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 720 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      let quality = 0.72;
      let data = canvas.toDataURL("image/jpeg", quality);
      while (data.length > 180000 && quality > 0.4) {
        quality -= 0.08;
        data = canvas.toDataURL("image/jpeg", quality);
      }
      resolve(data);
    };
    image.onerror = () => reject(new Error("Klarte ikke å lese bildet."));
    image.src = url;
  });
}

const taskSelector = 'form[data-form="save-chore"], form[data-form="choices"]';
const taskInitial = new WeakMap();

function readChoreForm(form) {
  const data = new FormData(form);
  const old = ui.screen.chore;
  const childId = data.get("who") || null;
  return {
    id: old?.id,
    position: old?.position,
    title: data.get("title").trim(),
    amountKr: data.get("amount").trim(),
    times: Number(data.get("times")),
    doneCriteria: data.getAll("criterion").map(s => s.trim()).filter(Boolean),
    instructions: data.get("instructions").trim(),
    instructionImage: form.dataset.image || null,
    // Behold markeringen på gamle oppgaver så lenge den fortsatt passer.
    egetOmrade: !!old?.egetOmrade && !!childId && data.get("times") === "1",
    choiceGroup: old?.choiceGroup || null,
    choicePick: old?.choicePick || null,
    childId,
    icon: data.get("icon") || null,
  };
}

function taskValues(form) {
  if (form.dataset.form === "save-chore") return readChoreForm(form);
  return { ids: new FormData(form).getAll("option"), pick: Number(form.elements.pick.value) };
}

// Et gyldig hurtigutkast kan lagres med en gang, selv uten flere endringer.
function canSaveTask(form) {
  return taskDirty(form) || (form.dataset.form === "save-chore" && !form.dataset.id && !!form.elements.namedItem("title").value.trim());
}

// Ved Tilbake gjenopprettes hurtigfeltene. Ved omlasting eller varsel går de tapt.
function hasTaskDraft(form) {
  const draft = ui.screen?.chore;
  return taskDirty(form) || (draft && !draft.id && (draft.title || draft.amountKr));
}

function taskDirty(form) {
  return taskInitial.get(form) !== JSON.stringify(taskValues(form));
}

function updateTask(form) {
  const choices = form.dataset.form === "choices";
  const field = choices ? form.elements.pick : form.elements.times;
  const output = form.querySelector("output");
  const prices = [...form.querySelectorAll("[name=option]:checked")].map(el => Number(el.dataset.price)).sort((a,b) => a-b);
  const max = choices ? Math.max(1, Math.min(20, prices.length - 1)) : MAX_TIMES;
  if (Number(field.value) > max) field.value = max;
  const n = Number(field.value);
  const counter = form.querySelector("[data-count]");
  if (counter) {
    counter.textContent = choices ? n : n === 1 ? "Én gang i uken" : `${n} ganger i uken`;
    form.querySelector('[data-step="-1"]').disabled = n <= 1;
    form.querySelector('[data-step="1"]').disabled = n >= max;
  }
  let valid = true;
  if (choices) {
    form.querySelector("[data-choice-error]").hidden = true;
    valid = prices.length >= 2;
    const sum = list => list.reduce((a,b) => a+b, 0);
    const low = sum(prices.slice(0,n)), high = sum(prices.slice(-n));
    output.textContent = valid ? `${activeChild().name} velger ${n} av ${prices.length} oppgaver. ${low === high ? "" : low + "–"}${formatKr(high)} ved godkjenning.` : "Velg minst to oppgaver.";
  } else {
    const input = readChoreForm(form);
    const price = parseAmountKr(input.amountKr);
    form.elements.amount.setCustomValidity(price == null && input.amountKr ? "Skriv et helt beløp fra 0 til 10 000 kr." : "");
    form.elements.namedItem("title").setCustomValidity(input.title ? "" : "Gi oppgaven et navn.");
    const hint = form.querySelector("[data-shared]");
    if (hint) hint.hidden = !!input.childId;
    output.textContent = price == null ? "" : input.choiceGroup ? `${formatKr(price)} hvis oppgaven velges og godkjennes.` :
      `${n > 1 ? formatKr(price) + " × " + n + " = " : ""}${formatKr(price*n)} i uken ved godkjenning.`;
    output.hidden = price == null;
    form.querySelector('[data-action="icon-menu"]').textContent = input.icon || guessIcon(input.title);
    const count = input.doneCriteria.length;
    form.querySelector("[data-list-summary]").textContent = count ? `${count} ${count === 1 ? "punkt" : "punkter"}` : "Legg til punkter barnet kan krysse av";
    form.querySelector("[data-help-summary]").textContent = [input.instructions && "Forklaring", input.instructionImage && "Bilde"].filter(Boolean).join(" · ") || "Legg til hjelp for barnet";
    form.querySelector('[data-action="add-point"]').hidden = !form.querySelector("[data-list] [hidden]");
  }
  form.querySelector("[type=submit]").disabled = !valid || !canSaveTask(form) || !!form.dataset.loading;
}

document.addEventListener("input", event => {
  if (event.target.form?.dataset.form === "set-goal") event.target.setCustomValidity("");
  if (event.target.form?.dataset.form === "propose-mission") rememberMission(readMissionForm(event.target.form));
  const form = event.target.closest(taskSelector);
  if (form) updateTask(form);
});

window.addEventListener("beforeunload", event => {
  const form = root.querySelector(taskSelector);
  if ((form && hasTaskDraft(form)) || parentHasDraft()) {
    event.preventDefault();
    event.returnValue = true;
  }
});

function taskAction(form, button) {
  const action = button.dataset.action;
  if (action === "step") {
    const input = form.querySelector(".stepper input");
    input.value = Number(input.value) + Number(button.dataset.step);
  } else if (action === "icon-menu") {
    const panel = form.querySelector("#task-icons");
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
  } else if (action === "add-point") {
    const row = form.querySelector("[data-list] [hidden]");
    row.hidden = false;
    row.querySelector("input").focus();
  } else if (action === "remove-point") {
    const rows = [...form.querySelectorAll("[data-list] .task-line:not([hidden])")];
    const index = rows.indexOf(button.parentElement);
    for (let i = index; i < rows.length; i++)
      rows[i].querySelector("input").value = rows[i+1]?.querySelector("input").value || "";
    rows.at(-1).hidden = true;
    updateTask(form);
    (rows.slice(0,-1)[index]?.querySelector("input") || form.querySelector('[data-action="add-point"]')).focus();
  } else return false;
  updateTask(form);
  return true;
}

async function submitChoices(form, dissolve = false) {
  const { ids, pick } = taskValues(form);
  if (dissolve && !confirm("Gjør alle oppgavene faste? Barnet får alle på ukelisten.")) return;
  if (ui.busy) return;
  const childId = activeChild().id;
  const name = ui.screen.name;
  const error = form.querySelector("[data-choice-error]");
  ui.busy = true;
  form.inert = true;
  try {
    // Barnet kan ha startet på en oppgave mens forelderen valgte i listen.
    const before = mode === "cloud" ? await reloadCloud(["chores", "periods", "chore_instances"]) : state;
    const next = structuredClone(before);
    materialize(next, today());
    const result = saveChoices(next, childId, name, dissolve ? [] : ids, pick);
    if (!result.ok) throw new Error(result.message);
    state = next;
    try {
      await persist(before, { background: true });
    } catch (err) {
      state = before;
      throw err;
    }
    ui.screen = null;
    ui.notice = dissolve ? "Oppgavene er faste igjen." : "Valgene er lagret.";
    render();
  } catch (err) {
    error.textContent = err.message || "Kunne ikke lagre valgene.";
    error.hidden = false;
  } finally {
    ui.busy = false;
    form.inert = false;
  }
}

function readChildForm(form) {
  const value = (name) => form.querySelector(`[name="${name}"]`)?.value ?? "";
  return {
    id: form.dataset.id || undefined,
    name: value("name"),
    anchorDate: value("anchorDate"),
    cycleDays: value("cycleDays"),
    // Skjemaet har første og siste dag fra 1.28.0. stayDays er dagene mellom dem.
    stayDays: value("anchorDate") && value("lastDate") ? diffDays(value("anchorDate"), value("lastDate")) : "",
    bonusEnabled: form.elements.bonusEnabled.checked,
    ...(form.elements.bonusEnabled.checked ? { bonusChores: value("bonusChores"), bonusAmount: value("bonusAmount") } : {}),
    payerSelection: [...form.querySelectorAll('[name="payerSelection"]:checked')].map(el => el.value),
    firstPayer: value("firstPayer"),
    reminderWeekday: value("reminderWeekday") === "" || value("reminderHour") === "" ? null : value("reminderWeekday"),
    reminderHour: value("reminderWeekday") === "" || value("reminderHour") === "" ? null : value("reminderHour"),
  };
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const openActions = ["login", "login-step", "resend-code", "recheck", "logout", "install", "dismiss-install", "accept-invite", "decline-invite", "restore-family",
    "start-pairing", "new-pairing", "confirm-pairing", "decline-pairing"];
  if (!state && !openActions.includes(button.dataset.action)) return;
  // Et kort med data-notes viser feil og beskjeder selv, ved knappene sine (1.34.0).
  ui.notePlace = button.closest("[data-notes]")?.dataset.notes || null;
  onAction(button);
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  if (parentHasDraft(form, form.dataset.form !== "switch-family") && !confirmDiscard()) return;
  ui.notePlace = form.closest("[data-notes]")?.dataset.notes || null;
  onSubmit(form);
});

// Limes koden inn, eller fyller telefonen den inn fra e-posten, logger appen inn med en gang.
// Skrives koden tast for tast, venter appen på «Logg inn», fordi koden kan ha flere enn seks tegn.
document.addEventListener("input", (event) => {
  const field = event.target;
  if (["join-code", "create-family"].includes(field.form?.dataset.form)) {
    field.form.querySelector('[role="alert"]')?.remove();
  }
  if (field.id === "login-email") {
    field.removeAttribute("aria-invalid");
    field.form.querySelector("#login-email-error").hidden = true;
  }
  if (field.id !== "login-code" || !field.form) return;
  if (event.inputType && !["insertFromPaste", "insertReplacementText", "insertFromDrop"].includes(event.inputType)) return;
  if (field.value.replace(/\D/g, "").length >= 6) field.form.requestSubmit();
});

// Ukeplanen i skjemaet for barnet (fra 1.28.0). Flyttes første dag, flytter siste dag med, så uken er like
// lang. Teksten under sier hvordan uken blir. En plan som ikke går, sperrer Lagre med samme tekst.
document.addEventListener("input", (event) => {
  const field = event.target;
  const form = field.form;
  if (form?.dataset.form !== "save-child") return;
  if (["anchorDate", "lastDate", "cycleDays"].includes(field.name)) updatePlan(form, field.name);
  if (["payerSelection", "firstPayer", "anchorDate", "lastDate", "cycleDays"].includes(field.name)) updatePayerPreview(form);
});

// Rekkefølgen regnes fra ukeplanens første uke, også når planen begynte i fjor.
function updatePayerPreview(form) {
  if (!form) return;
  const first = form.elements.firstPayer;
  const boxes = [...form.querySelectorAll('[name="payerSelection"]')];
  const ids = boxes.filter(box => box.checked).map(box => box.value);
  boxes[0]?.setCustomValidity(ids.length ? "" : "Velg minst én forelder.");
  for (const option of first.options) option.disabled = option.hidden = !ids.includes(option.value);
  if (!ids.includes(first.value)) first.value = ids[0] || "";
  form.querySelector("[data-first-payer]").hidden = ids.length < 2;
  const note = form.querySelector("[data-payer-preview]");
  note.textContent = "";
  const inputs = readChildForm(form);
  if (!ids.length || !inputs.anchorDate || !form.elements.lastDate.value || planText(inputs.anchorDate, form.elements.lastDate.value, Number(inputs.cycleDays), today()).error) return;
  const child = childById(state, inputs.id);
  const plan = { ...inputs, id: inputs.id || "ny", cycleDays: Number(inputs.cycleDays),
    payerMode: ids.length > 1 ? "alternate_" + first.value : ids[0], payerIds: payerOrder(child, ids) };
  const current = periodForDate(today(), plan);
  const week = current || periodForDate(nextPeriodStart(today(), plan), plan);
  if (!week) return;
  const adults = adultsOf(state);
  const active = inputs.id && state.periods[week.id] || week;
  if (active.closed ? active.paused : pausedOn(child, week.start)) {
    note.textContent = "Denne uken er på pause.";
    return;
  }
  const who = payerName(payerFor(active, plan, adults), adults);
  note.textContent = `${current ? "Denne uken" : "Neste gang"} betaler ${who} ved ny godkjenning. Godkjente beløp er uendret.` +
    (active.payerOverride ? " Valget under Oversikt → Se uker går foran planen." : "");
}

function updatePlan(form, moved) {
  const first = form.querySelector('[name="anchorDate"]');
  const last = form.querySelector('[name="lastDate"]');
  const cycle = form.querySelector('[name="cycleDays"]');
  const note = form.querySelector(".plan-text");
  if (!first || !last || !cycle || !note) return;
  const stay = Number(form.dataset.stay);
  if (moved === "anchorDate" && first.value && Number.isInteger(stay) && stay >= 0) last.value = addDays(first.value, stay);
  if (first.value && last.value) form.dataset.stay = String(diffDays(first.value, last.value));
  last.min = first.value;
  const plan = planText(first.value, last.value, cycle.value, form.dataset.today || today());
  note.textContent = plan.error || plan.text;
  note.classList.toggle("warn", !!plan.error);
  last.setCustomValidity(plan.error);
}

document.addEventListener("change", async (event) => {
  const target = event.target;

  if (target.name === "personality" && target.form?.dataset.form === "set-bird") {
    cheerBird(target.closest("label").querySelector(".bird"), personalityId(target.value));
    return;
  }
  if (target.type === "file" && target.form?.dataset.form === "save-chore") {
    const file = target.files?.[0];
    if (!file) return;
    const form = target.form;
    form.dataset.loading = "1";
    updateTask(form);
    try {
      const image = await shrinkImage(file);
      target.form.dataset.image = image;
      const preview = target.form.querySelector(".preview");
      preview.src = image;
      preview.hidden = false;
      showImageButtons(target.form, true);
    } catch (error) {
      alert(error.message);
    } finally {
      delete form.dataset.loading;
      updateTask(form);
    }
  }
  if (target.dataset.action === "payer") {
    const id = target.dataset.period;
    await commit(() => {
      setPayerOverride(state, id, target.value);
      ui.notice = "Ukens betalingsplan er lagret. Godkjente beløp er uendret.";
    });
    reopenWeek(id);
  }
});

// «Velg bilde» blir «Bytt bilde», og «Fjern bildet» vises bare når det finnes et bilde.
function showImageButtons(form, hasImage) {
  const label = form.querySelector(".file-label");
  if (label) label.textContent = hasImage ? "Bytt bilde" : "Velg bilde";
  const remove = form.querySelector('[data-action="remove-image"]');
  if (remove) remove.hidden = !hasImage;
}

function reopenWeek(id) {
  const select = root.querySelector(`select[data-period="${CSS.escape(id)}"]`);
  if (!select) return;
  select.closest("details").open = true;
  select.focus({ preventScroll: true });
  select.scrollIntoView({ block: "center" });
}

// Vis bare på direkte trykk. Synkronisering skal aldri spille av reaksjonen på nytt.
function playBirdTrick(button) {
  if (button.dataset.trick) return;
  const child = activeChild();
  if (!child) return;
  const progress = wardrobeProgress(state, child.id, streakInfo(state, today(), child.id).completedWeeks);
  const tricks = birdTricks(birdClothes(child, progress));
  const index = Number(button.dataset.turn || 0) % (tricks.length || 1);
  const trick = tricks[index];
  button.dataset.turn = String(index + 1);
  button.dataset.trick = trick?.id || "hello";
  const style = personalityId(child.birdPersonality);
  const hello = BIRD_PERSONALITIES[style].greeting;
  greetBird(trick?.message || (hello ? `${hello}, ${child.name || "du"}!` : "Fuglen hilser."), style);
  setTimeout(() => { delete button.dataset.trick; }, 1450);
}

function greetBird(message, style, target = null) {
  if (!message) return;
  document.querySelector(".bird-reply")?.remove();
  const reply = document.createElement("div");
  reply.className = style === "silent" ? "bird-reply bird-silent" : "bird-reply";
  reply.setAttribute("role", "status");
  document.body.append(reply);
  reply.textContent = message;
  if (target) cheerBird(target.querySelector(".bird"), style);
  setTimeout(() => reply.remove(), 3200);
}

function cheerBird(bird, style) {
  if (!bird || bird.dataset.cheer) return;
  bird.dataset.cheer = style;
  setTimeout(() => { delete bird.dataset.cheer; }, 950);
}

function birdSettingsChanged() {
  const form = root.querySelector('[data-form="set-bird"]');
  return form && [...form.elements].some(field => field.matches("input") && fieldChanged(field));
}

async function dressBird(action, id) {
  const child = activeChild();
  const owner = childDraftOwner();
  if (!child || !owner || ui.busy || ui.tab !== "meg") return;
  const progress = wardrobeProgress(state, child.id, streakInfo(state, today(), child.id).completedWeeks);
  const draft = ui.dressing;
  if (action === "dress-open" || action === "dress-try") {
    if (birdSettingsChanged() && !confirm("Åpne garderoben uten å lagre endringene i innstillingene?")) return;
    ui.notice = ui.error = "";
    ui.dressing = { owner, slot: "head", clothes: birdClothes(child, progress),
      auto: !child.wardrobe && child.birdOutfit === "auto", scroll: window.scrollY };
    if (action === "dress-try") {
      const item = BIRD_GOALS.find(g => g.id === id);
      if (item) {
        ui.dressing.slot = item.slot;
        ui.dressing.clothes[item.slot] = item.id;
        ui.dressing.auto = false;
      }
    }
    render();
    window.scrollTo(0, 0);
    root.querySelector("#dress-title")?.focus({ preventScroll: true });
    return;
  }
  if (!draft || draft.owner !== owner) return;
  ui.error = "";
  if (action === "dress-cancel") {
    ui.dressing = null;
    render();
  } else if (action === "dress-save") {
    const clothes = draft.auto ? null : draft.clothes;
    if (clothes && !validWardrobe(clothes, progress)) return;
    const favorite = draft.favoriteChange;
    const payload = favorite === undefined ? { clothes } : { clothes, favorite };
    // I prøvemodus må en mislykket lagring la det gamle antrekket stå.
    const save = async before => {
      if (cloudChild()) return childDo("set_wardrobe", payload);
      Object.assign(childById(before, child.id), { wardrobe: clothes, birdOutfit: "auto" });
      if (favorite !== undefined) childById(before, child.id).favorite = favorite ? { ...clothes } : null;
      saveLocal(before);
      state = before;
    };
    await commit(() => true, () => { ui.dressing = null; }, save);
    if (childDraftOwner() !== owner) return;
    if (ui.error) {
      root.querySelector('[data-action="dress-save"]')?.focus();
      return;
    }
  } else {
    if (action === "dress-slot" && Object.hasOwn(SLOTS, id)) draft.slot = id;
    if (action === "dress-star" && !draft.auto && validWardrobe(draft.clothes, progress)) {
      draft.favoriteChange = draft.favoriteChange === undefined ? !isFavorite(child, draft.clothes) : undefined;
    }
    if (action === "dress-auto") draft.auto = !draft.auto;
    if (action === "dress-recall" && validWardrobe(child.favorite, progress)) {
      draft.clothes = { ...child.favorite };
      draft.auto = false;
    }
    if (action === "dress-christmas") {
      draft.clothes = { ...(draft.auto ? birdClothes(null, progress) : draft.clothes), ...CHRISTMAS };
      draft.auto = false;
    }
    if (["dress-auto", "dress-item", "dress-remove", "dress-recall", "dress-christmas"].includes(action)) {
      delete draft.favoriteChange;
    }
    if (action === "dress-item" || action === "dress-remove") {
      const slot = action === "dress-remove" ? id : draft.slot;
      const item = action === "dress-remove" ? "" : id;
      if (!Object.hasOwn(SLOTS, slot) || (item && !GARMENTS.some(g => g.id === item && g.slot === slot))) return;
      if (draft.auto) draft.clothes = birdClothes(null, progress);
      draft.auto = false;
      draft.clothes[slot] = item;
    }
    render();
    if (action === "dress-remove") root.querySelector('[data-action="dress-slot"][aria-pressed="true"]')?.focus();
    return;
  }
  window.scrollTo(0, draft.scroll);
  root.querySelector(".dress-open")?.focus();
}

async function onAction(button) {
  const action = button.dataset.action;
  if (action === "bird-goal") {
    const child = activeChild();
    const owner = childDraftOwner();
    const goal = button.dataset.id || null;
    if (!owner || !child || ui.busy || ui.tab !== "meg" ||
      (goal && !BIRD_GOALS.some(g => g.id === goal))) return;
    if (birdSettingsChanged() && !confirm("Bytte mål uten å lagre endringene i innstillingene?")) return;
    ui.error = "";
    await commit(() => true, null, async before => {
      if (cloudChild()) return childDo("set_bird_goal", { goal });
      childById(before, child.id).birdGoal = goal;
      saveLocal(before);
      state = before;
    });
    if (owner === childDraftOwner()) {
      const target = ui.dressing ? root.querySelector(`[data-action="bird-goal"][data-item="${button.dataset.item}"]`)
        : root.querySelector(".goal-choice summary") || root.querySelector(".dress-open");
      target?.focus({ preventScroll: true });
      if (!ui.dressing && !ui.error) root.querySelector(".bird-target")?.scrollIntoView({ block: "nearest" });
    }
    return;
  }
  if (action === "greet-bird") {
    playBirdTrick(button);
    return;
  }
  document.querySelector(".bird-reply")?.remove();
  if (action.startsWith("dress-")) return dressBird(action, button.dataset.id);
  const task = root.querySelector(taskSelector);
  if (task) {
    if (ui.busy) return;
    if (taskAction(task, button)) return;
    if (action === "dissolve") return submitChoices(task, true);
    if (!["remove-image", "delete-chore"].includes(action) && taskDirty(task) &&
        !confirm("Forkaste endringene du ikke har lagret?")) return;
  }
  const leavesPage = ["tab", "more-page", "more-back", "close-screen", "pick-child", "role", "preview", "logout", "accept-invite", "restore-family"].includes(action);
  const safe = ["help", "step", "add-point", "remove-point", "icon-menu", "remove-image", "payer"].includes(action);
  const quick = action === "new-chore" ? button.closest('form[data-form="add-chore"]') : null;
  const submitting = quick || (["counter-mission", "reject-mission"].includes(action) ? button.closest("form") : null);
  if (!safe && parentHasDraft(submitting, !leavesPage) && !confirmDiscard()) return;
  if (action === "choices" || action === "new-chore") {
    const chore = state.chores.find(c => c.id === button.dataset.id);
    const draft = quick ? { title: quick.elements.namedItem("title").value, amountKr: quick.elements.amount.value } : null;
    ui.screen = action === "choices" ? { type: "choices", name: chore?.choiceGroup?.trim() || "" } : { type: "chore", chore: draft };
    ui.error = ui.notice = "";
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (action === "dismiss-install") {
    installer.dismiss();
    refreshInstall();
    root.querySelector(".login-start .about summary")?.focus({ preventScroll: true });
    return;
  }
  if (action === "install") {
    button.disabled = true;
    await installer.request();
    refreshInstall();
    root.querySelector(".install [role]")?.focus({ preventScroll: true });
    return;
  }
  if (action === "login") {
    await googleLogin();
    return;
  }
  if (action === "login-step") {
    goLoginStep(button.dataset.step);
    return;
  }
  if (action === "resend-code") {
    await sendCode(ui.pendingEmail);
    return;
  }
  if (action === "recheck") {
    await recheckInvites();
    return;
  }
  if (action === "start-pairing" || action === "new-pairing") {
    await startPairing();
    return;
  }
  if (action === "confirm-pairing" || action === "decline-pairing") {
    await confirmPairing(action === "confirm-pairing");
    return;
  }
  if (action === "share-invite") {
    await shareInvite(button.dataset.email);
    return;
  }
  if (action === "copy-invite") {
    await copyInvite(button, button.dataset.email);
    return;
  }
  if (action === "logout") {
    // En telefon som logget inn med kode, har ingen e-post å logge inn med igjen.
    if (ui.anonymous && !confirm("Du logget inn med kode. Logger du ut, trenger du en ny kode fra en voksen for å komme inn igjen. Vil du logge ut?")) return;
    ui.preview = false;
    // Varsler slås av på telefonen før utloggingen, mens databasen fortsatt vet hvem som er logget inn.
    await stopPush(true);
    forgetSignedIn();
    resetLogin();
    Object.assign(ui, { error: "", notice: "" });
    if (client) await client.auth.signOut();
    return;
  }
  if (action === "push-on") {
    await enablePush();
    return;
  }
  if (action === "push-off") {
    await disablePush();
    return;
  }
  if (action === "push-test") {
    await testPush();
    return;
  }
  if (action === "accept-invite" || action === "decline-invite") {
    await answerInvite(button.dataset.family, action === "accept-invite", button.dataset.name);
    return;
  }
  if (action === "restore-family") {
    await restoreFamily(button.dataset.family, button.dataset.name);
    return;
  }
  if (action === "delete-child") {
    await deleteChild(button.dataset.id);
    return;
  }
  if (action === "end-pause") {
    await commit(() => {
      const result = setPause(state, button.dataset.id, null, null, today());
      if (!changed(result)) return false;
      if (ui.screen?.type === "child") ui.screen.child = result.child;
      ui.notice = `Pausen for ${result.child.name} er tatt bort.`;
    });
    return;
  }
  if (action === "remove-code-member") {
    const name = button.dataset.name || "barnet";
    if (!confirm(`Fjerne telefonen til ${name}? Den trenger en ny kode for å komme inn igjen.`)) return;
    const { error } = await client.rpc("remove_code_member", { p_family: familyId(), p_user: button.dataset.user });
    if (error) {
      ui.error = missingFunction(error) ? OUTDATED_CODES : sentence(error.message);
    } else {
      ui.error = "";
      ui.notice = `Telefonen til ${name} er fjernet.`;
    }
    await queueData({ data: true });
    return;
  }
  if (action === "role") {
    ui.roleLocal = button.dataset.role;
    ui.tab = null;
    ui.preview = false;
    localStorage.setItem("kryssav-rolle", ui.roleLocal);
    if (button.dataset.child) chooseChild(button.dataset.child);
    maybeCelebrateApproval();
    render();
    return;
  }
  if (action === "pick-child") {
    chooseChild(button.dataset.child);
    ui.notice = ui.error = "";
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (action === "tab") {
    if (button.dataset.child) chooseChild(button.dataset.child);
    ui.tab = button.dataset.tab;
    ui.allPayments = ui.tab === "penger" && !button.dataset.child;
    ui.paymentTarget = button.dataset.to?.startsWith("betaling-") ? button.dataset.to : null;
    // En beskjed hører til siden den kom på, og blir ikke med til neste fane (1.23.5).
    // I forhåndsvisningen står det fortsatt at ingenting lagres.
    ui.notice = ui.preview ? PREVIEW_NOTICE : "";
    ui.screen = null;
    ui.reorder = false;
    ui.joinCode = null;
    ui.invite = null;
    ui.paired = null;
    ui.settingsOpen = false;
    ui.missionFormOpen = false;
    ui.missionReply = null;
    // Mer-knappen i menyen går alltid til menyen under Mer, også fra en av sidene der (1.26.0).
    ui.morePage = null;
    ui.addWay = null;
    render();
    // Bruk utbetalingens id, også når samme barn har flere ubetalte uker.
    const target = button.dataset.review ? `vurder-${button.dataset.review}` : button.dataset.to;
    const to = target ? root.querySelector(`#${CSS.escape(target)}`) : null;
    if (to) {
      to.scrollIntoView({ block: "center" });
      to.focus({ preventScroll: true });
    } else {
      if (ui.paymentTarget) {
        ui.notice = "Denne utbetalingen står ikke lenger som ubetalt. Sjekk historikken under Penger.";
        render();
      }
      window.scrollTo(0, 0);
    }
    return;
  }
  if (action === "more-page" || action === "more-back") {
    const from = ui.morePage;
    ui.morePage = action === "more-page" && MORE_PAGES.includes(button.dataset.page) ? button.dataset.page : null;
    // Som når fanen byttes: beskjeden, koden, invitasjonen og tallet hører til siden de kom på.
    Object.assign(ui, { notice: ui.preview ? PREVIEW_NOTICE : "", joinCode: null, invite: null, paired: null, addWay: null, inviteAdultId: null });
    if (ui.morePage === "familien" && mode === "cloud") await loadFamilyAccounts(true);
    render();
    if (ui.morePage === "varsler") syncPush();
    if (ui.morePage) {
      // Siden starter øverst, og skjermleseren leser overskriften.
      window.scrollTo(0, 0);
      const head = root.querySelector(".more-page h3");
      head?.setAttribute("tabindex", "-1");
      head?.focus({ preventScroll: true });
    } else {
      // Tilbake i menyen står fokuset på raden for siden man kom fra.
      root.querySelector(`[data-action="more-page"][data-page="${from}"]`)?.focus();
    }
    return;
  }
  if (action === "edit-parent") {
    if (!adultById(state, button.dataset.id)) return;
    Object.assign(ui, { notice: "", error: "", screen: { type: "parent", id: button.dataset.id }, inviteAdultId: null, invite: null, addWay: null, joinCode: null });
    render();
    window.scrollTo(0, 0);
    root.querySelector('[data-action="close-screen"]')?.focus();
    return;
  }
  if (action === "cancel-parent") {
    Object.assign(ui, { inviteAdultId: null, addWay: null, joinCode: null, invite: null });
    render();
    root.querySelector('[data-action="invite-parent"]')?.focus();
    return;
  }
  if (action === "refresh-family-accounts") {
    if (mode !== "cloud" || member?.role !== "parent") return;
    await queueData({ data: true });
    return;
  }
  if (action === "invite-parent") {
    if (mode !== "cloud" || member?.role !== "parent" || adultsOf(state).length >= MAX_ADULTS) return;
    Object.assign(ui, { inviteAdultId: "new", addWay: "email", invite: null, joinCode: null, notice: "", error: "" });
    render();
    root.querySelector("#parent-invitation input[name=displayName]")?.focus();
    return;
  }
  if (action === "add-way") {
    // Bare ett skjema for å legge til en person står åpent. Koden, invitasjonen og tallet hører til skjemaet de kom fra.
    ui.addWay = ADD_WAYS.includes(button.dataset.way) ? button.dataset.way : null;
    Object.assign(ui, { notice: "", error: "", joinCode: null, invite: null, paired: null });
    render();
    return;
  }
  if (action === "preview") {
    if (button.dataset.child) chooseChild(button.dataset.child);
    if (!ui.preview) {
      ui.previewFrom = ui.tab;
      ui.tab = "oppgaver";
    } else {
      ui.tab = ui.previewFrom;
      ui.previewFrom = null;
    }
    ui.preview = !ui.preview;
    ui.notice = ui.preview ? PREVIEW_NOTICE : "";
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (ui.preview && ["toggle", "criterion", "up", "down", "pick", "unpick", "submit-week", "duty", "save-reminder", "clear-reminder", "withdraw-mission", "answer-offer"].includes(action)) {
    ui.notice = "Dette er bare en forhåndsvisning. Ingenting lagres.";
    render();
    return;
  }
  if (action === "close-screen") {
    const previous = ui.screen;
    ui.screen = previous?.fromParent || null;
    if (previous?.type === "parent") Object.assign(ui, { notice: "", error: "" });
    // «Senere» står på kortet for telefonen, men beskjeden skal stå øverst på siden under.
    Object.assign(ui, { addWay: null, joinCode: null, invite: null, paired: null, notePlace: null });
    render();
    if (previous?.type === "chore" && previous.chore && !previous.chore.id) {
      const quick = root.querySelector('form[data-form="add-chore"]');
      if (quick) {
        quick.elements.namedItem("title").value = previous.chore.title;
        quick.elements.amount.value = previous.chore.amountKr;
        quick.querySelector('[data-action="new-chore"]').focus();
      }
    }
    focusFamilyRow(previous);
    return;
  }
  if (action === "close-celebrate") {
    ui.celebrate = null;
    render();
    return;
  }
  if (action === "expand" || action === "checklist") {
    ui.expandedId = ui.expandedId === button.dataset.id ? null : button.dataset.id;
    render();
    return;
  }
  if (action === "open-mission-form" || action === "close-mission-form") {
    ui.missionFormOpen = action === "open-mission-form";
    if (!ui.missionFormOpen) ui.missionDraft = null;
    render();
    // Feltet for navnet får fokus, så tastaturet kommer med en gang. Avbryt sender fokus til knappen igjen.
    root.querySelector(ui.missionFormOpen ? '[data-form="propose-mission"] input[name="title"]' : '[data-action="open-mission-form"]')?.focus();
    return;
  }
  if (action === "settings") {
    // Nettleseren åpner og lukker selv. Klikket kommer før det, så den nye tilstanden er det motsatte.
    ui.settingsOpen = !button.closest("details")?.open;
    // Barnets knapp for varsler ligger her (fra 1.31.0). Telefonen kan ha sagt opp abonnementet imens.
    if (ui.settingsOpen && role() === "child") setTimeout(syncPush, 0);
    return;
  }
  if (action === "help") {
    // Uten render(), så tekst som er skrevet i et skjema, ikke forsvinner.
    const id = button.dataset.id;
    const open = !ui.helpOpen.has(id);
    if (open) ui.helpOpen.add(id);
    else ui.helpOpen.delete(id);
    const box = document.getElementById(`help-${id}`);
    if (box) box.hidden = !open;
    button.setAttribute("aria-expanded", open ? "true" : "false");
    // «Se mer» blir «Se mindre» når den er åpen (lommeboken på Meg, fra 1.23.2). «?» har ingen tekst å bytte.
    const label = open ? button.dataset.openLabel : button.dataset.closedLabel;
    if (label) button.textContent = label;
    return;
  }
  if (action === "show-older") {
    const list = button.dataset.list;
    ui.showOlder.add(list);
    render();
    // Knappen er borte. Fokuset går til den første som var skjult, så tastatur og skjermleser fortsetter der.
    root.querySelector(`[data-older-start="${CSS.escape(list)}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (action === "reorder") {
    ui.reorder = !ui.reorder;
    ui.expandedId = null;
    render();
    return;
  }
  if (action === "remove-image") {
    const form = button.closest("form");
    form.dataset.image = "";
    const preview = form.querySelector(".preview");
    preview.hidden = true;
    preview.removeAttribute("src");
    // Tøm filvelgeren, så samme bilde kan velges igjen.
    const input = form.querySelector('[name="image"]');
    if (input) input.value = "";
    showImageButtons(form, false);
    updateTask(form);
    return;
  }
  if (action === "edit-chore") {
    ui.error = ui.notice = "";
    ui.screen = { type: "chore", chore: state.chores.find((item) => item.id === button.dataset.id) };
    render();
    // Skjemaet starter øverst, også når raden sto langt nede i listen (fra 1.24.0).
    window.scrollTo(0, 0);
    return;
  }
  if (action === "edit-duty") {
    ui.screen = { type: "duty", duty: state.duties.find((item) => item.id === button.dataset.id) };
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (action === "edit-child" || action === "new-child") {
    ui.screen = { type: "child", fromParent: ui.screen?.type === "parent" ? ui.screen : null, child: action === "edit-child" ? childById(state, button.dataset.id) : null };
    // Kortet «Telefonen til …» starter uten valgt måte, og uten koden, invitasjonen eller tallet fra et annet barn.
    Object.assign(ui, { notice: "", error: "", addWay: null, joinCode: null, invite: null, paired: null });
    render();
    window.scrollTo(0, 0);
    root.querySelector('[data-action="close-screen"]')?.focus();
    return;
  }
  if (action === "toggle" || action === "criterion") {
    const id = button.dataset.id;
    const instance = state.instances.find(item => item.id === id);
    if (!instance || instance.status !== "open" || ui.busy) return;
    if (action === "toggle" && instance.doneCriteria.length) return;
    const criterion = action === "criterion" ? decodeURIComponent(button.dataset.criterion) : null;
    const owner = childDraftOwner();
    const wasChecked = instance.checked;
    await commit(async () => {
      if (cloudChild()) {
        if (criterion !== null) await childDo("set_criterion", { instance_id: id, criterion, done: !instance.criteriaDone.includes(criterion) });
        else await childDo("set_checked", { instance_id: id, checked: !wasChecked });
      } else {
        const result = criterion !== null ? toggleCriterion(state, id, criterion, today()) : toggleInstance(state, id, today());
        if (!changed(result)) return false;
      }
      if (!wasChecked && state.instances.find(item => item.id === id)?.checked && ui.expandedId === id) ui.expandedId = null;
    });
    const child = activeChild();
    if (!wasChecked && !ui.error && owner && owner === childDraftOwner() && !child.birdQuiet &&
        state.instances.find(item => item.id === id)?.checked) {
      const period = state.periods[instance.periodId];
      const items = state.instances.filter(item => item.periodId === instance.periodId && item.status !== "taken");
      const style = personalityId(child.birdPersonality);
      greetBird(birdReaction(taskProgress(items, period), style, period.index), style, root.querySelector(".split-side .top"));
    }
    // Når en rad flytter til Ferdig, skal tastaturet fortsatt ha et synlig mål.
    if (document.activeElement === document.body && ui.tab !== "meg" && !ui.error) {
      const next = root.querySelector(".next-tag")?.closest("article")?.querySelector("button.check:not(.complete)");
      (next || root.querySelector('[data-action="find-choice"], #finished-summary'))?.focus({ preventScroll: true });
    }
    return;
  }
  if (action === "up" || action === "down") {
    // Fra 1.23.4 flyttes en hel rad, også en rad med like kopier (copyRows). Den nye rekkefølgen blir til
    // flyttinger ett steg om gangen, slik databasen og reorderInstances flytter.
    const moved = state.instances.find((item) => item.id === button.dataset.id);
    if (!moved) return;
    const open = state.instances.filter((item) => item.periodId === moved.periodId && item.status === "open");
    const target = moveRow(copyRows(open.slice().sort(instanceSort), state), moved.id, action === "up" ? -1 : 1);
    if (!target) return;
    if (cloudChild()) {
      // Databasen sorterer på sort_order og så id.
      const current = open.slice().sort((a, b) => a.sortOrder - b.sortOrder || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map((item) => item.id);
      const moves = stepMoves(current, target);
      if (!moves.length) return;
      await commit(async () => {
        for (const [index, step] of moves.entries()) {
          await childDo("move", { instance_id: step.id, direction: step.direction }, index === moves.length - 1);
        }
      });
      return;
    }
    const moves = stepMoves(open.slice().sort(instanceSort).map((item) => item.id), target);
    await commit(() => {
      for (const step of moves) reorderInstances(state, moved.periodId, step.id, step.direction);
    });
    return;
  }
  if (action === "pick") {
    const current = periodForDate(today(), activeChild());
    if (cloudChild()) {
      await commit(() => childDo("pick", { period_id: current?.id, chore_id: button.dataset.id }));
      return;
    }
    await commit(() => {
      if (!changed(pickChore(state, current?.id, button.dataset.id))) return false;
    });
    return;
  }
  if (action === "unpick") {
    const instance = state.instances.find((item) => item.id === button.dataset.id);
    if (cloudChild()) {
      await commit(() => childDo("unpick", { period_id: instance.periodId, chore_id: instance.choreId }));
      return;
    }
    await commit(() => unpickChore(state, instance.periodId, instance.choreId));
    return;
  }
  if (action === "duty") {
    const child = activeChild();
    if (!child) return;
    if (cloudChild()) {
      const done = !dutyDone(state, child.id, today(), button.dataset.id);
      await commit(() => childDo("set_duty", { duty_id: button.dataset.id, done }));
      return;
    }
    await commit(() => toggleDuty(state, button.dataset.id, today(), child.id));
    return;
  }
  if (action === "chore-up" || action === "chore-down") {
    await commit(() => reorderChore(state, button.dataset.id, action === "chore-up" ? -1 : 1, activeChild()?.id));
    return;
  }
  if (action === "duty-up" || action === "duty-down") {
    await commit(() => reorderDuty(state, button.dataset.id, action === "duty-up" ? -1 : 1, activeChild()?.id));
    return;
  }
  if (action === "delete-chore") {
    // «Slett oppgaven» sletter alle like kopier på raden (fra 1.24.0).
    const count = choreCopies(state, button.dataset.id).length;
    const question = count > 1
      ? `Slette oppgaven? Den står ${count} ganger i uken, og alle blir slettet. Åpne uker mister dem. Allerede innsendte uker beholdes.`
      : "Slette oppgaven? Åpne uker mister den. Allerede innsendte uker beholdes.";
    if (!confirm(question)) return;
    await commit(() => {
      deleteChoreRow(state, button.dataset.id);
      ui.screen = null;
    });
    return;
  }
  if (action === "delete-duty") {
    if (!confirm("Slette plikten? Den forsvinner fra listen til barna.")) return;
    await commit(() => {
      deleteDuty(state, button.dataset.id);
      ui.screen = null;
    });
    return;
  }
  if (action === "remove-adult") {
    const adult = adultById(state, button.dataset.id);
    if (!adult || !window.confirm(`Fjerne ${adult.name} fra betalingsoppsettet? App-tilgangen endres ikke.`)) return;
    await commit(() => {
      const result = removeAdult(state, adult.id);
      if (!changed(result)) return false;
      ui.notice = `${adult.name} er fjernet.`;
    }, () => { ui.screen = null; });
    return;
  }
  if (action === "delete-email") {
    const email = button.dataset.email;
    if (ownEmail(email)) {
      ui.error = "Du kan ikke fjerne din egen konto. Be en annen forelder gjøre det.";
      render();
      return;
    }
    const person = state.allowedEmails.find((item) => item.email === email);
    if (button.dataset.pending === "true") {
      await loadFamilyAccounts(true);
      if (!ui.parentEmails || ui.parentEmails.includes(email) || !state.allowedEmails.some(p => p.email === email)) {
        ui.error = "Invitasjonen kan ikke trekkes tilbake nå. Sjekk tilgangen under Familien.";
        render();
        return;
      }
    }
    const question = button.dataset.pending === "true" ? `Trekke tilbake invitasjonen til ${email}?` :
      `Fjerne tilgang for ${person?.displayName || email}? Kontoen mister tilgangen med en gang. Betalingsavtalene beholdes.`;
    if (!window.confirm(question)) return;
    await commit(() => {
      state.allowedEmails = state.allowedEmails.filter((item) => item.email !== email);
      state.adults = adultsOf(state).map((adult) => adult.accountRef === `email:${email}` ? { ...adult, accountRef: null } : adult);
    });
    return;
  }
  if (action === "find-choice") {
    const heading = root.querySelector(".choice-heading");
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
    return;
  }
  if (action === "continue-week") {
    button.closest("dialog").close();
    return;
  }
  if (action === "submit-week" || action === "confirm-week") {
    if (ui.busy || ui.preview || !state.periods[button.dataset.period]) return;
    const dialog = root.querySelector(".week-confirm");
    if (action === "submit-week" && dialog) {
      dialog.showModal();
      return;
    }
    if (action === "confirm-week") {
      if (!dialog?.open || !dialog.contains(button)) return;
      dialog.close();
    }
    if (cloudChild()) {
      await commit(async () => {
        await childDo("submit_week", { period_id: button.dataset.period });
        celebrate("Sendt!", "En forelder ser på det nå.");
      });
      return;
    }
    await commit(async () => {
      if (!changed(submitWeek(state, button.dataset.period, today()))) return false;
      celebrate("Sendt!", "En forelder ser på det nå.");
    });
    return;
  }
  if (action === "send-back-one") {
    const form = button.closest("form");
    const note = form?.elements.namedItem(`note-${button.dataset.id}`)?.value || "";
    if (note.trim() && form.querySelectorAll(".approve-row").length === 1 && form.elements.thanks.value.trim() &&
        !confirm("Dette er siste oppgave. Sender du den tilbake, blir takken du skrev fjernet. Fortsette?")) return;
    await sendBackItems(button.dataset.period, [button.dataset.id], note);
    return;
  }
  // Et nådd mål avsluttes uten spørsmål, så barnet kan lage et nytt. Ellers spør appen først.
  if (action === "end-goal") {
    if (ui.preview) return;
    const child = activeChild();
    if (!child) return;
    const reached = button.dataset.reached === "1";
    if (!reached && !confirm("Avslutte sparemålet? Det du har tjent, teller ikke mot et nytt mål.")) return;
    await commit(async () => {
      if (cloudChild()) await childDo("end_goal");
      else if (!changed(endGoal(state, child.id))) return false;
      ui.notice = reached ? "Godt jobbet! Lag et nytt mål når du vil." : "Sparemålet er avsluttet.";
    });
    const next = root.querySelector(".goal-new");
    if (reached && next && !ui.error) {
      next.open = true;
      next.querySelector("input")?.focus();
    }
    return;
  }
  if (action === "withdraw-mission") {
    if (!confirm("Vil du trekke tilbake forslaget?")) return;
    await commit(async () => {
      if (cloudChild()) await childDo("withdraw_mission", { mission_id: button.dataset.id });
      else if (!changed(withdrawMission(state, button.dataset.id))) return false;
      ui.notice = "Forslaget er trukket tilbake.";
    });
    return;
  }
  if (action === "answer-offer") {
    const accept = button.dataset.accept === "1";
    const mission = findMission(button.dataset.id);
    if (!mission) return;
    await commit(async () => {
      if (cloudChild()) await childDo("answer_offer", { mission_id: mission.id, accept });
      else if (!changed(answerOffer(state, mission.id, accept, today()))) return false;
      ui.notice = accept ? missionPlacedText(mission.id) : "Du sa nei takk. Forslaget er trukket tilbake.";
    });
    return;
  }
  if (action === "approve-mission") {
    const mission = findMission(button.dataset.id);
    if (!mission) return;
    await commit(() => {
      if (!changed(approveMission(state, mission.id, today()))) return false;
      ui.notice = `Forslaget er godtatt. «${mission.title}» ${mission.instanceId ? "ligger i listen denne uken." : "kommer i listen neste uke."}`;
    }, kickParentPush);
    return;
  }
  // Motbud og Avslå åpner feltene for det ene anbudet. Avbryt lukker dem (fra 1.24.1).
  if (action === "mission-reply" || action === "mission-reply-cancel") {
    const open = action === "mission-reply";
    ui.missionReply = open ? { id: button.dataset.id, kind: button.dataset.kind, offer: "", note: "" } : null;
    ui.error = "";
    render();
    const card = root.querySelector(`[data-form="mission-answer"][data-id="${CSS.escape(button.dataset.id)}"]`);
    (open ? card?.querySelector("input, textarea") : card?.querySelector('[data-action="mission-reply"][data-kind="counter"]'))?.focus();
    return;
  }
  if (action === "counter-mission" || action === "reject-mission") {
    const mission = findMission(button.dataset.id);
    const form = button.closest("form");
    if (!mission || !form) return;
    const note = form.querySelector('[name="note"]')?.value ?? "";
    const offer = form.querySelector('[name="offer"]')?.value ?? "";
    const counter = action === "counter-mission";
    // Det som er skrevet, blir stående hvis svaret ikke kan sendes, for eksempel uten beskjed.
    ui.missionReply = { id: mission.id, kind: counter ? "counter" : "reject", offer, note };
    await commit(() => {
      const result = counter ? counterMission(state, mission.id, offer, note) : rejectMission(state, mission.id, note);
      if (!changed(result)) return false;
      ui.missionReply = null;
      ui.notice = counter ? "Den nye prisen er sendt." : "Svaret er sendt.";
    }, kickParentPush);
    return;
  }
  if (action === "cancel-mission") {
    const mission = findMission(button.dataset.id);
    if (!mission || !confirm(`Avlyse «${mission.title}»? Oppdraget forsvinner fra listen.`)) return;
    await commit(() => {
      if (!changed(cancelMission(state, mission.id))) return false;
      ui.notice = "Oppdraget er avlyst.";
    }, kickParentPush);
    return;
  }
  if (action === "apply-payer" || action === "mark-paid") {
    const payout = state.payouts.find(item => item.id === button.dataset.id);
    if (!payout || payout.paid || ui.busy) return;
    const period = state.periods[payout.periodId];
    const label = [childName(payout.childId), formatKr(payout.amountKr),
      period && formatRange(period.start, period.end)].filter(Boolean).join(" · ");
    const adults = adultsOf(state);
    const old = payerName(payout.payer, adults);
    if (action === "apply-payer") {
      if (!period) return;
      const next = payerFor(period, planFor(state, period), adults);
      if (!confirm(`${label}
Bytt betaler fra ${old} til ${payerName(next, adults)} for denne utbetalingen?`)) return;
      await commit(() => {
        payout.payer = next;
        ui.notice = `${payerName(next, adults)} skal betale ${formatKr(payout.amountKr)}.`;
      });
      reopenWeek(period.id);
      return;
    }
    if (!confirm(`${label}
Registrere at ${old} har betalt? Dette overfører ikke penger.`)) return;
    await commit(() => {
      if (!changed(markPaid(state, payout.id))) return false;
      ui.paymentTarget = null;
      ui.notice = `${label} er registrert som betalt.`;
    });
    return;
  }
  // Nedlastingen lages av det som er lastet på denne telefonen. Ingenting sendes noe sted.
  if (action === "export-data" || action === "export-payouts") {
    if (!state) return;
    const day = today();
    if (action === "export-data") {
      download(`kryssav-${day}.json`, JSON.stringify(exportFamily(state, new Date().toISOString()), null, 2), "application/json");
    } else {
      download(`kryssav-utbetalinger-${day}.csv`, payoutsCsv(state), "text/csv;charset=utf-8");
    }
    ui.error = "";
    ui.notice = "Filen er lastet ned. Den har navn, e-poster og beløp, så legg den et trygt sted.";
    render();
    return;
  }
  // Bare tallet kopieres, så det kan limes rett inn i Vipps eller nettbanken.
  if (action === "copy-amount") {
    ui.paymentTarget = button.closest(".pay-row")?.id || null;
    const amount = Math.round(Number(button.dataset.amount) || 0);
    if (await copyAmount(amount)) {
      ui.error = "";
      ui.notice = `${formatKr(amount)} er kopiert. Lim inn beløpet i Vipps eller nettbanken, og trykk «Marker som betalt» etterpå.`;
    } else {
      ui.notice = "";
      ui.error = `Kunne ikke kopiere. Beløpet er ${formatKr(amount)}.`;
    }
    render();
    return;
  }
  // Vipps har ingen lenke som fyller inn mottaker og beløp for en privat overføring.
  // Beløpet kopieres, og Vipps-appen åpnes. Barnets telefonnummer lagres ikke.
  if (action === "open-vipps") {
    ui.paymentTarget = button.closest(".pay-row")?.id || null;
    const amount = Math.round(Number(button.dataset.amount) || 0);
    const copied = await copyAmount(amount);
    ui.error = "";
    ui.notice = copied
      ? `${formatKr(amount)} er kopiert. Velg mottakeren i Vipps og lim inn beløpet. Trykk «Marker som betalt» når du er tilbake.`
      : `Beløpet er ${formatKr(amount)}. Velg mottakeren i Vipps og skriv inn beløpet. Trykk «Marker som betalt» når du er tilbake.`;
    render();
    openVipps(amount);
    return;
  }
  if (action === "save-reminder" || action === "clear-reminder") {
    const child = activeChild();
    if (!child) return;
    const clear = action === "clear-reminder";
    const weekday = clear ? null : Number(document.querySelector("#remind-day").value);
    const hour = clear ? null : Number(document.querySelector("#remind-hour").value);
    // Knappen står nederst under Innstillinger. Beskjeden står ved den, ikke øverst på siden.
    ui.notePlace = "reminder";
    await commit(async () => {
      if (cloudChild()) {
        const { error } = await client.rpc("set_my_reminder", { weekday, hour, p_child: member?.childId || null });
        if (error) throw new Error(outdatedDatabase(error) ? OUTDATED_DATABASE : sentence(error.message));
        state = await reloadCloud(["children"]);
        remember();
      } else {
        setChildReminder(state, child.id, weekday, hour);
      }
      ui.notice = clear ? "Du bruker foreldrenes tid." : "Påminnelsen er lagret.";
    });
  }
}

// I skyen lagres en vurdering samlet i databasen, med lås på uken (FUGL-02): approve_week lagrer
// oppgavene, bonusen, uken og utbetalingen, og send_back oppgavene og uken. Den vanlige lagringen
// brukes ikke, så en gammel skjerm kan ikke overskrive en vurdering. Mangler funksjonen, er databasen
// ikke oppdatert, og ingenting lagres. call gjør kallet og gir { error }.
async function saveReview(before, call) {
  if (mode !== "cloud" || role() !== "parent") return persist(before);
  quietUntil = Date.now() + 4000;
  const { error } = await call();
  if (error) {
    quietUntil = 0;
    // Ingenting er lagret. Uken lastes på nytt, så forelderen ser det som gjelder nå.
    try {
      state = await reloadCloud(REVIEW_TABLES);
      remember();
    } catch {
      // commit viser uken slik den var før vurderingen.
    }
    const text = outdatedDatabase(error) || missingFunction(error) ? OUTDATED_DATABASE : sentence(error.message);
    throw new Error(`${text} ${identityLine()}`);
  }
  try {
    state = await reloadCloud(REVIEW_TABLES);
  } catch {
    // Vurderingen er lagret. Den lokale kopien er den samme, så den blir stående.
  }
  remember();
}

async function approveWeek(periodId, thanks) {
  let approval = null;
  await commit(async () => {
    const result = approvePending(state, periodId, today(), new Date().toISOString(), thanks);
    if (!changed(result)) return false;
    approval = result;
    const payout = result.payout;
    ui.paymentTarget = `betaling-${payout.id}`;
    ui.notice = `Godkjent. ${payerName(payout.payer, adultsOf(state))} betaler ${formatKr(payout.amountKr)}.`;
  }, kickParentPush, (before) => saveReview(before, () => approveCloud(client, approval.payout, approval.instances.map((item) => item.id))));
}

async function sendBackItems(periodId, ids, note) {
  let sent = null;
  await commit(async () => {
    const result = sendBack(state, periodId, ids, note, today());
    if (!changed(result)) return false;
    sent = { ids: result.instances.map((item) => item.id), note: result.note };
    const child = planFor(state, state.periods[periodId]);
    const weekItems = state.instances.filter((item) => item.periodId === periodId);
    const names = result.instances.map((item) => occurrenceLabel(item, weekItems, state.chores)).join(", ");
    ui.notice = result.missed ? `${names} er avvist og gir ingen penger.` : `${names} er sendt tilbake til ${child.name}.`;
  }, kickParentPush, (before) => saveReview(before, () => sendBackCloud(client, periodId, sent.ids, sent.note)));
}

function findMission(id) {
  return (state?.missions || []).find((item) => item.id === id) || null;
}

function childName(id) {
  return childById(state, id)?.name || "Barnet";
}

function missionPlacedText(id) {
  const mission = findMission(id);
  return mission?.instanceId ? "Den ekstra oppgaven ligger i listen din under Oppgaver." : "Den ekstra oppgaven kommer i listen din neste uke.";
}

function readMissionForm(form) {
  const value = (name) => form.querySelector(`[name="${name}"]`)?.value ?? "";
  return { title: value("title"), solution: value("solution"), priceKr: value("price") };
}

// Supabase-klienten lages først når den trengs, hvis den ikke kunne lages ved oppstart.
async function loginClient() {
  try {
    if (!client) client = await createClient(window.KRYSSAV_CONFIG.supabaseUrl.trim(), window.KRYSSAV_CONFIG.supabaseAnonKey.trim());
    return true;
  } catch {
    ui.error = "Fikk ikke kontakt med innloggingen. Prøv igjen om litt.";
    render();
    return false;
  }
}

async function googleLogin() {
  if (ui.busy || !(await loginClient())) return;
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: redirectUrl(), queryParams: { prompt: "select_account" } },
  });
  if (error) {
    ui.error = "Google-innloggingen åpnet ikke. Logg inn med e-post i stedet.";
    render();
  }
}

// Bytter steg på innloggingen. «Bruk en annen e-post» glemmer koden som er sendt.
function goLoginStep(step) {
  if (ui.busy || !["start", "adult", "child", "child-email"].includes(step)) return;
  setChildLogin(step === "child" || step === "child-email");
  if (step === "start") ui.pendingEmail = "";
  if (ui.loginStep === "code") {
    forgetPending();
    ui.codeSentAt = 0;
  }
  Object.assign(ui, { loginStep: step, error: "", notice: "" });
  render();
  window.scrollTo(0, 0);
  if (step !== "start") root.querySelector("main.login h1")?.focus({ preventScroll: true });
}

// Sender en kode på e-post. Kontoen lages hvis den ikke finnes, så en ny voksen logger inn på samme måte.
async function sendCode(raw) {
  // To trykk skal ikke sende to e-poster, og ikke dele ett token fra Turnstile (CODE-03).
  if (ui.busy) return;
  const email = String(raw || "").trim();
  if (!email) return;
  // «Send ny kode» er grå til det har gått et minutt. Supabase ville avvist den uansett.
  if (ui.loginStep === "code" && email === ui.pendingEmail && resendWait(ui.codeSentAt, Date.now()) > 0) return;
  if (!(await loginClient())) return;
  const again = ui.loginStep === "code";
  ui.busy = true;
  Object.assign(ui, { pendingEmail: email, error: "", notice: "" });
  render();
  let sent = false;
  try {
    const captcha = await captchaToken();
    // Uten emailRedirectTo bruker Supabase adressen nettleseren oppgir, og det er bare domenet.
    // Lenken i e-posten pekte da til https://nilsrle.github.io/ og ga 404 (AUTH-02, 1.20.3).
    const { error } = await client.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, captchaToken: captcha, emailRedirectTo: redirectUrl() },
    });
    sent = !error;
    if (error) ui.error = sendCodeError(error);
  } catch (error) {
    ui.error = sendCodeError(error);
  } finally {
    ui.busy = false;
  }
  if (sent) {
    Object.assign(ui, { loginStep: "code", codeSentAt: Date.now() });
    rememberPending(email, ui.codeSentAt);
    if (again) ui.notice = "Ny kode er sendt. Bruk den nyeste.";
  }
  render();
  if (sent) document.querySelector("#login-code")?.focus({ preventScroll: true });
}

// Koden fra e-posten. Når den stemmer, melder Supabase innloggingen, og onAuthStateChange laster familien.
async function verifyCode(form) {
  if (ui.busy) return;
  // Koden fra Supabase er bare sifre. Resten tas bort, så «Koden din er 123 456» limt inn virker.
  const token = String(form.elements.namedItem("token")?.value || "").replace(/\D/g, "");
  if (!ui.pendingEmail) {
    goLoginStep(ui.childLogin ? "child-email" : "adult");
    return;
  }
  if (!token) {
    ui.error = "Skriv koden fra e-posten.";
    render();
    return;
  }
  if (!(await loginClient())) return;
  ui.busy = true;
  ui.error = "";
  const button = form.querySelector("button[type='submit']");
  if (button) {
    button.disabled = true;
    button.textContent = "Logger inn …";
  }
  try {
    const { error } = await client.auth.verifyOtp({ email: ui.pendingEmail, token, type: "email" });
    if (error) ui.error = verifyCodeError(error);
  } catch (error) {
    ui.error = verifyCodeError(error);
  } finally {
    ui.busy = false;
  }
  if (ui.error && ui.authView === "login") {
    render();
    document.querySelector("#login-code")?.focus({ preventScroll: true });
  }
}

// Teller ned på «Send ny kode» uten å tegne hele siden på nytt, så det som er skrevet, blir stående.
let resendTimer = null;
function tickResend() {
  const button = root.querySelector("[data-action='resend-code']");
  const wait = button ? resendWait(ui.codeSentAt, Date.now()) : 0;
  if (button) {
    button.disabled = wait > 0;
    button.textContent = resendLabel(wait);
  }
  if (wait > 0 && !resendTimer) resendTimer = setInterval(tickResend, 1000);
  if (wait === 0 && resendTimer) {
    clearInterval(resendTimer);
    resendTimer = null;
  }
}

// «Se etter invitasjon» på velkomsten. claim_membership henter invitasjonene på nytt.
async function recheckInvites() {
  if (ui.busy) return;
  const userId = session?.user.id;
  const draft = root.querySelector('[data-form="join-code"] input')?.value;
  Object.assign(ui, { error: "", notice: "" });
  await queueRefresh();
  if (userId !== session?.user.id || ui.authView !== "denied" || ui.invites.length || ui.error) return;
  const button = root.querySelector('[data-action="recheck"]');
  if (!button) return;
  const panel = button.closest("details");
  panel.open = true;
  panel.querySelector("input").value = draft || "";
  panel.querySelector('[role="status"]').textContent = "Ingen invitasjon ennå. Sjekk at familien har invitert riktig e-postadresse.";
  button.focus();
}

// Cloudflare Turnstile (CAPTCHA) foran e-postkoden og koden fra en voksen.
// Av når turnstileSiteKey i config.js er tom. Hvert token brukes bare én gang, så hver innlogging får et nytt.
// Feiler Turnstile, sendes innloggingen uten token, og Supabase avgjør. Er CAPTCHA på der, avvises den
// med en feil som nevner captcha. Er den ikke på ennå, virker innloggingen som før.
const TURNSTILE_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let turnstileScript = null;
// Kallene står i kø. Hvert kall får sitt eget token, fordi Supabase bare godtar et token én gang (CODE-03).
let captchaQueue = Promise.resolve();

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!turnstileScript) {
    turnstileScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = TURNSTILE_URL;
      script.async = true;
      script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("captcha")));
      script.onerror = () => {
        turnstileScript = null;
        script.remove();
        reject(new Error("captcha"));
      };
      document.head.append(script);
    });
  }
  return turnstileScript;
}

function captchaToken() {
  const sitekey = String(window.KRYSSAV_CONFIG?.turnstileSiteKey || "").trim();
  if (!sitekey) return Promise.resolve(undefined);
  const next = captchaQueue.then(() => solveCaptcha(sitekey)).catch(() => undefined);
  captchaQueue = next;
  return next;
}

async function solveCaptcha(sitekey) {
  const turnstile = await loadTurnstile();
  let box = document.getElementById("captcha");
  if (!box) {
    box = document.createElement("div");
    box.id = "captcha";
    document.body.append(box);
  }
  return new Promise((resolve, reject) => {
    let widget = null;
    const finish = (fn) => (value) => {
      clearTimeout(timer);
      setTimeout(() => {
        if (widget !== null) turnstile.remove(widget);
      });
      fn(value);
    };
    const fail = finish(() => reject(new Error("captcha")));
    const timer = setTimeout(fail, 120000);
    try {
      widget = turnstile.render(box, {
        sitekey,
        appearance: "interaction-only",
        callback: finish(resolve),
        "error-callback": () => {
          fail();
          return true;
        },
        "expired-callback": fail,
        "timeout-callback": fail,
      });
    } catch {
      fail();
    }
  });
}

// Hold skjemaet åpent ved feil. Ingen familiekode lagres i nettleserens lagring.
function formProblem(form, message, field) {
  const panel = form.closest("details");
  if (panel) panel.open = true;
  let note = form.querySelector('[role="alert"]');
  if (!note) {
    note = document.createElement("div");
    note.className = "note";
    note.tabIndex = -1;
    note.setAttribute("role", "alert");
    form.querySelector('button[type="submit"]').before(note);
  }
  note.textContent = message;
  (field || note).focus();
}

// Kode fra en voksen. Uten innlogging blir telefonen først en konto uten e-post.
// Feiler koden, er telefonen fortsatt logget inn, og kan prøve igjen uten å lage en ny konto.
async function joinWithCode(form) {
  const field = form.elements.namedItem("code");
  const code = field.value.trim();
  const wasSignedIn = !!session;
  // Feiler koden før telefonen er logget inn, vises feilen i steget for barnet.
  if (!session) ui.loginStep = "child";
  if (!code) {
    formProblem(form, "Skriv koden du har fått.", field);
    return;
  }
  if (ui.busy) return;
  ui.busy = true;
  bootstrapping = true;
  let message = "";
  try {
    if (!client) client = await createClient(window.KRYSSAV_CONFIG.supabaseUrl.trim(), window.KRYSSAV_CONFIG.supabaseAnonKey.trim());
    if (!session) {
      const captcha = await captchaToken();
      const { data, error } = await client.auth.signInAnonymously({ options: { captchaToken: captcha } });
      if (error || !data?.session) message = codeLoginError(error);
      else session = data.session;
    }
    if (session) {
      const { data, error } = await client.rpc("redeem_code", { p_code: code });
      if (error) message = missingFunction(error) ? OUTDATED_CODES : sentence(error.message);
      else if (!data?.ok) message = data?.message || "Koden virket ikke. Be en voksen om en ny kode.";
      else {
        localStorage.setItem(FAMILY_KEY, data.family_id);
        Object.assign(ui, { childId: null, tab: null, screen: null, joinCode: null, invite: null, paired: null, settingsOpen: false, missionFormOpen: false, missionReply: null, morePage: null, addWay: null, error: "" });
        ui.notice = data.role === "parent" ? "Du er med i familien som forelder." : "Du er med i familien.";
      }
    }
  } catch {
    message = "Fikk ikke kontakt med innloggingen. Prøv igjen om litt.";
  } finally {
    bootstrapping = false;
    ui.busy = false;
  }
  // Ny anonym økt går til telefonvisningen også ved feil. Eksisterende skjema kan stå.
  if (session && (!wasSignedIn || !message)) await queueRefresh();
  if (message) {
    const current = root.querySelector('[data-form="join-code"]');
    if (current && (current === form || (!wasSignedIn && ui.anonymous))) {
      const input = current.elements.namedItem("code");
      input.value = code;
      formProblem(current, message, input);
    } else {
      ui.error = message;
      render();
    }
  }
}

// Paringstall (1.22.0). Telefonen til barnet logger inn uten e-post og får et tall med seks sifre.
// En forelder skriver tallet under Mer og velger barnet. Telefonen spør databasen hvert tredje sekund,
// viser familien og barnet når tallet er skrevet inn, og blir med når noen trykker «Ja» på den.
function setPairing(pairing) {
  ui.pairing = pairing;
  if (pairing?.number) localStorage.setItem(PAIRING_KEY, JSON.stringify({ number: pairing.number, expiresAt: pairing.expiresAt }));
  else if (!pairing) localStorage.removeItem(PAIRING_KEY);
  pollPairing();
}

function resumePairing() {
  if (ui.pairing) {
    pollPairing();
    return;
  }
  const saved = readPairing(localStorage.getItem(PAIRING_KEY), Date.now());
  if (saved) setPairing({ ...saved, until: clockTime(new Date(saved.expiresAt).toISOString()), status: "waiting" });
}

async function startPairing() {
  if (ui.busy) return;
  ui.busy = true;
  bootstrapping = true;
  let message = "";
  render();
  try {
    if (!client) client = await createClient(window.KRYSSAV_CONFIG.supabaseUrl.trim(), window.KRYSSAV_CONFIG.supabaseAnonKey.trim());
    if (!session) {
      const captcha = await captchaToken();
      const { data, error } = await client.auth.signInAnonymously({ options: { captchaToken: captcha } });
      if (error || !data?.session) message = codeLoginError(error, "Fikk ikke laget et tall. Prøv igjen om litt.");
      else session = data.session;
    }
    if (session) {
      const { data, error } = await client.rpc("start_pairing");
      if (error) message = missingFunction(error) ? OUTDATED_PAIRING : sentence(error.message);
      else {
        const expiresAt = Date.parse(data.expires_at);
        ui.error = "";
        setPairing({ number: data.number, expiresAt, until: clockTime(data.expires_at), status: "waiting" });
      }
    }
  } catch {
    message = "Fikk ikke kontakt med innloggingen. Prøv igjen om litt.";
  } finally {
    bootstrapping = false;
    ui.busy = false;
  }
  // Feiler det før telefonen er logget inn, vises feilen i steget for barnet.
  if (!session) ui.loginStep = "child";
  if (message) ui.error = message;
  if (session && ui.authView !== "denied") await queueRefresh();
  else render();
  root.querySelector("main.login h1")?.focus({ preventScroll: true });
}

let pairingTimer = 0;
function pollPairing() {
  clearTimeout(pairingTimer);
  if (!ui.pairing || ui.pairing.status === "expired") return;
  pairingTimer = setTimeout(checkPairing, PAIRING_POLL_MS);
}

async function checkPairing() {
  const pairing = ui.pairing;
  if (!pairing || !session || !client) return;
  // Er telefonen med i en familie, eller viser appen noe annet, trengs ikke tallet.
  if (ui.authView === "app") {
    setPairing(null);
    return;
  }
  if (document.hidden || ui.busy) {
    pollPairing();
    return;
  }
  let data = null;
  try {
    const result = await client.rpc("pairing_status");
    if (!result.error) data = result.data;
  } catch {
    // Uten nett prøver telefonen igjen om litt.
  }
  if (ui.pairing !== pairing) return;
  if (data) {
    const before = pairing.status;
    const shown = `${pairing.familyName}|${pairing.childName}|${pairing.parentName}`;
    if (data.status === "offered") {
      Object.assign(pairing, { status: "offered", familyName: data.family_name || "", childName: data.child_name || "", parentName: data.parent_name || "" });
    } else if (data.status === "waiting") {
      Object.assign(pairing, { status: "waiting", familyName: "", childName: "", parentName: "" });
    } else {
      pairing.status = "expired";
      localStorage.removeItem(PAIRING_KEY);
    }
    // Bare når noe er endret. Da får skjermleseren den nye overskriften, og en gammel beskjed er borte.
    if (pairing.status !== before || `${pairing.familyName}|${pairing.childName}|${pairing.parentName}` !== shown) {
      Object.assign(ui, { notice: "", error: "" });
      render();
      root.querySelector("main.login h1")?.focus({ preventScroll: true });
    }
  }
  pollPairing();
}

async function confirmPairing(accept) {
  if (ui.busy || !ui.pairing || !client) return;
  ui.busy = true;
  clearTimeout(pairingTimer);
  let message = "";
  let joined = null;
  try {
    const { data, error } = await client.rpc("confirm_pairing", { p_accept: accept });
    if (error) message = missingFunction(error) ? OUTDATED_PAIRING : sentence(error.message);
    else if (!data?.ok) {
      message = data?.message || "Tallet virker ikke lenger. Trykk «Nytt tall».";
      ui.pairing.status = "expired";
      localStorage.removeItem(PAIRING_KEY);
    } else if (data.accepted) joined = data.family_id;
  } catch {
    message = "Fikk ikke kontakt. Prøv igjen.";
  } finally {
    ui.busy = false;
  }
  if (message) {
    ui.error = message;
    render();
    pollPairing();
    return;
  }
  if (joined) {
    setPairing(null);
    localStorage.setItem(FAMILY_KEY, joined);
    Object.assign(ui, { childId: null, tab: null, screen: null, error: "", notice: "Du er med i familien." });
    await queueRefresh();
    return;
  }
  // «Nei»: tallet er slettet. Telefonen får et nytt, som den riktige voksne kan skrive inn.
  setPairing(null);
  await startPairing();
  ui.notice = "Telefonen ble ikke koblet til. Her er et nytt tall.";
  render();
}

// Forelderen skriver tallet fra telefonen til barnet og velger barnet.
async function offerPairing(form) {
  if (ui.busy) return;
  const number = String(form.elements.namedItem("number")?.value || "").replace(/[^0-9]/g, "");
  const childId = String(form.elements.namedItem("childId")?.value || "");
  if (number.length !== 6) {
    ui.error = "Skriv de seks sifrene som står på telefonen til barnet.";
    render();
    return;
  }
  ui.busy = true;
  try {
    const { data, error } = await client.rpc("offer_pairing", { p_family: familyId(), p_number: number, p_child: childId });
    if (error) ui.error = missingFunction(error) ? OUTDATED_PAIRING : sentence(error.message);
    else if (!data?.ok) ui.error = data?.message || "Tallet virket ikke. Sjekk tallet på telefonen.";
    else {
      Object.assign(ui, { error: "", notice: "", paired: { childName: data.child_name || childById(state, childId)?.name || "barnet", count: ui.codeMembers.length } });
      watchPairedPhone(ui.paired);
    }
  } catch {
    ui.error = "Fikk ikke kontakt. Prøv igjen.";
  } finally {
    ui.busy = false;
  }
  render();
}

// Til telefonen har sagt ja, ser appen etter den i listen hvert fjerde sekund, i høyst fem minutter.
function watchPairedPhone(paired, tries = 0) {
  setTimeout(async () => {
    // Tallet skrives inn på kortet «Telefonen til …» under Barna (fra 1.34.0).
    if (ui.paired !== paired || ui.tab !== "mer" || ui.screen?.type !== "child" || !session || !client) return;
    if (!document.hidden) {
      await loadFamilyAccounts();
      if (ui.paired !== paired) return;
      if (ui.codeMembers.length > paired.count) {
        Object.assign(ui, { paired: null, notice: `Telefonen til ${paired.childName} er koblet til.` });
        if (!ui.busy && !typing()) render();
        return;
      }
    }
    if (tries < 75) watchPairedPhone(paired, tries + 1);
  }, 4000);
}

// Ny familie. Den som oppretter den, blir forelder, og barnet blir det første barnet.
async function createFamily(form) {
  if (ui.busy) return;
  const field = (name) => String(form.elements.namedItem(name)?.value || "").trim();
  const name = field("familyName");
  const child = field("childName");
  ui.busy = true;
  try {
    const { data, error } = await client.rpc("create_family", { p_name: name, p_adult: field("adultName"), p_child: child });
    if (error) {
      formProblem(form, missingFunction(error) ? OUTDATED_CODES : sentence(error.message));
      return;
    }
    localStorage.setItem(FAMILY_KEY, data);
    Object.assign(ui, { childId: null, tab: null, screen: null, joinCode: null, invite: null, paired: null, settingsOpen: false, missionFormOpen: false, missionReply: null, morePage: null, addWay: null, preview: false, error: "" });
    ui.notice = `${name} er opprettet. Legg inn oppgavene til ${child} under Oppgaver.`;
  } finally {
    ui.busy = false;
  }
  await queueRefresh();
}

// Bytter til en annen familie kontoen er med i. Rollen kan være en annen der.
async function switchFamily(id) {
  const family = ui.families.find((item) => item.id === id);
  if (!family || id === familyId()) return;
  reloads.forget();
  localStorage.setItem(FAMILY_KEY, id);
  Object.assign(ui, { childId: null, tab: null, screen: null, joinCode: null, invite: null, paired: null, settingsOpen: false, missionFormOpen: false, missionReply: null, morePage: null, addWay: null, inviteAdultId: null, childAccounts: null, parentEmails: null, codeMembers: [], preview: false, reorder: false, expandedId: null, error: "" });
  ui.notice = family.name ? `Du ser nå ${family.name}.` : "";
  await queueRefresh();
}

// En kode for et barn eller en voksen. Den vises én gang. En kode for et barn gjelder i 15 minutter,
// en kode for en voksen i 5 (SEC-11). Den som bruker en kode for en voksen, blir forelder og ser alt,
// så appen spør først.
async function makeCode(who) {
  if (ui.busy || !familyId()) return;
  const parent = who === "parent";
  const child = parent ? null : childById(state, who);
  if (!parent && !child) {
    ui.error = "Velg hvem koden er for.";
    render();
    return;
  }
  if (parent && !confirm("Den som bruker koden, blir forelder og ser alt i familien. Koden gjelder i 5 minutter. Lag koden?")) return;
  ui.busy = true;
  try {
    const params = parent ? { p_family: familyId(), p_role: "parent" } : { p_family: familyId(), p_role: "child", p_child: child.id };
    const { data, error } = await client.rpc("create_join_code", params);
    if (error) {
      ui.joinCode = null;
      ui.error = missingFunction(error) ? OUTDATED_CODES : sentence(error.message);
    } else {
      ui.error = "";
      ui.joinCode = { code: data.code, role: parent ? "parent" : "child", label: parent ? "en voksen" : child.name, until: clockTime(data.expires_at) };
    }
  } finally {
    ui.busy = false;
  }
  render();
}

// Svar på en invitasjon (SEC-06). Nei takk fjerner e-posten fra familielisten.
async function answerInvite(family, accept, name) {
  if (ui.busy || !client || !family) return;
  if (!accept && !confirm(`Si nei takk til ${name || "familien"}? E-posten din fjernes fra listen deres.`)) return;
  ui.busy = true;
  try {
    const { data, error } = await client.rpc(accept ? "accept_invite" : "decline_invite", { p_family: family });
    if (error) {
      ui.error = missingFunction(error) ? OUTDATED_DATABASE : sentence(error.message);
      render();
      return;
    }
    if (accept) {
      localStorage.setItem(FAMILY_KEY, data?.family_id || family);
      Object.assign(ui, { childId: null, tab: null, screen: null, joinCode: null, invite: null, paired: null, settingsOpen: false, missionFormOpen: false, missionReply: null, morePage: null, addWay: null, preview: false });
      ui.notice = name ? `Du er med i ${name}.` : "Du er med i familien.";
    } else {
      ui.notice = "Du sa nei takk.";
    }
    ui.error = "";
  } finally {
    ui.busy = false;
  }
  await queueRefresh();
}

// Sletter et barn med alt som er barnets. I skyen gjør databasen det samlet (delete_child).
async function deleteChild(id) {
  const child = childById(state, id);
  if (!child || ui.busy) return;
  if (!confirm(`Slette ${child.name} for godt? Ukene, pengene, forslagene, sparemålene, kontoene og oppgavene bare ${child.name} har, slettes. Det kan ikke angres. Telefonen laster ned alt familien har først.`)) return;
  downloadBeforeDelete();
  if (mode !== "cloud") {
    await commit(() => {
      const result = removeChild(state, id);
      if (!result.ok) {
        ui.error = result.message;
        return false;
      }
      Object.assign(ui, { screen: null, childId: null, error: "" });
      ui.notice = `${child.name} er slettet.`;
    });
    return;
  }
  ui.busy = true;
  try {
    const { error } = await client.rpc("delete_child", { p_family: familyId(), p_child: id });
    if (error) {
      ui.error = missingFunction(error) ? OUTDATED_DATABASE : sentence(error.message);
      render();
      return;
    }
    Object.assign(ui, { screen: null, childId: null, error: "" });
    ui.notice = `${child.name} er slettet. Det som ble lastet ned, ligger på denne telefonen.`;
  } finally {
    ui.busy = false;
  }
  await queueRefresh();
}

// Sletter hele familien. Navnet må skrives, og databasen sjekker det samme (delete_family).
async function deleteFamily(typed) {
  if (ui.busy || mode !== "cloud" || !familyId() || !state) return;
  const name = String(state.familyName || "");
  if (String(typed || "").trim().toLowerCase() !== name.trim().toLowerCase()) {
    ui.error = `Skriv «${name}» for å slette familien.`;
    render();
    return;
  }
  if (!confirm(`Slette ${name}? Ingen kommer inn i familien lenger. En forelder kan angre i sju dager, og så slettes alt for godt. Telefonen laster ned alt familien har først.`)) return;
  downloadBeforeDelete();
  ui.busy = true;
  try {
    const { error } = await client.rpc("delete_family", { p_family: familyId(), p_name: typed });
    if (error) {
      ui.error = missingFunction(error) ? OUTDATED_DATABASE : sentence(error.message);
      render();
      return;
    }
    localStorage.removeItem(FAMILY_KEY);
    Object.assign(ui, { childId: null, tab: null, screen: null, joinCode: null, invite: null, paired: null, settingsOpen: false, missionFormOpen: false, missionReply: null, morePage: null, addWay: null, preview: false, error: "" });
    ui.notice = `${name} er slettet. Du kan angre i sju dager.`;
  } finally {
    ui.busy = false;
  }
  await queueRefresh();
}

// Henter tilbake en familie som er slettet de siste sju dagene (restore_family, fra 1.12.0).
async function restoreFamily(family, name) {
  if (ui.busy || !client || !family) return;
  ui.busy = true;
  try {
    const { data, error } = await client.rpc("restore_family", { p_family: family });
    if (error) {
      ui.error = missingFunction(error) ? OUTDATED_DATABASE : sentence(error.message);
      render();
      return;
    }
    localStorage.setItem(FAMILY_KEY, data?.family_id || family);
    Object.assign(ui, { childId: null, tab: null, screen: null, joinCode: null, invite: null, paired: null, settingsOpen: false, missionFormOpen: false, missionReply: null, morePage: null, addWay: null, preview: false, error: "" });
    ui.notice = name ? `${name} er hentet tilbake.` : "Familien er hentet tilbake.";
  } finally {
    ui.busy = false;
  }
  await queueRefresh();
}

// Før et barn eller familien slettes, lastes alt familien har ned, slik som under Mer → Konto og personvern.
// Filen lages av det som er lastet på denne telefonen, og sendes ingen steder.
function downloadBeforeDelete() {
  if (!state) return;
  const data = JSON.stringify(exportFamily(state, new Date().toISOString()), null, 2);
  download(`kryssav-${today()}-for-sletting.json`, data, "application/json");
}

function clockTime(iso) {
  return new Date(iso).toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Oslo" });
}

async function onSubmit(form) {
  const kind = form.dataset.form;
  if (kind === "set-bird") {
    const child = activeChild();
    const owner = childDraftOwner();
    if (!child || !owner) return;
    const data = new FormData(form);
    const name = String(data.get("birdName") || "").trim();
    const quiet = data.has("quiet");
    const personality = personalityId(data.get("personality"));
    if (name.length > 24) return;
    await commit(async () => {
      if (cloudChild()) await childDo("set_bird", { name, quiet, personality });
      else Object.assign(child, { birdName: name, birdQuiet: quiet, birdPersonality: personality });
      ui.notice = "Fuglen din er lagret.";
    });
    const closet = root.querySelector(".bird-closet");
    if (closet && owner === childDraftOwner()) {
      if (ui.error) {
        closet.open = true;
        const fields = closet.querySelector("form").elements;
        fields.namedItem("birdName").value = name;
        fields.namedItem("quiet").checked = quiet;
        fields.namedItem("personality").value = personality;
      } else {
        closet.querySelector("summary").focus({ preventScroll: true });
      }
    }
    return;
  }
  if (kind === "send-code") {
    const email = form.elements.namedItem("email");
    if (!email.validity.valid) {
      const note = form.querySelector("#login-email-error");
      note.textContent = email.validity.valueMissing ? "Skriv e-postadressen din." : "Sjekk e-postadressen. Den skal se ut som navn@eksempel.no.";
      note.hidden = false;
      email.setAttribute("aria-invalid", "true");
      email.focus();
      return;
    }
    await sendCode(email.value);
    return;
  }
  if (kind === "verify-code") {
    await verifyCode(form);
    return;
  }
  if (kind === "join-code") {
    await joinWithCode(form);
    return;
  }
  if (kind === "pair-phone") {
    await offerPairing(form);
    return;
  }
  if (kind === "create-family") {
    await createFamily(form);
    return;
  }
  if (kind === "switch-family") {
    await switchFamily(form.elements.namedItem("family")?.value);
    return;
  }
  if (kind === "make-code") {
    await makeCode(form.elements.namedItem("who")?.value);
    return;
  }
  if (kind === "delete-family") {
    await deleteFamily(form.elements.namedItem("confirm")?.value);
    return;
  }
  if (kind === "propose-mission") {
    if (ui.preview) {
      ui.notice = "Dette er bare en forhåndsvisning. Ingenting lagres.";
      render();
      return;
    }
    const child = activeChild();
    if (!child) return;
    const input = readMissionForm(form);
    rememberMission(input);
    await commit(async () => {
      const checked = validateMission(input);
      if (!changed(checked)) return false;
      if (cloudChild()) {
        await childDo("propose_mission", {
          title: checked.mission.title,
          problem: checked.mission.problem,
          solution: checked.mission.solution,
          price_kr: checked.mission.priceKr,
        });
      } else if (!changed(proposeMission(state, child.id, input))) {
        return false;
      }
      ui.missionDraft = null;
      ui.missionFormOpen = false;
      ui.notice = "Forslaget er sendt. En voksen svarer deg.";
    });
    return;
  }
  if (kind === "set-goal") {
    if (ui.preview) {
      ui.notice = "Dette er bare en forhåndsvisning. Ingenting lagres.";
      render();
      return;
    }
    const child = activeChild();
    if (!child) return;
    const input = { title: form.querySelector('[name="title"]').value, targetKr: form.querySelector('[name="target"]').value };
    const checked = validateGoal(input);
    if (!checked.ok) {
      const field = form.elements.namedItem(input.title.trim() ? "target" : "title");
      field.setCustomValidity(checked.message);
      field.reportValidity();
      return;
    }
    const owner = childDraftOwner();
    await commit(async () => {
      if (cloudChild()) {
        await childDo("set_goal", { title: checked.goal.title, target_kr: checked.goal.targetKr });
      } else if (!changed(setGoal(state, child.id, input))) {
        return false;
      }
      ui.notice = `Sparemålet er lagret: ${checked.goal.title}, ${formatKr(checked.goal.targetKr)}.`;
    });
    // Ved nettfeil kan barnet prøve igjen uten å skrive alt på nytt.
    const retry = root.querySelector('form[data-form="set-goal"]');
    if (ui.error && retry && owner && owner === childDraftOwner()) {
      retry.closest("details").open = true;
      retry.elements.namedItem("title").value = input.title;
      retry.elements.namedItem("target").value = input.targetKr;
    }
    return;
  }
  // Enter i motbudsfeltet sender motbudet. Uten feltet åpent skjer ingenting.
  if (kind === "mission-answer") {
    form.querySelector('[data-action="counter-mission"]')?.click();
    return;
  }
  if (kind === "add-chore") {
    await commit(() => {
      const result = upsertChore(state, { title: form.title.value, amountKr: form.amount.value, childId: activeChild()?.id });
      if (!changed(result)) return false;
      form.reset();
    });
    return;
  }
  if (kind === "add-duty") {
    await commit(() => {
      const result = upsertDuty(state, { title: form.title.value, childId: activeChild()?.id });
      if (!changed(result)) return false;
    });
    return;
  }
  if (form.matches(taskSelector) && (!canSaveTask(form) || form.querySelector("[type=submit]").disabled)) return;
  if (kind === "choices") return submitChoices(form);
  if (kind === "save-chore") {
    const input = readChoreForm(form);
    if (ui.screen.chore?.egetOmrade && !input.egetOmrade &&
        !confirm("Dette fjerner merkingen «Ditt område» hos barnet. Fortsette?")) return;
    // Skjemaet gjelder alle like kopier på raden. Blir det færre ganger, spør appen først (fra 1.24.0).
    const now = input.id ? choreCopies(state, input.id).length : 0;
    const wanted = parseTimes(input.times);
    if (wanted != null && now > wanted) {
      const fewer = now - wanted;
      const question = `Oppgaven står ${now} ganger i uken nå. Ta bort ${fewer === 1 ? "én gang" : `${fewer} ganger`}? `
        + `Den åpne uken mister ${fewer === 1 ? "den" : "dem"}, og en gang som ikke er påbegynt, går først. Det som er sendt inn, beholdes.`;
      if (!confirm(question)) return;
    }
    await commit(before => {
      const result = saveChoreRow(state, input);
      if (!changed(result)) return false;
      for (const chore of result.chores) {
        const missed = missingChoreAmount(before, state, chore);
        if (missed) throw new Error(`Beløpet for ${missed.title} ble ikke med i det som sendes til Supabase.`);
      }
      ui.screen = null;
    });
    return;
  }
  if (kind === "save-duty") {
    await commit(() => {
      const result = upsertDuty(state, {
        id: form.dataset.id || undefined,
        position: form.dataset.position === "" ? undefined : Number(form.dataset.position),
        title: form.title.value,
        childId: form.querySelector('[name="who"]')?.value || null,
      });
      if (!changed(result)) return false;
      ui.screen = null;
    });
    return;
  }
  if (kind === "save-child") {
    const previous = ui.screen;
    let added = null;
    await commit(() => {
      const result = upsertChild(state, readChildForm(form));
      if (!changed(result)) return false;
      chooseChild(result.child.id);
      ui.notice = form.dataset.id ? `${result.child.name} er lagret.` : `${result.child.name} er lagt til. Legg inn oppgaver under Oppgaver.`;
      if (!form.dataset.id && mode === "cloud") added = result.child;
    }, () => {
      // Barnet er lagret. Skjermen står åpen og spør om barnet skal ha appen på sin egen telefon (1.34.0).
      ui.screen = previous?.fromParent || null;
      if (added) {
        ui.screen = { type: "child", child: childById(state, added.id) || added, fresh: true };
        Object.assign(ui, { addWay: null, joinCode: null, invite: null, paired: null });
      }
    });
    if (ui.screen !== previous && !added) focusFamilyRow(previous);
    if (added && ui.screen?.fresh) {
      window.scrollTo(0, 0);
      const head = root.querySelector("#child-phone h3");
      head?.setAttribute("tabindex", "-1");
      head?.focus({ preventScroll: true });
    }
    return;
  }
  // Pause eller ferieuke for et barn (F-01). Barnet får uken på pause neste gang listen lages.
  if (kind === "save-pause") {
    await commit(() => {
      const from = form.querySelector('[name="pauseFrom"]')?.value || "";
      const until = form.querySelector('[name="pauseUntil"]')?.value || "";
      const result = setPause(state, form.dataset.id, from, until, today());
      if (!changed(result)) return false;
      // Skjemaet for barnet står åpent. Det skal vise pausen som ble lagret.
      if (ui.screen?.type === "child") ui.screen.child = result.child;
      ui.notice = `${result.child.name} har pause fra ${formatShortDate(from)} til ${formatShortDate(until)}.`;
    });
    return;
  }
  if (kind === "existing-parent") {
    const email = form.elements.namedItem("email").value;
    const name = form.elements.namedItem("displayName").value.trim();
    await commit(() => {
      const accountRef = "email:" + email;
      const adults = adultsOf(state);
      if (!name || !ui.parentEmails?.includes(email) || adults.length >= MAX_ADULTS ||
          adults.some(a => a.accountRef === accountRef)) {
        ui.error = "Sjekk navnet og at kontoen er en ledig foreldrekonto.";
        return false;
      }
      state.adults = [...adults, { name, accountRef, position: Math.max(-1, ...adults.map(a => a.position)) + 1, id: "v-" + crypto.randomUUID() }];
      ui.notice = "Forelderen er lagt til. Betalingsavtalene er uendret.";
    });
    return;
  }
  if (kind === "save-settings") {
    const previous = ui.screen;
    await commit(() => {
      const result = applySettingsForm(form);
      if (!result) return false;
      ui.notice = form.dataset.page === "varsler" ? "Påminnelsen er lagret." : "Familien er lagret.";
    }, () => {
      if (previous?.type === "parent") ui.screen = null;
    });
    if (previous && !ui.screen) focusFamilyRow(previous);
    return;
  }
  if (kind === "add-email") {
    let added = null;
    await commit(() => {
      const email = form.email.value.trim().toLowerCase();
      if (!email.includes("@")) {
        ui.error = "Skriv en ekte e-postadresse.";
        return false;
      }
      const role = form.elements.namedItem("role").value === "child" ? "child" : "parent";
      if (role !== "parent" && ownEmail(email)) {
        ui.error = "Du kan ikke gjøre din egen konto til en barnekonto. Be en annen forelder gjøre det.";
        return false;
      }
      const childId = role === "child" ? form.childId?.value || null : null;
      if (role === "child" && !childById(state, childId)) {
        ui.error = "Fant ikke barnet. Gå tilbake til Barna og prøv igjen.";
        return false;
      }
      // En forelder blir ikke barn, og et barn blir ikke forelder, fordi e-posten skrives på feil sted (1.34.0).
      const existing = state.allowedEmails.find((item) => item.email === email);
      if (existing && existing.role !== role) {
        ui.error = existing.role === "parent"
          ? `${email} er allerede forelder i familien. Skal den bli en barnekonto, fjern tilgangen først under Familien.`
          : `${email} er allerede en barnekonto. Skal den bli forelder, fjern tilgangen først under Familien.`;
        return false;
      }
      const adultId = role === "parent" ? form.elements.namedItem("adultId")?.value : "";
      const adult = adultId ? adultById(state, adultId) : null;
      const accountRef = `email:${email}`;
      if (adultId && (!adult || adultsOf(state).some((item) => item.id !== adultId && item.accountRef === accountRef))) {
        ui.error = "Kontoen kan ikke kobles til denne forelderen. Sjekk koblingen under Familien.";
        return false;
      }
      if (role === "parent" && (existing || ownEmail(email) || ui.parentEmails?.includes(email))) {
        ui.error = "E-postadressen er allerede med eller invitert. Se under Foreldre.";
        return false;
      }
      const displayName = adult?.name ?? form.elements.namedItem("displayName").value.trim();
      if (role === "parent" && (!displayName || displayName.length > 40)) {
        ui.error = "Skriv navnet på forelderen (1–40 tegn).";
        return false;
      }
      if (displayName.length > LIMITS.accountNameChars) {
        ui.error = `Navnet kan ha ${LIMITS.accountNameChars} tegn.`;
        return false;
      }
      if (!state.allowedEmails.some((item) => item.email === email) && state.allowedEmails.length >= LIMITS.accounts) {
        ui.error = `Familien kan ha høyst ${LIMITS.accounts} kontoer.`;
        return false;
      }
      state.allowedEmails = state.allowedEmails.filter((item) => item.email !== email);
      state.allowedEmails.push({ email, role, displayName, childId, ...(role === "parent" ? { createParent: true } : {}) });
      if (adult) state.adults = adultsOf(state).map((item) => item.id === adult.id ? { ...item, accountRef } : item);
      added = email;
    }, () => {
      ui.invite = added;
      ui.inviteAdultId = null;
    });
    if (added && ui.invite === added) root.querySelector(".invite-share")?.scrollIntoView({ block: "nearest" });
    return;
  }
  if (kind === "approve") {
    // En beskjed er skrevet på en rad, men ikke sendt. Spør før alt godkjennes.
    const unsent = [...form.querySelectorAll("textarea[name^='note-']")].some((field) => field.value.trim());
    if (unsent && !confirm("Du har skrevet en beskjed på en oppgave, men ikke sendt den tilbake. Godkjenne alt likevel?")) return;
    await approveWeek(form.dataset.period, form.thanks?.value || "");
  }
}

// Skjemaene under Mer oppdaterer bare feltene som finnes på den åpne siden.
function readSettings(form) {
  const field = (name) => form.elements.namedItem(name);
  return {
    reminderWeekday: field("reminderWeekday")?.value ?? state.settings.reminderWeekday,
    reminderHour: field("reminderHour")?.value ?? state.settings.reminderHour,
    autoSubmit: field("autoSubmit") ? field("autoSubmit").checked : state.settings.autoSubmit,
  };
}

// Bare den åpne foreldreraden eller de felles innstillingene endres.
function readFamily(form) {
  const field = (name) => form.elements.namedItem(name);
  return {
    name: field("familyName")?.value ?? state.familyName,
    adults: adultsOf(state).map((adult) => ({
      id: adult.id,
      name: field(`adultName-${adult.id}`)?.value ?? adult.name,
      accountRef: field(`adultAccount-${adult.id}`)?.value ?? adult.accountRef,
    })),
  };
}

// Lagrer familien og påminnelsen. Gir false og viser feilen hvis noe mangler.
function applySettingsForm(form) {
  const result = updateFamily(state, readFamily(form));
  if (!changed(result)) return false;
  updateSettings(state, readSettings(form));
  return result;
}

function focusFamilyRow(previous) {
  if (ui.morePage !== "familien" || !["child", "parent"].includes(previous?.type)) return;
  const id = previous.child?.id || previous.id;
  const selector = id ? `[data-action="edit-${previous.type}"][data-id="${CSS.escape(id)}"]` : '[data-action="new-child"]';
  const row = root.querySelector(selector);
  row?.focus({ preventScroll: true });
  row?.scrollIntoView({ block: "nearest" });
}

function chooseChild(id) {
  if (!id) return;
  ui.childId = id;
  localStorage.setItem("kryssav-barn", id);
}

function startConfetti() {
  const canvas = document.querySelector("#confetti");
  if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const context = canvas.getContext("2d");
  const pieces = Array.from({ length: 36 }, () => ({
    x: Math.random(),
    y: Math.random() * -0.2,
    s: 4 + Math.random() * 6,
    v: 0.004 + Math.random() * 0.008,
    color: ["#ffc83d", "#ff7455", "#ffb3c0", "#3cb371", "#fff"][Math.floor(Math.random() * 5)],
  }));
  let frame = 0;
  const tick = () => {
    if (!document.body.contains(canvas) || frame > 80) return;
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const piece of pieces) {
      piece.y += piece.v;
      context.fillStyle = piece.color;
      context.fillRect(piece.x * canvas.width, piece.y * canvas.height, piece.s, piece.s * 0.6);
    }
    frame += 1;
    requestAnimationFrame(tick);
  };
  tick();
}

function refreshInstall() {
  if (root.querySelector("[data-install-slot]")) appView.updateInstall(viewModel());
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installer.offer(event);
  refreshInstall();
});

window.addEventListener("appinstalled", () => {
  installer.installed();
  refreshInstall();
});

window.matchMedia("(display-mode: standalone)").addEventListener?.("change", refreshInstall);

// Telefonen kan ha sovet med appen åpen. Da kan sanntid ha falt ut, og listen lastes på nytt.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && mode === "cloud" && session && state) scheduleReload();
});

if ("serviceWorker" in navigator) {
  // Et trykk på et varsel mens appen er åpen (se sw.js).
  navigator.serviceWorker.addEventListener("message", (event) => {
    const data = event.data;
    if (data?.type !== "kryssav-varsel") return;
    openFromPush(String(data.tab || ""), String(data.family || ""));
  });
  // En ny worker tar over nettverkstrafikken straks. Den åpne siden
  // beholder modulene sine til neste navigasjon, også under oppstart.
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {});
  });
  // Klar på forhånd, så «Slå på varsler» kan spørre telefonen med en gang etter trykket.
  navigator.serviceWorker.ready.then((registration) => {
    pushRegistration = registration;
  });
}

// Inne i en annen side starter ikke appen (SEC-14). Se renderFramed i render.js.
if (window.self === window.top) {
  boot();
} else {
  root.innerHTML = renderFramed(location.origin + location.pathname);
}
