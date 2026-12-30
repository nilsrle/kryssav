import { DEFAULT_ADULTS, blankState, formatMoment, normalizeAdult, normalizeChild, normalizeSettings, upgradeLegacyState } from "./logic.js";
import {
  choreFromRow,
  choreToRow,
  dutyFromRow,
  emailFromRow,
  goalFromRow,
  instanceFromRow,
  missionFromRow,
  payoutFromRow,
  payoutToRow,
  periodFromRow,
  settingsFromRow,
  stateFromTables,
  tablesFromState,
} from "./map.js";

export const LOCAL_KEY = "kryssav-v1";

export function isConfigured(config = globalThis.KRYSSAV_CONFIG) {
  const url = String(config?.supabaseUrl || "").trim();
  const key = String(config?.supabaseAnonKey || "").trim();
  if (!url || !key) return false;
  if (/YOUR-|DIN-|BYTT|example/i.test(url) || /YOUR-|DIN-|BYTT/i.test(key)) return false;
  return url.startsWith("https://") && url.includes(".supabase.co");
}

function asArray(value, fallback) {
  return Array.isArray(value) ? value : fallback;
}

export function hydrate(raw) {
  const state = blankState();
  if (!raw || typeof raw !== "object") return state;
  const parsed = upgradeLegacyState(raw);
  if (typeof parsed.familyId === "string" && parsed.familyId) state.familyId = parsed.familyId;
  if (typeof parsed.familyName === "string" && parsed.familyName.trim()) state.familyName = parsed.familyName;
  // Lagring fra før 1.5.0 har ingen liste med voksne. Da gjelder Mamma og Nils.
  if (Array.isArray(parsed.adults) && parsed.adults.length) {
    state.adults = parsed.adults.map((adult, index) => normalizeAdult(adult, index));
  } else {
    state.adults = DEFAULT_ADULTS.map((adult) => ({ ...adult }));
  }
  state.settings = normalizeSettings(parsed.settings || {});
  const children = asArray(parsed.children, []).map((child, index) => normalizeChild(child, index));
  if (children.length) state.children = children;
  state.chores = asArray(parsed.chores, state.chores).map((chore) => choreFromRow({
    id: chore.id,
    child_id: chore.childId ?? chore.child_id ?? null,
    title: chore.title,
    amount_kr: chore.amountKr ?? chore.amount_kr ?? 0,
    position: chore.position ?? 0,
    active: chore.active,
    done_criteria: chore.doneCriteria || chore.done_criteria || [],
    instructions: chore.instructions || "",
    instruction_image: chore.instructionImage || chore.instruction_image || null,
    eget_omrade: chore.egetOmrade || chore.eget_omrade,
    choice_group: chore.choiceGroup || chore.choice_group || null,
    choice_pick: chore.choicePick ?? chore.choice_pick ?? null,
    icon: chore.icon || null,
  }));
  state.duties = asArray(parsed.duties, []).map((duty) => dutyFromRow({
    id: duty.id,
    child_id: duty.childId ?? duty.child_id ?? null,
    title: duty.title,
    position: duty.position ?? 0,
    active: duty.active,
  }));
  state.periods = {};
  for (const period of Object.values(parsed.periods || {})) {
    const normalized = periodFromRow({
      id: period.id,
      child_id: period.childId || period.child_id || null,
      start_date: period.start || period.start_date,
      end_date: period.end || period.end_date,
      period_index: period.index ?? period.period_index ?? 0,
      payer_override: period.payerOverride || period.payer_override || null,
      bonus_awarded: period.bonusAwarded || period.bonus_awarded,
      feedback: period.feedback || null,
      picks: period.picks || {},
      requirements: period.requirements || { fixedIds: [], groups: [] },
      requirements_frozen: period.requirementsFrozen || period.requirements_frozen,
      menu_created: period.menuCreated || period.menu_created,
      closed: period.closed,
      paused: period.paused,
    });
    state.periods[normalized.id] = normalized;
  }
  state.instances = asArray(parsed.instances, []).map((item) => instanceFromRow({
    id: item.id,
    period_id: item.periodId || item.period_id,
    child_id: item.childId || item.child_id || null,
    chore_id: item.choreId || item.chore_id || null,
    mission_id: item.missionId || item.mission_id || null,
    origin_period_id: item.originPeriodId || item.origin_period_id,
    shared: item.shared,
    taken_by: item.takenBy || item.taken_by || null,
    title: item.title,
    amount_kr: item.amountKr ?? item.amount_kr ?? 0,
    done_criteria: item.doneCriteria || item.done_criteria || [],
    criteria_done: item.criteriaDone || item.criteria_done || [],
    instructions: item.instructions || "",
    instruction_image: item.instructionImage || item.instruction_image || null,
    eget_omrade: item.egetOmrade || item.eget_omrade,
    choice_group: item.choiceGroup || item.choice_group || null,
    one_off: item.oneOff || item.one_off,
    sort_order: item.sortOrder ?? item.sort_order ?? 0,
    status: item.status,
    checked: item.checked,
    submitted_on: item.submittedOn || item.submitted_on || null,
    review_note: item.reviewNote || item.review_note || null,
  }));
  state.payouts = asArray(parsed.payouts, []).map((item) => payoutFromRow({
    id: item.id,
    period_id: item.periodId || item.period_id,
    child_id: item.childId || item.child_id || null,
    amount_kr: item.amountKr ?? item.amount_kr ?? 0,
    bonus_kr: item.bonusKr ?? item.bonus_kr ?? 0,
    chore_kr: item.choreKr ?? item.chore_kr ?? 0,
    payer: item.payer,
    detail: item.detail || [],
    paid: item.paid,
    paid_at: item.paidAt || item.paid_at || null,
    created_at: item.createdAt || item.created_at,
    thanks: item.thanks || null,
  }));
  state.dutyChecks = parsed.dutyChecks || {};
  state.reminderLog = asArray(parsed.reminderLog, []);
  state.allowedEmails = asArray(parsed.allowedEmails, []).map((item) => emailFromRow({
    email: item.email,
    role: item.role,
    display_name: item.displayName || item.display_name || "",
    child_id: item.childId || item.child_id || null,
  }));
  state.missions = asArray(parsed.missions, [])
    .filter((item) => item && item.id && (item.childId || item.child_id))
    .map((item) => missionFromRow({
      id: item.id,
      child_id: item.childId || item.child_id,
      title: item.title || "",
      problem: item.problem || "",
      solution: item.solution || "",
      price_kr: item.priceKr ?? item.price_kr ?? 0,
      offer_kr: item.offerKr ?? item.offer_kr ?? null,
      amount_kr: item.amountKr ?? item.amount_kr ?? null,
      status: item.status || "proposed",
      parent_note: item.parentNote || item.parent_note || null,
      instance_id: item.instanceId || item.instance_id || null,
      created_at: item.createdAt || item.created_at || null,
      decided_at: item.decidedAt || item.decided_at || null,
    }));
  state.goals = asArray(parsed.goals, [])
    .filter((item) => item && item.id && (item.childId || item.child_id))
    .map((item) => goalFromRow({
      id: item.id,
      child_id: item.childId || item.child_id,
      title: item.title || "",
      target_kr: item.targetKr ?? item.target_kr ?? 0,
      start_kr: item.startKr ?? item.start_kr ?? 0,
      started_at: item.startedAt || item.started_at || null,
      ended_at: item.endedAt || item.ended_at || null,
    }));
  return state;
}

