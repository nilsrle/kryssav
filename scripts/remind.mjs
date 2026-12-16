// Påminnelsesjobben. Workeren i Cloudflare starter den to ganger i timen (OPS-03). Den gjør det som må skje
// også når ingen åpner appen:
// 1. maintain_periods lukker uker som er over, og lager de nye.
// 2. purge_deleted_families sletter for godt familier som ble slettet for mer enn sju dager siden.
// 3. Fra 1.32.0: påminnelsene som varsler på telefonen. Jobben leser det den trenger, regner ut hvem som skal
//    ha en påminnelse nå (reminderPlan og payerReminders i js/logic.js), og gir listen til queue_reminders.
//    Databasen merker hver påminnelse og legger den i køen i samme transaksjon, så den kommer høyst én gang.
//    Så kaller jobben sendefunksjonen send-push, som sender det som ligger i køen.
// 4. reminder_ran lagrer når jobben kjørte. Foreldrene ser tidspunktet under Varsler.
import { osloHour, osloToday, payerReminders, reminderPlan, weekdayOf } from "../js/logic.js";
import { stateFromTables } from "../js/map.js";
import { PAGE_SIZE, readAllPages } from "../js/storage.js";
import { functionUrl, keyHeaders, publicError, restBase, restErrorHint, restFailure, restJson } from "./rest.mjs";

const url = process.env.SUPABASE_URL || "";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!url || !key) {
  // En kjøring i Actions uten hemmeligheter skal bli rød, så ingen tror at jobben virker. En kjøring
  // lokalt gir bare en advarsel.
  const inActions = process.env.GITHUB_ACTIONS === "true";
  console.log(`::${inActions ? "error" : "warning"}::SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY mangler under Settings → Secrets and variables → Actions. Ukene er ikke lukket.`);
  process.exit(inActions ? 1 : 0);
}

const api = restBase(url);

// Loggen er offentlig (FUGL-03). En feil som ikke er fanget, skrives med publicError: operasjonen,
// HTTP-statusen og en kjent feilkode, aldri svarteksten. Kjøringen blir rød.
function fail(error) {
  console.log(`::error::Påminnelsen stoppet: ${publicError(error)}`);
  const hint = restErrorHint(error);
  if (hint) console.log(`::error::${hint}`);
  process.exit(1);
}
process.on("uncaughtException", fail);
process.on("unhandledRejection", fail);

const FETCH_TIMEOUT_MS = 30000;
const QUEUE_BATCH = 1000;

async function rpc(name, body = {}) {
  const response = await fetch(`${api}/rpc/${name}`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { ...keyHeaders(key), Prefer: "return=representation" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw await restFailure(`rpc/${name}`, response);
  if (response.status === 204) return null;
  return restJson(`rpc/${name}`, response);
}

// Leser hele tabellen side for side. Content-Range «0-999/1234» sier hvor mange rader det er i alt.
// filter er et filter fra PostgREST, for eksempel «&paid=eq.false». columns er kolonnene som trengs.
function restAll(table, order, filter = "", columns = "*") {
  return readAllPages(async (from) => {
    const path = `${table}?select=${columns}${filter}&order=${order}&offset=${from}&limit=${PAGE_SIZE}`;
    const response = await fetch(`${api}/${path}`, {
      headers: { ...keyHeaders(key), Prefer: "count=exact" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) throw await restFailure(table, response);
    const total = Number((response.headers.get("content-range") || "").split("/")[1]);
    return { rows: await restJson(table, response), total };
  });
}

// Feiler denne, blir kjøringen rød, og tidspunktet lagres ikke. Da får foreldrene en gul stripe etter tre timer.
await rpc("maintain_periods").catch(fail);

// Fra 1.12.0. Med en eldre database blir det en advarsel, og loggen sier hva som må gjøres.
// Loggen har bare tallet, aldri navn eller id-er.
const purged = await rpc("purge_deleted_families").catch((error) => {
  console.log(`::warning::Slettede familier er ikke slettet for godt. ${restErrorHint(error) || publicError(error)}`);
  return null;
});
if (typeof purged === "number" && purged > 0) {
  console.log(`Slettet for godt: ${purged} ${purged === 1 ? "familie" : "familier"}.`);
}

const now = new Date();
const today = osloToday(now);
const hour = osloHour(now);

// PERF-05: jobben kjører flere ganger i timen. Den leser bare det den trenger: oppgavene som fortsatt er
// åpne (uten bilder og tekst), dagens påminnelser og utbetalingene som ikke er betalt. Ukene og katalogen
// trengs ikke, for uken regnes fra barnets plan (periodForDate), og etter maintain_periods er bare dagens
// uker åpne. Feiler lesingen, blir kjøringen rød, og tidspunktet lagres ikke.
const INSTANCE_COLUMNS = "id,family_id,period_id,origin_period_id,child_id,status,checked";
let rows;
try {
  rows = await Promise.all([
    restAll("families", "id"),
    restAll("adults", "family_id,id"),
    restAll("children", "position,id"),
    restAll("chore_instances", "id", "&status=eq.open", INSTANCE_COLUMNS),
    restAll("reminder_log", "child_id,day", `&day=eq.${today}`, "family_id,child_id,day"),
    restAll("payouts", "id", "&paid=eq.false"),
    restAll("pay_reminders", "payout_id", "", "payout_id,family_id"),
  ]);
} catch (error) {
  fail(error);
}
const [allFamilies, adults, children, instances, reminders, unpaid, payReminders] = rows;
// En slettet familie får ingen påminnelser i de sju dagene den kan hentes tilbake (fra 1.12.0).
const families = allFamilies.filter((family) => !family.deleted_at);
const inFamily = (list, familyId) => list.filter((row) => row.family_id === familyId);

// Repoet er offentlig, og loggen fra Actions kan leses av alle. Loggen har derfor bare tall: aldri navn,
// id-er eller hvorfor et barn ikke fikk påminnelse (det sier hvor barnet bor). En feil i én familie
// stopper ikke de andre.
let errors = 0;
let childCount = 0;
const items = [];
for (const family of families) {
  try {
    const state = stateFromTables({
      family,
      adults: inFamily(adults, family.id),
      children: inFamily(children, family.id),
      chores: [],
      duties: [],
      periods: [],
      instances: inFamily(instances, family.id),
      payouts: inFamily(unpaid, family.id),
      dutyChecks: [],
      reminders: inFamily(reminders, family.id),
      emails: [],
    });
    childCount += state.children.length;
    // Påminnelsen til barnet: bare til barnet, på barnets tid.
    for (const child of state.children) {
      const plan = reminderPlan(state, child.id, today, hour, weekdayOf(today));
      if (!plan.send) continue;
      items.push({ kind: "child", family_id: family.id, child_id: child.id, day: today, title: plan.title, body: plan.body });
    }
    // Ukelønn som ikke er betalt: til de voksne, på familiens tid, én gang per utbetaling.
    const sent = inFamily(payReminders, family.id).map((row) => row.payout_id);
    for (const plan of payerReminders(state, today, hour, sent)) {
      items.push({ kind: "payer", family_id: family.id, payout_ids: plan.payoutIds, title: plan.title, body: plan.body });
    }
  } catch (error) {
    errors += 1;
    console.log(`::warning::En familie ble hoppet over. ${publicError(error)}`);
  }
}

// Databasen legger i køen bare til den som har slått på varsler, og merker bare det den la i køen. Med en
// database eldre enn 1.32.0 blir det en advarsel, og ingenting merkes. queue_reminders tar høyst 1000 per kall.
const queued = { children: 0, payers: 0 };
for (let start = 0; start < items.length; start += QUEUE_BATCH) {
  const chunk = items.slice(start, start + QUEUE_BATCH);
  let missing = false;
  const answer = await rpc("queue_reminders", { p_items: chunk }).catch((error) => {
    console.log(`::warning::Påminnelsene er ikke sendt. ${restErrorHint(error) || publicError(error)}`);
    if (error?.status === 404 || error?.code === "PGRST202") missing = true;
    return null;
  });
  if (missing) break;
  if (answer && typeof answer === "object") {
    queued.children += Number(answer.children) || 0;
    queued.payers += Number(answer.payers) || 0;
  }
}

// Sendefunksjonen sender det som ligger i køen: påminnelsene over, og det appen ikke fikk sendt selv.
// Den godtar service-nøkkelen fra 1.32.0. Avviser den nøkkelen, blir kjøringen rød til slutt, fordi
// ingen påminnelser kommer frem før det er rettet. Andre feil gir en advarsel, og neste kjøring prøver igjen.
let rejected = false;
let delivered = null;
try {
  const response = await fetch(functionUrl(url, "send-push"), {
    method: "POST",
    body: "{}",
    headers: keyHeaders(key),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (response.ok) {
    delivered = await restJson("send-push", response);
  } else {
    response.body?.cancel?.().catch(() => {});
    if (response.status === 401 || response.status === 403) {
      rejected = true;
      console.log(`::error::Sendefunksjonen avviste nøkkelen (send-push → ${response.status}). Legg ut send-push fra 1.32.0 på nytt, og sjekk at SUPABASE_SERVICE_ROLE_KEY er en secret-nøkkel (sb_secret_...) eller service_role fra samme prosjekt.`);
    } else {
      const hint = response.status === 503 ? " Varsler er ikke satt opp: VAPID-nøklene mangler i Supabase." : "";
      console.log(`::warning::Varslene er ikke sendt nå (send-push → ${response.status}). Neste kjøring prøver igjen.${hint}`);
    }
  }
} catch (error) {
  console.log(`::warning::Varslene er ikke sendt nå. ${publicError(error)} Neste kjøring prøver igjen.`);
}

// OPS-03 (fra 1.14.0). Med en eldre database blir det bare en advarsel.
await rpc("reminder_ran").catch((error) => {
  console.log(`::warning::Tidspunktet for siste kjøring er ikke lagret. ${restErrorHint(error) || publicError(error)}`);
});

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
console.log(`Ukene er oppdatert. ${plural(families.length, "familie", "familier")}, ${childCount} barn.`);
console.log(`Påminnelser i kø: ${queued.children} til barn og ${queued.payers} om betaling.`);
if (delivered && typeof delivered === "object") {
  const count = (value) => Number(value) || 0;
  console.log(`Varsler: ${count(delivered.sent)} sendt, ${count(delivered.failed)} feilet, ${count(delivered.removed)} telefoner fjernet.`);
}
if (errors) {
  console.log(`::error::${plural(errors, "familie", "familier")} ble hoppet over. Se advarslene over.`);
}
if (errors || rejected) process.exit(1);