export function storageGet(key, fallback = null, storage = null) {
  try {
    const store = storage || globalThis.localStorage;
    return store?.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function storageSet(key, value, storage = null) {
  try {
    const store = storage || globalThis.localStorage;
    store?.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function storageRemove(key, storage = null) {
  try {
    const store = storage || globalThis.localStorage;
    store?.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function loadLocal() {
  try {
    const raw = storageGet(LOCAL_KEY);
    if (!raw) return blankState();
    return hydrate(JSON.parse(raw));
  } catch {
    return blankState();
  }
}

export function saveLocal(state) {
  if (!storageSet(LOCAL_KEY, JSON.stringify(state))) {
    throw new Error("Kunne ikke lagre på denne enheten. Lagringsplassen kan være full eller slått av i nettleseren.");
  }
}

export const FETCH_TIMEOUT_MS = 20000;

export function fetchWithTimeout(baseFetch = globalThis.fetch, timeoutMs = FETCH_TIMEOUT_MS) {
  return (input, init = {}) => {
    const timer = typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(timeoutMs) : null;
    if (!timer) return baseFetch(input, init);
    let signal = timer;
    if (init?.signal) {
      if (typeof AbortSignal.any === "function") {
        signal = AbortSignal.any([init.signal, timer]);
      } else {
        const controller = new AbortController();
        const abort = (source) => controller.abort(source.reason);
        if (init.signal.aborted) abort(init.signal);
        else {
          init.signal.addEventListener("abort", () => abort(init.signal), { once: true });
          timer.addEventListener("abort", () => abort(timer), { once: true });
        }
        signal = controller.signal;
      }
    }
    return baseFetch(input, { ...init, signal });
  };
}

// Supabase-biblioteket ligger i vendor/ (fra 1.20.0, PERF-11 og SEC-09). Før ble det hentet fra esm.sh ved
// oppstart, uten integritetssjekk. Versjonen står i filnavnet. Se docs/arkitektur.md for hvordan det bygges.
export async function createClient(url, key) {
  const { createClient: create } = await import("../vendor/supabase-js-2.120.0.js");
  let storage;
  try {
    storage = globalThis.localStorage;
  } catch {
    storage = undefined;
  }
  return create(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
      ...(storage ? { storage } : {}),
    },
    global: {
      fetch: fetchWithTimeout(),
    },
  });
}

export function isNetworkError(error, online = globalThis.navigator?.onLine !== false) {
  const name = String(error?.name || "");
  if (name === "TimeoutError" || name === "AbortError") return true;
  if (online === false) return true;
  const text = [name, error?.message, error?.details].filter(Boolean).join(" ");
  return /failed to fetch|networkerror|network request failed|load failed|fetch failed|timed out|the internet connection appears to be offline/i.test(text);
}

export function explainSaveError(error, table) {
  if (error?.name === "TimeoutError" || error?.name === "AbortError") {
    return `Nettverket svarte ikke i tide ved lagring av ${table}. Sjekk tilkoblingen og prøv igjen.`;
  }
  const code = String(error?.code || "");
  const raw = [error?.message, error?.details, error?.hint].filter(Boolean).join(" ");
  if (code === "42501" || /row-level security/i.test(raw)) {
    return `Databasen avviste lagringen av ${table}. Bare en innlogget forelder kan endre dette.`;
  }
  if (/JWT|not authenticated|PGRST301|invalid claim/i.test(raw)) {
    return `Innloggingen er utløpt, så ${table} ble ikke lagret. Logg inn på nytt.`;
  }
  return `Kunne ikke lagre ${table}. ${raw || "Ukjent feil fra Supabase."}`;
}

function storedAmount(value) {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "string" && /^-?\d+$/.test(value)) return Number(value);
  return null;
}

function rejectedWrite(table, sent, returned) {
  const got = Array.isArray(returned) ? returned.length : 0;
  return new Error(`Supabase returnerte ${got} av ${sent.length} rader for ${table}. Ingenting ble bekreftet lagret.`);
}

function confirmUpsert(sent, returned, table) {
  if (!Array.isArray(returned) || returned.length < sent.length) throw rejectedWrite(table, sent, returned);
  if (table !== "chores") return returned;
  for (const row of sent) {
    // En endring som ikke gjelder beløpet, har ikke beløpet med (SAVE-01).
    if (!("amount_kr" in row)) continue;
    const back = returned.find((item) => item.id === row.id);
    const wanted = storedAmount(row.amount_kr);
    const actual = back ? storedAmount(back.amount_kr) : null;
    if (!back || wanted === null || actual === null || wanted !== actual) {
      // Databasen svarer med hele raden, også navnet, selv når bare beløpet ble sendt.
      const name = back?.title || row.title || row.id;
      const got = !back ? "ingen rad" : actual === null ? "et tomt beløp" : `${actual} kr`;
      throw new Error(`Beløpet for ${name} ble ikke skrevet til public.chores. Supabase svarte med ${got}, ikke ${wanted ?? row.amount_kr} kr.`);
    }
  }
  return returned;
}

export function missingChoreAmount(before, after, chore) {
  const previous = before?.chores?.find((item) => item.id === chore.id);
  if (previous && storedAmount(previous.amountKr) === storedAmount(chore.amountKr)) return null;
  const current = after.chores.find(item => item.id === chore.id);
  if (!current) return chore;
  const plan = rowDiff(previous ? [choreToRow(previous)] : [], [choreToRow(current)]);
  const row = plan.upserts.find((item) => item.id === chore.id) || plan.patches.find((item) => item.id === chore.id)?.patch;
  if (row && storedAmount(row.amount_kr) === storedAmount(chore.amountKr)) return null;
  return chore;
}

async function expectWrite(result, table, sent) {
  if (result.error) throw new Error(explainSaveError(result.error, table));
  return confirmUpsert(sent, result.data, table);
}

// Data fra appen og Supabase er vanlige objekter og lister. Stopp ved første
// forskjell uten å lage to store JSON-strenger. Rekkefølge teller i lister.
export function sameData(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!sameData(a[i], b[i])) return false;
    return true;
  }
  if (Array.isArray(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) if (!Object.hasOwn(b, key) || !sameData(a[key], b[key])) return false;
  return true;
}

function changedColumns(old, row) {
  const changed = {};
  for (const column of Object.keys(row)) {
    if (!sameData(old[column], row[column])) changed[column] = row[column];
  }
  return changed;
}

// Nye rader sendes hele (upserts). På en rad som finnes, sendes bare kolonnene som er endret (patches),
// så det en annen har skrevet i de andre kolonnene, blir stående. Før 1.19.0 gjaldt det bare ukene og
// oppgavene i uken. Da kunne en forelder som endret navnet på barnet, sette tilbake påminnelsen en annen
// nettopp hadde endret, og det samme for oppgavene i katalogen (SAVE-01).
function rowDiff(beforeRows, afterRows, key = "id") {
  const before = new Map((beforeRows || []).map((row) => [row[key], row]));
  const after = new Map((afterRows || []).map((row) => [row[key], row]));
  const upserts = [];
  const patches = [];
  const remove = [];
  for (const [id, row] of after) {
    const old = before.get(id);
    if (old) {
      const changed = changedColumns(old, row);
      if (Object.keys(changed).length) patches.push({ id, patch: changed });
      continue;
    }
    upserts.push(row);
  }
  for (const id of before.keys()) {
    if (!after.has(id)) remove.push(id);
  }
  return { upserts, patches, remove };
}

export function planCloudSave(beforeState, afterState) {
  // Barnets valg følger eksporten, men lagres bare gjennom child_action.
  const profiles = rows => rows.map(({ bird_name, bird_outfit, bird_wardrobe, bird_favorite, bird_goal, bird_personality, bird_quiet, bird_hidden, ...profile }) => profile);
  // Uendret historikk gir ingen skriving. Unngå å bygge to sett med like
  // databaserader når en forelder for eksempel redigerer et navn.
  const skip = {};
  if (beforeState && beforeState.familyId === afterState.familyId) {
    for (const key of ["instances", "periods", "payouts"]) {
      if (sameData(beforeState[key], afterState[key])) skip[key] = key === "periods" ? {} : [];
    }
  }
  const after = tablesFromState({ ...afterState, ...skip });
  const before = beforeState
    ? tablesFromState({ ...beforeState, ...skip })
    : { adults: [], children: [], chores: [], duties: [], periods: [], missions: [], instances: [], payouts: [], dutyChecks: [], emails: [], settings: null };
  return {
    adults: rowDiff(before.adults, after.adults),
    children: rowDiff(profiles(before.children), profiles(after.children)),
    chores: rowDiff(before.chores, after.chores),
    duties: rowDiff(before.duties, after.duties),
    // Barnet skriver også ukene og oppgavene i uken (child_action), så en gammel kopi må ikke
    // overskrive barnets avhuking (DATA-01).
    periods: rowDiff(before.periods, after.periods),
    missions: rowDiff(before.missions, after.missions),
    instances: rowDiff(before.instances, after.instances),
    payouts: rowDiff(before.payouts, after.payouts),
    dutyChecks: rowDiff(before.dutyChecks, after.dutyChecks),
    emails: rowDiff(before.emails, after.emails, "email"),
    settings: settingsDiff(before.settings, after.settings),
  };
}

// Familiens rad: bare det som er endret, med id-en, så to foreldre kan endre hver sin innstilling.
function settingsDiff(before, after) {
  if (!after) return null;
  if (!before) return after;
  const changed = changedColumns(before, after);
  return Object.keys(changed).length ? { ...changed, id: after.id } : null;
}

function rejectedDelete(table) {
  return new Error(`Supabase avviste slettingen i ${table}. Raden ligger fortsatt der. Bare en innlogget forelder kan slette.`);
}

// Med familie spør og sletter appen bare i familien som er åpen. Samme e-post kan stå i flere familier.
function scoped(query, familyId) {
  return familyId ? query.eq("family_id", familyId) : query;
}

// Rollen i familien som er åpen. Uten familie (eldre database) gjelder rollen kontoen har.
export async function familyRole(client, familyId) {
  return familyId ? client.rpc("family_role", { f: familyId }) : client.rpc("member_role");
}

async function confirmRemoved(client, table, key, ids, familyId) {
  const still = await scoped(client.from(table).select(key).in(key, ids), familyId);
  if (still.error) throw new Error(explainSaveError(still.error, table));
  const left = new Set((still.data || []).map((row) => row[key]));
  if (ids.some((id) => left.has(id))) throw rejectedDelete(table);
  const role = await familyRole(client, familyId);
  if (role.error) throw new Error(explainSaveError(role.error, table));
  if (role.data !== "parent") {
    throw new Error(`Supabase bekreftet ikke slettingen i ${table}. Innlogget rolle er ikke forelder.`);
  }
}

export function returnedColumns(table, key = "id") {
  return table === "chores" ? "id,title,amount_kr" : key;
}

async function applyPlan(client, table, diff, key = "id", familyId = null, payouts = [], state = { committed: 0 }) {
  // Id-ene til de voksne og e-postene gjelder bare i familien. Andre id-er er felles for alle familiene.
  const familyKey = (key === "email" || table === "adults") && familyId;
  const { upserts, remove } = diff;
  const step = async (work) => {
    try {
      await work();
      state.committed += 1;
    } catch (error) {
      if (state.committed > 0 && error && typeof error === "object") error.partial = true;
      throw error;
    }
  };
  if (remove.length) {
    await step(async () => {
      const deleted = await scoped(client.from(table).delete().in(key, remove), familyId).select(key);
      if (deleted.error) throw new Error(explainSaveError(deleted.error, table));
      const gone = new Set((deleted.data || []).map((row) => row[key]));
      const missing = remove.filter((id) => !gone.has(id));
      if (missing.length) await confirmRemoved(client, table, key, missing, familyId);
    });
  }
  // Svaret trenger bare nøkkelen, og for katalogen navnet og beløpet (confirmUpsert). Før kom hele
  // raden tilbake, også bildet (PERF-12, fra 1.20.0).
  const returning = returnedColumns(table, key);
  if (upserts.length) {
    await step(async () => {
      const conflict = familyKey ? `family_id,${key}` : key;
      await expectWrite(await client.from(table).upsert(upserts, { onConflict: conflict }).select(returning), table, upserts);
    });
  }
  // Like endringer på flere rader sendes samlet, for eksempel nytt beløp på alle åpne kopier av en oppgave.
  const groups = new Map();
  for (const { id, patch } of diff.patches || []) {
    // En annen forelder kan ha registrert betaling mens kortet var åpent.
    if (table === "payouts" && ("payer" in patch || patch.paid)) {
      await step(async () => {
        const old = payouts.find(item => item.id === id);
        const conflict = "Utbetalingen er endret. Last inn siden på nytt og kontroller beløpet og betaleren.";
        if (!old || old.paid) throw new Error(conflict);
        const query = scoped(client.from(table).update(patch), familyId)
          .eq("id", id).eq("paid", false).eq("amount_kr", old.amountKr).eq("payer", old.payer);
        const result = await query.select("id");
        if (!result.error && !result.data?.length) throw new Error(conflict);
        await expectWrite(result, table, [{ id, ...patch }]);
      });
      continue;
    }
    const text = JSON.stringify(patch);
    if (!groups.has(text)) groups.set(text, { patch, ids: [] });
    groups.get(text).ids.push(id);
  }
  for (const { patch, ids } of groups.values()) {
    await step(async () => {
      const query = scoped(client.from(table).update(patch).in(key, ids), familyId);
      await expectWrite(await query.select(returning), table, ids.map((id) => ({ [key]: id, ...patch })));
    });
  }
}

// Svarer databasen at children-tabellen eller en ny kolonne mangler, er ikke schema.sql kjørt etter oppdateringen.
// «skriv hva problemet er» kommer fra en database før 1.25.0, som krever feltet appen ikke har lenger.
export function outdatedDatabase(error) {
  const text = [error?.code, error?.message, error?.details, error?.hint].filter(Boolean).join(" ");
  return /42P01|42703|PGRST202|PGRST204|PGRST205|schema cache|does not exist|children|child_id|missions|mission_id|families|family_id|family_role|adults|hva problemet er/i.test(text);
}

export const OUTDATED_DATABASE = "Databasen er ikke oppdatert til denne versjonen av appen. Kjør hele supabase/schema.sql på nytt i Supabase → SQL Editor.";

// Versjonen av supabase/schema.sql som denne versjonen av appen trenger. Den samme står nederst i
// schema.sql. js/storage.test.js sjekker at de er like.
export const DB_VERSION = "1.76.0";

// Versjonen i databasen og når påminnelsen kjørte sist (reminderRanAt, fra 1.14.0). version "" betyr at
// tabellen mangler (eldre enn 1.7.0), og null at den ikke kunne leses. reminderRanAt er null når
// databasen er eldre eller ikke kunne leses.
export async function schemaInfo(client) {
  const { data, error } = await client.from("schema_version").select("*").limit(1);
  if (error) {
    return { version: outdatedDatabase(error) || /schema_version/i.test(error.message || "") ? "" : null, reminderRanAt: null };
  }
  const row = data?.[0] || {};
  return {
    version: String(row.version || ""),
    reminderRanAt: typeof row.reminder_ran_at === "string" && row.reminder_ran_at ? row.reminder_ran_at : null,
  };
}

export async function schemaVersion(client) {
  return (await schemaInfo(client)).version;
}

function versionParts(version) {
  return String(version).split(".").map((part) => Number.parseInt(part, 10) || 0);
}

export function olderVersion(version, wanted) {
  const have = versionParts(version);
  const need = versionParts(wanted);
  for (let index = 0; index < Math.max(have.length, need.length); index += 1) {
    const a = have[index] || 0;
    const b = need[index] || 0;
    if (a !== b) return a < b;
  }
  return false;
}

// Beskjeden til foreldrene når databasen er eldre enn appen. Tom når alt er i orden eller ukjent.
export function databaseWarning(version, wanted = DB_VERSION) {
  if (version === null || version === undefined) return "";
  if (version && !olderVersion(version, wanted)) return "";
  const have = version ? `på versjon ${version}` : "eldre enn 1.7.0";
  return `Databasen er ${have}, og appen trenger ${wanted}. Kjør hele supabase/schema.sql på nytt i Supabase → SQL Editor. Til det er gjort, kan noe mangle.`;
}

// OPS-03: påminnelsen lagrer hver gang den har kjørt (fra 1.14.0). Den skal kjøre to ganger i timen.
// Har den ikke kjørt på tre timer, får foreldrene beskjed. Den lukker uker som er over
// (maintain_periods), også når barnet ikke åpner appen. Fra 1.32.0 sender den påminnelsene som
// varsler (queue_reminders og send-push).
// Tom når den har kjørt nylig, eller når databasen ikke vet det ennå.
export const REMINDER_STALE_HOURS = 3;

export function reminderWarning(info, now = new Date()) {
  const ran = Date.parse(info?.reminderRanAt || "");
  if (!Number.isFinite(ran)) return "";
  if (now.getTime() - ran <= REMINDER_STALE_HOURS * 60 * 60 * 1000) return "";
  return `Påminnelsen har ikke kjørt siden ${formatMoment(info.reminderRanAt)}. Påminnelser sendes ikke før den kjører igjen. Uker som er over, lukkes ikke før den kjører igjen eller barnet åpner appen.`;
}

// Supabase gir høyst max_rows rader per svar (1000 som standard) og sier ikke fra når resten mangler.
export const PAGE_SIZE = 1000;

// Leser side for side til alle radene er med. fetchPage(from, to) gir { rows, total }.
// Uten total stopper den etter første side.
export async function readAllPages(fetchPage, pageSize = PAGE_SIZE) {
  const rows = [];
  for (;;) {
    const { rows: page, total } = await fetchPage(rows.length, rows.length + pageSize - 1);
    rows.push(...page);
    if (!page.length || !Number.isFinite(total) || rows.length >= total) return rows;
  }
}

// Sorterer på primærnøkkelen, så sidene ikke overlapper eller hopper over rader.
// Med familyId leses bare familiens rader. En konto kan være med i flere familier.
// Bare pliktkryss og påminnelseslogg er avgrenset til dagens visning.
function forDay(query, table, day) {
  return day && (table === "duty_checks" || table === "reminder_log") ? query.eq("day", day) : query;
}

export async function selectAll(client, table, order, familyId = null, { day, requireComplete } = {}) {
  try {
    let expected;
    const data = await readAllPages(async (from, to) => {
      let query = scoped(client.from(table).select("*", { count: "exact" }), familyId);
      query = forDay(query, table, day);
      for (const column of order) query = query.order(column);
      const { data: rows, error, count } = await query.range(from, to);
      if (error) throw error;
      if (requireComplete) {
        expected ??= count;
        if (!Number.isInteger(count) || count !== expected || !Array.isArray(rows)) throw new Error("Ufullstendig datagrunnlag.");
      }
      return { rows: rows || [], total: count };
    });
    if (requireComplete) {
      if (data.length !== expected) throw new Error("Mangler rader i eksporten.");
      // Samtidige endringer kan flytte en rad til neste side uten å endre antallet.
      const keys = new Set(data.map(row => JSON.stringify(order.map(column => row[column]))));
      if (keys.size !== expected) throw new Error("Overlappende rader i eksporten.");
    }
    return { data, error: null };
  } catch (error) {
    return { data: null, error };
  }
}

// Tabellene appen leser, hvor de står i tables, sorteringen og primærnøkkelen (fra 1.20.0, PERF-08).
// live er tabellene appen følger i sanntid. Familielisten og påminnelsesloggen er ikke med i sanntid,
// og de leses bare når hele familien lastes.
export const CLOUD_TABLES = {
  adults: { key: "adults", order: ["position", "id"], live: true },
  children: { key: "children", order: ["position", "id"], live: true },
  chores: { key: "chores", order: ["id"], live: true },
  duties: { key: "duties", order: ["id"], live: true },
  periods: { key: "periods", order: ["id"], live: true },
  chore_instances: { key: "instances", order: ["id"], live: true },
  payouts: { key: "payouts", order: ["id"], live: true },
  duty_checks: { key: "dutyChecks", order: ["id"], live: true },
  reminder_log: { key: "reminders", order: ["child_id", "day"], live: false },
  allowed_emails: { key: "emails", order: ["email"], live: false },
  missions: { key: "missions", order: ["id"], live: true },
  goals: { key: "goals", order: ["id"], live: true },
};

// Om appen tar imot nye familier. Leses én gang per innlogging. En eldre database har ikke tabellen, og da er svaret nei.
export async function loadAppSettings(client) {
  try {
    const { data, error } = await client.from("app_settings").select("open_families").limit(1);
    return !error && data?.[0]?.open_families === true;
  } catch {
    return false;
  }
}

// Navnene på familiene kontoen er med i, til «Bytt familie». Bare når den er med i flere.
export async function readFamilies(client, rows) {
  if (rows.length < 2) return [];
  const { data, error } = await client.from("families").select("id, name").in("id", rows.map((row) => row.family_id));
  const names = new Map((error ? [] : data || []).map((family) => [family.id, family.name]));
  return rows.map((row) => ({ id: row.family_id, role: row.role, name: names.get(row.family_id) || "" }));
}

// claim_membership kan opprette medlemskap. Les derfor radene først etter svaret.
export async function readMembership(client, userId) {
  const claim = await client.rpc("claim_membership");
  if (claim.error || claim.data?.ok === false) return { claim };
  const { data: rows, error } = await client.from("members").select("*").eq("user_id", userId).order("family_id");
  return { claim, rows, error };
}

// Hent én rad per uke når databasen støtter det. Eksport leser alltid originalene.
// Sanntid kan fortsatt erstatte én oppgave om gangen via primærnøkkelen.
async function readTable(client, familyId, table, options) {
  if (table === "chore_instances" && options.day && !options.requireComplete) {
    const { data, error } = await selectAll(client, "week_tasks", ["period_id"], familyId);
    if (!error) {
      const instances = data.flatMap(week => week.tasks.map(task => ({
        ...task, period_id: week.period_id, family_id: week.family_id,
      })));
      return { data: instances.sort(compareRows(CLOUD_TABLES.chore_instances.order)) };
    }
    if (!["PGRST205", "42P01"].includes(error.code)) return { error };
  }
  return selectAll(client, table, CLOUD_TABLES[table].order, familyId, options);
}

// Last utvalgte tabeller bare når resten av radene tilhører samme familie.
export async function loadTables(client, familyId, names = null, previous = null, { day = null, requireComplete = false } = {}) {
  if (!familyId) throw new Error(OUTDATED_DATABASE);
  const partial = names && previous?.family?.id === familyId && (previous.activeDay ?? null) === day;
  const selected = partial ? names : Object.keys(CLOUD_TABLES);
  const [family, ...results] = await Promise.all([
    partial ? { data: previous.family } : client.from("families").select("*").eq("id", familyId).maybeSingle(),
    ...selected.map(table => readTable(client, familyId, table, { day, requireComplete })),
  ]);
  if (family.error && outdatedDatabase(family.error)) throw new Error(OUTDATED_DATABASE);
  if (family.error) throw family.error;
  if (!family.data) throw new Error("Fant ikke familien. Logg ut og inn igjen, eller kjør supabase/schema.sql på nytt i Supabase.");
  const tables = partial ? { ...previous } : { family: family.data };
  if (day) tables.activeDay = day;
  selected.forEach((table, index) => {
    const { data, error } = results[index];
    // Eldre databaser mangler sparemål.
    if (!requireComplete && error && table === "goals" && outdatedDatabase(error)) tables.goals = [];
    else if (error && !partial && outdatedDatabase(error)) throw new Error(OUTDATED_DATABASE);
    else if (error) throw error;
    else tables[CLOUD_TABLES[table].key] = data;
  });
  return tables;
}

// Arbeidsvisningen og full eksport bruker separate datasett.
export function loadActiveTables(client, familyId, day, names = null, previous = null) {
  return loadTables(client, familyId, names, previous, { day });
}

export async function loadCloud(client, familyId, { requireComplete = false } = {}) {
  const tables = await loadTables(client, familyId, null, null, { requireComplete });
  return stateFromTables(tables);
}

// Sorterer som Postgres: stigende, og tomme verdier til slutt.
function compareRows(order) {
  return (a, b) => {
    for (const column of order) {
      const left = a[column];
      const right = b[column];
      if (left === right) continue;
      if (left == null) return 1;
      if (right == null) return -1;
      return left < right ? -1 : 1;
    }
    return 0;
  };
}

// Så mange id-er spørres om i én forespørsel. Holder adressen kort.
export const ROW_BATCH = 100;

// Oppdaterer tablesFromState-radene med endringene fra sanntid (fra 1.20.0, PERF-08). For hver tabell
// leses bare radene hendelsene gjelder, med id. En rad som ikke kommer tilbake, er slettet eller ikke
// lenger synlig, og fjernes. En sletting har bare primærnøkkelen. Den kan gjelde en annen familie, for
// Supabase filtrerer ikke slettinger. Id-ene er unike på tvers av familiene, unntatt de voksne, der
// family_id er med i nøkkelen og sjekkes. Mangler id-en, leses hele tabellen. Beholder tables når radene er uendret.
export async function refreshRows(client, familyId, tables, changes) {
  const next = { ...tables };
  const work = new Map();
  let family = false;
  for (const change of changes || []) {
    if (change.table === "families") {
      family = true;
      continue;
    }
    const spec = CLOUD_TABLES[change.table];
    if (!spec) throw new Error(`Ukjent tabell fra sanntid: ${change.table}`);
    if (!work.has(change.table)) work.set(change.table, { fetch: new Set(), remove: new Set(), whole: false });
    const item = work.get(change.table);
    const row = change.type === "DELETE" ? change.old : change.row;
    if (row?.family_id && row.family_id !== familyId) continue;
    if (!row || row.id == null) {
      item.whole = true;
      continue;
    }
    if (change.type === "DELETE") item.remove.add(row.id);
    else item.fetch.add(row.id);
  }
  if (family) {
    const { data, error } = await client.from("families").select("*").eq("id", familyId).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("Fant ikke familien. Logg ut og inn igjen.");
    if (!sameData(tables.family, data)) next.family = data;
  }
  for (const [table, item] of work) {
    const spec = CLOUD_TABLES[table];
    if (item.whole) {
      const { data, error } = await readTable(client, familyId, table, { day: tables.activeDay });
      if (error) throw error;
      next[spec.key] = data;
      continue;
    }
    const ids = [...item.fetch];
    const fetched = [];
    for (let from = 0; from < ids.length; from += ROW_BATCH) {
      const query = scoped(client.from(table).select("*").in("id", ids.slice(from, from + ROW_BATCH)), familyId);
      const { data, error } = await forDay(query, table, tables.activeDay);
      if (error) throw error;
      fetched.push(...(data || []));
    }
    const gone = new Set([...item.fetch, ...item.remove]);
    const rows = tables[spec.key] || [];
    const previous = rows.filter(row => gone.has(row.id));
    if (sameData(previous, fetched)) continue;
    next[spec.key] = rows.filter(row => !gone.has(row.id)).concat(fetched).sort(compareRows(spec.order));
  }
  return Object.keys(next).every(key => next[key] === tables[key]) ? tables : next;
}

// Legger det som nettopp ble lagret, inn i radene appen har lest (fra 1.20.0, PERF-08). Hendelsene fra
// sanntid for lagringen kommer litt senere og henter radene slik databasen har dem. Til da skal ikke en
// annen hendelse eller en handling som leser noen av tabellene, vise den gamle versjonen. Gir en ny tables.
export function applySaved(tables, plan) {
  const next = { ...tables };
  for (const spec of Object.values(CLOUD_TABLES)) {
    const diff = plan[spec.key];
    if (!diff) continue;
    if (!diff.remove?.length && !diff.upserts?.length && !diff.patches?.length) continue;
    const key = spec.key === "emails" ? "email" : "id";
    const rows = new Map((tables[spec.key] || []).map((row) => [row[key], row]));
    for (const id of diff.remove || []) rows.delete(id);
    for (const row of diff.upserts || []) rows.set(row[key], { ...rows.get(row[key]), ...row });
    for (const { id, patch } of diff.patches || []) {
      if (rows.has(id)) rows.set(id, { ...rows.get(id), ...patch });
    }
    next[spec.key] = [...rows.values()].sort(compareRows(spec.order));
  }
  if (plan.settings && tables.family) next.family = { ...tables.family, ...plan.settings };
  return next;
}

// Bare en manglende RPC i PostgREST betyr at handlingen trygt kan sendes på nytt.
export async function childCheck(client, args, tables) {
  const { data: row, error } = await client.rpc("child_check", args);
  if (error?.code === "PGRST202") {
    const legacy = await client.rpc("child_action", args);
    return { error: legacy.error };
  }
  const { child_id, instance_id } = args.payload;
  if (error || !row || !tables?.family?.id || row.family_id !== tables.family.id ||
      row.child_id !== child_id || row.id !== instance_id || typeof row.checked !== "boolean" ||
      !Array.isArray(row.criteria_done) || !tables.instances.some(i =>
        i.id === instance_id && i.child_id === child_id && i.period_id === row.period_id)) return { error };
  return { updated: applySaved(tables, { instances: { upserts: [row] } }) };
}

// Lagrer forskjellen mellom beforeState og afterState. Gir planen, så appen kan oppdatere radene den har lest.
// Hvis et steg feiler etter at minst én tidligere tabell ble lagret, settes error.partial = true slik at
// appen kan hente faktisk skytilstand på nytt i stedet for å rulle tilbake til en utdatert lokal kopi.
export async function saveCloud(client, beforeState, afterState) {
  const familyId = afterState.familyId || null;
  if (!familyId) throw new Error(OUTDATED_DATABASE);
  if (beforeState?.familyId && beforeState.familyId !== familyId) {
    throw new Error("Familien ble byttet under lagringen. Ingenting ble lagret. Prøv igjen.");
  }
  const plan = planCloudSave(beforeState, afterState);
  const progress = { committed: 0 };
  await applyPlan(client, "adults", plan.adults, "id", familyId, [], progress);
  await applyPlan(client, "children", plan.children, "id", familyId, [], progress);
  await applyPlan(client, "chores", plan.chores, "id", familyId, [], progress);
  await applyPlan(client, "duties", plan.duties, "id", familyId, [], progress);
  // Utbetalingen lagres før uken og oppgavene. Id-en er laget av oppgavene som ble godkjent,
  // så feiler resten, kan forelderen godkjenne på nytt og få den samme raden, ikke en til.
  // Andre veien ville oppgavene stått som godkjent uten utbetaling.
  await applyPlan(client, "payouts", plan.payouts, "id", familyId, beforeState?.payouts, progress);
  await applyPlan(client, "periods", plan.periods, "id", familyId, [], progress);
  // Et oppdrag lagres før oppgaven som peker på det.
  await applyPlan(client, "missions", plan.missions, "id", familyId, [], progress);
  await applyPlan(client, "chore_instances", plan.instances, "id", familyId, [], progress);
  await applyPlan(client, "duty_checks", plan.dutyChecks, "id", familyId, [], progress);
  await applyPlan(client, "allowed_emails", plan.emails, "email", familyId, [], progress);
  if (plan.settings) {
    try {
      const { id, ...row } = plan.settings;
      const result = await client.from("families").update(row).eq("id", id).select("id");
      await expectWrite(result, "familiens innstillinger", [plan.settings]);
      progress.committed += 1;
    } catch (error) {
      if (progress.committed > 0 && error && typeof error === "object") error.partial = true;
      throw error;
    }
  }
  return plan;
}

// Godkjenningen lagres samlet av approve_week i databasen: oppgavene, bonusen, uken og utbetalingen.
// ids er oppgavene forelderen så. Svarer databasen med feil, er ingenting lagret.
export async function approveCloud(client, payout, ids) {
  const { error } = await client.rpc("approve_week", { p_payout: payoutToRow(payout), p_ids: [...ids] });
  return { error: error || null };
}

// Tilbakesendingen lagres samlet av send_back (fra 1.13.0, FUGL-02): oppgavene og uken, med samme lås
// på uken som approve_week. Venter ikke alle oppgavene lenger, avviser databasen hele tilbakesendingen.
export async function sendBackCloud(client, periodId, ids, note) {
  const { data, error } = await client.rpc("send_back", { p_period: periodId, p_ids: [...ids], p_note: note });
  return { data: data || null, error: error || null };
}

// Engangsoppgave fra forelder for denne uken (1.70.0): lagres atomisk som chore_instances
// (for ett barn eller felles for alle barn med åpen uke) uten å legges i de faste oppgavene.
export async function addOneOffCloud(client, familyId, input) {
  const { data, error } = await client.rpc("add_one_off_chore", {
    p_family: familyId,
    p_child: input.childId || null,
    p_title: input.title,
    p_amount_kr: input.amountKr,
    p_instructions: input.instructions || "",
    p_criteria: input.doneCriteria || [],
  });
  return { data: data || null, error: error || null };
}

export async function deleteOneOffCloud(client, familyId, choreId) {
  const { error } = await client.rpc("delete_one_off_chore", {
    p_family: familyId,
    p_chore_id: choreId,
  });
  return { error: error || null };
}

// Spontan påskjønnelse («Gi en bonus», 1.73.0): lagrer bonus atomisk som utbetaling eller slår inn i ubetalt utbetaling.
export async function giveBonusCloud(client, familyId, input) {
  const { data, error } = await client.rpc("give_bonus", {
    p_family: familyId,
    p_child: input.childId,
    p_reason: input.reason,
    p_amount_kr: input.amountKr,
    p_payer: input.payer || null,
    p_thanks: input.thanks || "",
  });
  return { data: data || null, error: error || null };
}

// Funksjonen finnes ikke før schema.sql er kjørt på nytt.
// Innlogging med kode bruker en konto uten e-post i Supabase (Anonymous Sign-Ins).
// Er det ikke slått på, eller krever Supabase en CAPTCHA, sier feilen hva som må gjøres.
export function codeLoginError(error, fallback = "Fikk ikke logget inn med koden. Prøv igjen om litt.") {
  const text = [error?.code, error?.message].filter(Boolean).join(" ");
  if (/anonymous/i.test(text) && /disabled/i.test(text)) {
    return "Innlogging med kode er ikke slått på ennå. Logg inn med e-post, eller be en voksen slå på Anonymous Sign-Ins i Supabase.";
  }
  if (/captcha/i.test(text)) return "Sjekken mot roboter (CAPTCHA) gikk ikke gjennom. Prøv igjen.";
  return fallback;
}

// Hvorfor e-postkoden ikke ble sendt (OPS-04, fra 1.15.0). Før sto det bare «Kunne ikke sende koden.».
// Uten egen e-posttjeneste (SMTP) i Supabase sendes koden bare til medlemmer av Supabase-teamet, og
// Supabase sender da få e-poster i timen. Feilen sier hva brukeren kan gjøre i stedet.
export function sendCodeError(error) {
  const text = [error?.code, error?.message, error?.name].filter(Boolean).join(" ");
  if (/not.?authori[sz]ed/i.test(text)) {
    return "Koden kan ikke sendes til denne adressen ennå. Logg inn med Google, eller be en voksen i familien om en kode.";
  }
  if (/over_email_send_rate_limit|email rate limit/i.test(text)) {
    return "Det er sendt for mange koder den siste timen. Logg inn med Google, eller prøv igjen senere.";
  }
  if (/over_request_rate_limit|only request this after|rate limit|too many/i.test(text) || error?.status === 429) {
    return "Du har nettopp bedt om en kode. Vent et minutt, og se etter e-posten først.";
  }
  if (/signups? not allowed|signup_disabled|otp_disabled/i.test(text)) {
    return "Denne adressen kan ikke logge inn med e-postkode. Logg inn med Google, eller be en voksen i familien om en kode.";
  }
  if (/email_address_invalid|invalid format|validate email/i.test(text)) {
    return "E-postadressen ser ikke riktig ut. Sjekk den og prøv igjen.";
  }
  if (/captcha/i.test(text)) return codeLoginError(error);
  if (/failed to fetch|network|load failed/i.test(text)) return "Fikk ikke kontakt. Sjekk nettet og prøv igjen.";
  return "Kunne ikke sende koden. Prøv igjen om litt, eller logg inn med Google.";
}

// Hvorfor koden fra e-posten ikke ga innlogging.
export function verifyCodeError(error) {
  const text = [error?.code, error?.message].filter(Boolean).join(" ");
  if (/rate limit|too many|only request this after/i.test(text) || error?.status === 429) {
    return "For mange forsøk. Vent et minutt og prøv igjen.";
  }
  if (/failed to fetch|network|load failed/i.test(text)) return "Fikk ikke kontakt. Sjekk nettet og prøv igjen.";
  return "Koden stemte ikke. Be om en ny og prøv igjen.";
}

// Databasen er eldre enn 1.10.0 og kjenner ikke koder og nye familier.
export const OUTDATED_CODES = "Databasen kjenner ikke koder og nye familier ennå. En forelder må kjøre supabase/schema.sql på nytt.";
export const OUTDATED_PAIRING = "Databasen kjenner ikke tall for å koble til telefoner ennå. En forelder må kjøre supabase/schema.sql på nytt.";

export function missingFunction(error) {
  const text = [error?.code, error?.message, error?.details, error?.hint].filter(Boolean).join(" ");
  return /PGRST202|42883|Could not find the function/i.test(text);
}

export function redirectUrl() {
  return new URL(".", window.location.href).href;
}

// Koden fra e-posten gjelder i en time i Supabase. Så lenge husker telefonen e-posten den ble sendt til,
// så steget med koden er der hvis appen starter på nytt. På iPhone skjer det ofte når appen på
// hjemskjermen ligger i bakgrunnen mens man leser e-posten (1.21.0).
export const PENDING_LOGIN_MS = 60 * 60 * 1000;
// Supabase sender ikke en ny kode til samme adresse før det har gått et minutt.
export const RESEND_WAIT_MS = 60 * 1000;

// Det som er lagret om koden som er sendt, eller null når det mangler, er ødelagt, er fra fremtiden
// eller er over en time gammelt.
export function readPendingLogin(raw, now) {
  let saved = null;
  try {
    saved = JSON.parse(raw || "null");
  } catch {
    return null;
  }
  const email = typeof saved?.email === "string" ? saved.email.trim() : "";
  const sentAt = Number(saved?.sentAt);
  if (!email.includes("@") || email.length > 320 || !Number.isFinite(sentAt)) return null;
  if (sentAt > now || now - sentAt >= PENDING_LOGIN_MS) return null;
  return { email, sentAt, ...(saved.childLogin === true ? { childLogin: true } : {}) };
}

// Hele sekunder til «Send ny kode» kan trykkes igjen.
export function resendWait(sentAt, now) {
  if (!sentAt) return 0;
  return Math.min(RESEND_WAIT_MS / 1000, Math.max(0, Math.ceil((sentAt + RESEND_WAIT_MS - now) / 1000)));
}

// Paringstall (1.22.0). Telefonen til barnet husker tallet den viser, så det står der om appen starter på
// nytt. Databasen har bare en hash av tallet. Tallet gjelder i 10 minutter, og telefonen spør hvert
// tredje sekund om en voksen har skrevet det inn.
export const PAIRING_KEY = "kryssav-paring";
export const PAIRING_POLL_MS = 3000;
const PAIRING_MAX_MS = 20 * 60 * 1000;

// Tallet som er lagret, eller null når det mangler, er ødelagt, har gått ut eller er langt frem i tid.
export function readPairing(raw, now) {
  try {
    const data = JSON.parse(raw || "null");
    if (!data || typeof data.number !== "string" || !/^[0-9]{6}$/.test(data.number)) return null;
    if (!Number.isFinite(data.expiresAt) || data.expiresAt <= now || data.expiresAt > now + PAIRING_MAX_MS) return null;
    return { number: data.number, expiresAt: data.expiresAt };
  } catch {
    return null;
  }
}
