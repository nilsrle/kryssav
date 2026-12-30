/**
 * Ren domenelogikk for KryssAv.
 * Ingen DOM, nettverk eller lagring — den kan kjøres i nettleser og i tester.
 *
 * Begreper:
 * - Periode: en uke Fugl er hos Mamma og Nils, fra anker-fredag til og med fredagen etter.
 * - Oppgavekatalog: det foreldrene redigerer. Gjelder åpne oppgaver og fremtidige uker.
 * - Instans: en konkret oppgave i en bestemt uke, med eget beløp og status.
 * - Uken stenges når Fugl trykker «Send til en voksen», eller når perioden er over.
 *   Uferdige oppgaver gir ingen penger og flyttes ikke til neste uke.
 */

// Det som gjelder hele familien. Samværsplan, bonus, betaler og barnets emne ligger på hvert barn.
// autoSubmit: ved ukeslutt sendes det som er huket av, inn av seg selv. Av som standard.
export const DEFAULT_SETTINGS = {
  reminderWeekday: 2,
  reminderHour: 18,
  autoSubmit: false,
};

// De voksne i familien: de som betaler. Mamma og Nils er standard, også i prøvemodus.
// Id-en står i barnets betaler (payerMode), i ukens payerOverride og i utbetalingens payer.
export const DEFAULT_ADULTS = [
  { id: "nils", name: "Nils", position: 0 },
  { id: "mor", name: "Mamma", position: 1 },
];

// Navnet på hjemmet, som i «Fugl er hos Mamma og Nils denne uken».
export const DEFAULT_FAMILY_NAME = "Mamma og Nils";
export const MAX_ADULTS = 6;

// Grenser mot misbruk (SEC-08). Antallene er de samme som i guard_family_size i supabase/schema.sql.
// Databasen har romsligere grenser for lengden, så en rad som allerede er lagret, ikke stopper.
export const LIMITS = {
  children: 12,
  chores: 200,
  duties: 50,
  accounts: 30,
  titleChars: 80,
  childNameChars: 40,
  instructionsChars: 2000,
  criteria: 8,
  criterionChars: 120,
  groupChars: 40,
  accountNameChars: 80,
};

const ADULT_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;
const PAYER_MODE = /^(alternate_)?[a-z0-9][a-z0-9-]{0,39}$/;
const ALTERNATE = "alternate_";

// Første barn. Fugl er kallenavnet, og id-en «fugl» brukes i databasen og i ukenes id-er. Første uke
// starter den dagen tilstanden lages (blankState), med én uke om gangen, som en ny familie i
// databasen (create_family). Før 1.19.0 var det en fast dato og annenhver uke (DEMO-01).
export const DEFAULT_CHILD = {
  id: "fugl",
  name: "Fugl",
  position: 0,
  anchorDate: null,
  cycleDays: 7,
  stayDays: 6,
  bonusAmount: 50,
  bonusChores: 3,
  payerMode: "nils",
  reminderWeekday: null,
  reminderHour: null,
  pauseFrom: null,
  pauseUntil: null,
};

// Den lengste pausen en forelder kan sette for et barn (F-01), i dager fra første til siste dag.
export const MAX_PAUSE_DAYS = 366;

// Ikonene en forelder kan velge for en oppgave. Uten valg gjetter appen fra navnet (guessIcon).
export const CHORE_ICONS = [
  "🛁", "🚽", "🧹", "🧽", "🍽️", "🍳", "👕", "🧺", "🛏️", "🗑️", "👟", "🎒",
  "🐕", "🐈", "🪴", "🪟", "🚗", "🛒", "📚", "🧸", "🍂", "❄️", "🔧", "⭐",
];
export const MISSION_ICON = "💡";
const DEFAULT_ICON = "⭐";

// Første treff vinner, så de mest presise ordene står først.
const ICON_WORDS = [
  [/oppvask|tallerk|dekk(e)? på|bordet/i, "🍽️"],
  [/toalett|(^|[^a-zæøå])do([^a-zæøå]|$)|dass/i, "🚽"],
  [/bad|dusj|badekar/i, "🛁"],
  [/støvsug|feie|kost/i, "🧹"],
  [/middag|lag(e)? mat|frokost|lunsj|bake|koke/i, "🍳"],
  [/klesvask|vaskemaskin|tørk(e)? klær|henge opp|skittentøy/i, "🧺"],
  [/klær|brett|sokk/i, "👕"],
  [/søppel|søpla|resirk|pant/i, "🗑️"],
  [/matboks|gymtøy/i, "🎒"],
  [/sekk|skole|lekse/i, "📚"],
  [/sko|gang|entré/i, "👟"],
  [/seng|sengetøy|rommet|soverom/i, "🛏️"],
  [/hund|luft/i, "🐕"],
  [/katt|kattesand|dyr|fisk|kanin/i, "🐈"],
  [/plante|blomst|vann(e)? /i, "🪴"],
  [/vindu/i, "🪟"],
  [/bil/i, "🚗"],
  [/handle|butikk/i, "🛒"],
  [/leke|lego/i, "🧸"],
  [/løv|hage|plen|gress|rake/i, "🍂"],
  [/snø|måke/i, "❄️"],
  [/fiks|repar|skru|mal(e)? /i, "🔧"],
  [/vask|tørk(e)? støv|rydd|kjøkken|benk/i, "🧽"],
];

export function guessIcon(title) {
  const text = String(title || "");
  const hit = ICON_WORDS.find(([pattern]) => pattern.test(text));
  return hit ? hit[1] : DEFAULT_ICON;
}

export function choreIcon(chore) {
  return CHORE_ICONS.includes(chore?.icon) ? chore.icon : guessIcon(chore?.title);
}

// Ikonet til en oppgave i en uke. Det følger oppgaven i listen, så en forelder kan bytte det senere.
export function instanceIcon(state, item) {
  if (item.missionId) return MISSION_ICON;
  const chore = (state.chores || []).find((other) => other.id === item.choreId);
  return chore ? choreIcon(chore) : guessIcon(item.title);
}

export const SEED_CHORES = [
  {
    id: "bad",
    title: "Vask badet oppe",
    amountKr: 80,
    position: 0,
    active: true,
    doneCriteria: ["Speil klart", "Håndkle på krok", "Søppel tømt"],
    instructions:
      "Spray speilet og vasken, tørk over, og heng håndkleet på kroken. Bytt pose hvis søppelet er fullt.",
    instructionImage: null,
    egetOmrade: false,
    choiceGroup: null,
    choicePick: null,
  },
  {
    id: "gang",
    title: "Vask og rydd skogangen",
    amountKr: 70,
    position: 1,
    active: true,
    doneCriteria: ["Sko på plass", "Gulvet er ryddet"],
    instructions: "Sett skoene på plass og kost eller tørk gulvet.",
    instructionImage: null,
    egetOmrade: false,
    choiceGroup: null,
    choicePick: null,
  },
  {
    id: "oppvask-1",
    title: "Ta ut av oppvaskmaskin",
    amountKr: 50,
    position: 2,
    active: true,
    doneCriteria: ["Alt er tatt ut", "Bestikk i skuffen"],
    instructions: "Tøm maskinen og sett ting der de pleier å stå.",
    instructionImage: null,
    egetOmrade: false,
    choiceGroup: null,
    choicePick: null,
  },
  {
    id: "oppvask-2",
    title: "Ta ut av oppvaskmaskin",
    amountKr: 50,
    position: 3,
    active: true,
    doneCriteria: ["Alt er tatt ut", "Bestikk i skuffen"],
    instructions: "Tøm maskinen og sett ting der de pleier å stå.",
    instructionImage: null,
    egetOmrade: false,
    choiceGroup: null,
    choicePick: null,
  },
  {
    id: "klaer-1",
    title: "Brett klær",
    amountKr: 40,
    position: 4,
    active: true,
    doneCriteria: ["Klærne er brettet", "Lagt der de skal være"],
    instructions: "Brett de rene klærne og legg dem i skapet eller skuffen.",
    instructionImage: null,
    egetOmrade: false,
    choiceGroup: null,
    choicePick: null,
  },
  {
    id: "klaer-2",
    title: "Brett klær",
    amountKr: 40,
    position: 5,
    active: true,
    doneCriteria: ["Klærne er brettet", "Lagt der de skal være"],
    instructions: "Brett de rene klærne og legg dem i skapet eller skuffen.",
    instructionImage: null,
    egetOmrade: false,
    choiceGroup: null,
    choicePick: null,
  },
  {
    id: "middag",
    title: "Hjelp til med middag",
    amountKr: 40,
    position: 6,
    active: true,
    doneCriteria: ["Du har hjulpet med det du ble bedt om", "Ryddet etter deg"],
    instructions: "Spør en voksen hva du kan hjelpe med. Gjør det, og rydd det du har brukt.",
    instructionImage: null,
    egetOmrade: false,
    choiceGroup: null,
    choicePick: null,
  },
];

export const BIRD_UNLOCKS = [
  { at: 0, id: "base", name: "Fuglen" },
  { at: 1, id: "bow", name: "Sløyfe" },
  { at: 3, id: "beanie", name: "Lue" },
  { at: 6, id: "scarf", name: "Skjerf" },
  { at: 10, id: "crown", name: "Krone" },
  { at: 15, id: "stars", name: "Stjerner" },
];

const MONTHS = [
  "januar",
  "februar",
  "mars",
  "april",
  "mai",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "desember",
];

const WEEKDAYS = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];

export function blankState(today = osloToday()) {
  return {
    seeded: true,
    familyId: null,
    familyName: DEFAULT_FAMILY_NAME,
    adults: DEFAULT_ADULTS.map((adult) => ({ ...adult })),
    settings: { ...DEFAULT_SETTINGS },
    children: [{ ...DEFAULT_CHILD, anchorDate: today }],
    chores: SEED_CHORES.map((chore) => ({ ...chore, childId: DEFAULT_CHILD.id, icon: null, doneCriteria: [...chore.doneCriteria] })),
    duties: [],
    periods: {},
    instances: [],
    payouts: [],
    dutyChecks: {},
    reminderLog: [],
    allowedEmails: [],
    missions: [],
    goals: [],
  };
}

export function addDays(iso, days) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function diffDays(fromIso, toIso) {
  const ms = Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

export function weekdayOf(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function weekdayName(index) {
  return WEEKDAYS[index] || "";
}

// Å lage et Intl-format er dyrt, mye dyrere enn å bruke det. Før 1.20.0 ble det laget et nytt for hvert
// beløp og hver dato, og det var mesteparten av tiden det tok å tegne Penger, Uker og Godkjenn (PERF-10).
// Formatene lages første gang de trengs, og brukes om igjen.
const formats = new Map();
function format(key, make) {
  if (!formats.has(key)) formats.set(key, make());
  return formats.get(key);
}

export function osloToday(now = new Date()) {
  return format("day", () => new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Oslo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })).format(now);
}

export function osloHour(now = new Date()) {
  const value = format("hour", () => new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Oslo",
    hour: "2-digit",
    hourCycle: "h23",
  })).format(now);
  return Number(value);
}

// Et tidspunkt i norsk tid, for eksempel «5. desember kl. 14.08». Tom når verdien ikke er et tidspunkt.
export function formatMoment(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const time = format("time", () => new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Oslo",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })).format(date).replace(":", ".");
  return `${formatShortDate(osloToday(date))} kl. ${time}`;
}

export function formatKr(amount) {
  const value = Math.round(Number(amount) || 0);
  return `${format("kr", () => new Intl.NumberFormat("nb-NO")).format(value)} kr`;
}

export function formatDate(iso) {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  return `${day}. ${MONTHS[month - 1]} ${year}`;
}

export function formatShortDate(iso) {
  if (!iso) return "";
  const [, month, day] = iso.split("-").map(Number);
  return `${day}. ${MONTHS[month - 1]}`;
}

export function formatRange(start, end) {
  const [startYear, startMonth, startDay] = start.split("-").map(Number);
  const [endYear, endMonth, endDay] = end.split("-").map(Number);
  if (startYear === endYear && startMonth === endMonth) {
    return `${startDay}.–${endDay}. ${MONTHS[startMonth - 1]}`;
  }
  if (startYear === endYear) {
    return `${startDay}. ${MONTHS[startMonth - 1]} – ${endDay}. ${MONTHS[endMonth - 1]}`;
  }
  return `${formatShortDate(start)} ${startYear} – ${formatShortDate(end)} ${endYear}`;
}

export function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

export function normalizeSettings(input = {}) {
  return {
    reminderWeekday: clampInt(input.reminderWeekday ?? DEFAULT_SETTINGS.reminderWeekday, 0, 6, 2),
    reminderHour: clampInt(input.reminderHour ?? DEFAULT_SETTINGS.reminderHour, 0, 23, 18),
    autoSubmit: input.autoSubmit === true,
  };
}

export function normalizeAdult(input = {}, index = 0) {
  const id = String(input.id || "").trim();
  return {
    id: ADULT_ID.test(id) ? id : `v-${index + 1}`,
    name: String(input.name || "").trim().slice(0, 40) || "Voksen",
    position: Number.isFinite(Number(input.position)) ? Number(input.position) : index,
    ...(input.accountRef ? { accountRef: String(input.accountRef) } : {}),
  };
}

// De voksne i rekkefølge. Uten liste (eldre lagring) gjelder Mamma og Nils.
export function adultsOf(state) {
  const list = Array.isArray(state?.adults) ? state.adults : DEFAULT_ADULTS;
  return list.slice().sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
}

export function adultById(state, id) {
  return adultsOf(state).find((adult) => adult.id === id) || null;
}

// «hos …» i tekstene. En familie uten navn er «familien».
export function homeName(state) {
  return String(state?.familyName || "").trim() || "familien";
}

function optionalInt(value, min, max, fallback) {
  if (value == null || value === "") return null;
  return clampInt(value, min, max, fallback);
}

// En dato som finnes, skrevet som 2026-12-21. «2026-02-30» er ikke en dato.
export function isIsoDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;
}

// Pausen til et barn (F-01): første og siste dag, eller ingen. Begge eller ingen, og høyst et år.
function normalizePause(from, until) {
  if (!isIsoDate(from) || !isIsoDate(until)) return { from: null, until: null };
  if (until < from || diffDays(from, until) > MAX_PAUSE_DAYS) return { from: null, until: null };
  return { from, until };
}

// En uke er på pause når den begynner innenfor pausen. pauseUntil er siste dag i den siste uken.
// maintain_periods i supabase/schema.sql bruker samme regel. Endres den, må begge endres.
export function pausedOn(child, start) {
  return Boolean(child?.pauseFrom && child.pauseUntil && start && child.pauseFrom <= start && start <= child.pauseUntil);
}

// Pausen som gjelder nå eller kommer, eller null når den er over. now sier om uken i dag er på pause.
export function pauseOf(child, today) {
  if (!child?.pauseFrom || !child.pauseUntil || child.pauseUntil < today) return null;
  const week = periodForDate(today, child);
  return { from: child.pauseFrom, until: child.pauseUntil, now: Boolean(week && pausedOn(child, week.start)) };
}

// Valgene for hvem som betaler: én voksen hver uke, eller etter tur med en av dem først.
export function payerModes(adults = DEFAULT_ADULTS) {
  const fixed = adults.map((adult) => ({ value: adult.id, label: `Alltid ${adult.name}` }));
  if (adults.length < 2) return fixed;
  const turn = adults.length === 2 ? "Annenhver" : "Etter tur";
  return [...fixed, ...adults.map((adult) => ({ value: `${ALTERNATE}${adult.id}`, label: `${turn}, ${adult.name} først` }))];
}

export function normalizeChild(input = {}, position = 0) {
  const child = { ...DEFAULT_CHILD, ...input };
  const cycleDays = clampInt(child.cycleDays, 2, 60, DEFAULT_CHILD.cycleDays);
  const pause = normalizePause(child.pauseFrom, child.pauseUntil);
  return {
    id: String(child.id || "").trim() || DEFAULT_CHILD.id,
    name: String(child.name || "").trim().slice(0, 40) || "Barn",
    position: Number.isFinite(Number(input.position)) ? Number(input.position) : position,
    anchorDate: /^\d{4}-\d{2}-\d{2}$/.test(child.anchorDate || "") ? child.anchorDate : osloToday(),
    cycleDays,
    stayDays: clampInt(child.stayDays, 0, cycleDays - 1, DEFAULT_CHILD.stayDays),
    bonusAmount: clampInt(child.bonusAmount, 0, 10000, DEFAULT_CHILD.bonusAmount),
    bonusChores: clampInt(child.bonusChores, 0, 50, DEFAULT_CHILD.bonusChores),
    ...(Array.isArray(child.payerIds) && child.payerIds.length ? { payerIds: [...child.payerIds] } : {}),
    payerMode: PAYER_MODE.test(String(child.payerMode || "")) ? child.payerMode : DEFAULT_CHILD.payerMode,
    reminderWeekday: optionalInt(child.reminderWeekday, 0, 6, 2),
    reminderHour: optionalInt(child.reminderHour, 0, 23, 18),
    birdName: String(child.birdName || "").trim().slice(0, 24),
    birdOutfit: BIRD_UNLOCKS.some(o => o.id === child.birdOutfit) ? child.birdOutfit : "auto",
    wardrobe: validWardrobe(child.wardrobe) ? { ...child.wardrobe } : null,
    birdGoal: BIRD_GOALS.find(g => g.id === child.birdGoal)?.id ?? null,
    favorite: validWardrobe(child.favorite) ? { ...child.favorite } : null,
    birdQuiet: child.birdQuiet === true,
    birdHidden: child.birdHidden === true,
    birdPersonality: personalityId(child.birdPersonality),
    pauseFrom: pause.from,
    pauseUntil: pause.until,
  };
}

// Data fra før det fantes flere barn: alt blir det første barnets, og ukene får barnet i id-en.
// Samme flytting gjør supabase/schema.sql i databasen.
export function upgradeLegacyState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw.children)) return raw;
  const old = raw.settings || {};
  const child = normalizeChild({
    anchorDate: old.anchorDate,
    cycleDays: old.cycleDays,
    stayDays: old.stayDays,
    bonusAmount: old.bonusAmount,
    bonusChores: old.bonusChores,
    payerMode: old.payerMode,
    reminderWeekday: old.fuglReminderWeekday,
    reminderHour: old.fuglReminderHour,
  });
  const id = child.id;
  const rename = (periodId) => (!periodId || String(periodId).startsWith(`${id}_`) ? periodId : periodKey(id, periodId));
  const periods = {};
  for (const period of Object.values(raw.periods || {})) {
    const newId = rename(period.id);
    periods[newId] = { ...period, id: newId, childId: id };
  }
  const dutyChecks = Object.keys(raw.dutyChecks || {}).length ? { [id]: raw.dutyChecks } : {};
  return {
    ...raw,
    settings: { reminderWeekday: old.reminderWeekday, reminderHour: old.reminderHour },
    children: [child],
    chores: Array.isArray(raw.chores) ? raw.chores.map((chore) => ({ ...chore, childId: chore.childId ?? id })) : raw.chores,
    duties: Array.isArray(raw.duties) ? raw.duties.map((duty) => ({ ...duty, childId: duty.childId ?? id })) : raw.duties,
    periods,
    instances: (raw.instances || []).map((item) => ({
      ...item,
      periodId: rename(item.periodId),
      originPeriodId: rename(item.originPeriodId),
      childId: id,
      shared: false,
      takenBy: null,
    })),
    payouts: (raw.payouts || []).map((item) => ({ ...item, periodId: rename(item.periodId), childId: id })),
    dutyChecks,
    reminderLog: (raw.reminderLog || []).map((day) => (String(day).includes("|") ? day : reminderKey(id, day))),
    allowedEmails: (raw.allowedEmails || []).map((item) => (item.role === "child" ? { ...item, childId: item.childId ?? id } : item)),
  };
}

export function childrenOf(state) {
  return (state.children || []).slice().sort((a, b) => a.position - b.position || String(a.name).localeCompare(String(b.name), "nb"));
}

export function childById(state, id) {
  return (state.children || []).find((child) => child.id === id) || null;
}

export function childName(state, id) {
  return childById(state, id)?.name || "Barnet";
}

// Oppgaver barnet har: sine egne og de felles.
export function choresFor(state, childId) {
  return state.chores.filter((chore) => !chore.childId || chore.childId === childId);
}

export function dutiesFor(state, childId) {
  return state.duties.filter((duty) => !duty.childId || duty.childId === childId);
}

// Ukens id har barnet foran datoen, så to barn kan ha uke fra samme dag.
// Understrek, ikke kolon: kolon og punktum er reserverte tegn i filtrene til Supabase.
export function periodKey(childId, start) {
  return childId ? `${childId}_${start}` : start;
}

export function periodFromIndex(index, plan) {
  const start = addDays(plan.anchorDate, index * plan.cycleDays);
  return {
    id: periodKey(plan.id, start),
    childId: plan.id || null,
    start,
    end: addDays(start, plan.stayDays),
    index,
  };
}

export function periodIndexForDate(iso, plan) {
  const days = diffDays(plan.anchorDate, iso);
  if (days < 0) return -1;
  return Math.floor(days / plan.cycleDays);
}

export function isHere(iso, plan) {
  const days = diffDays(plan.anchorDate, iso);
  if (days < 0) return false;
  return days % plan.cycleDays <= plan.stayDays;
}

export function periodForDate(iso, plan) {
  if (!isHere(iso, plan)) return null;
  return periodFromIndex(periodIndexForDate(iso, plan), plan);
}

export function nextPeriodStart(iso, plan) {
  if (iso < plan.anchorDate) return plan.anchorDate;
  const current = periodForDate(iso, plan);
  if (current) return addDays(current.start, plan.cycleDays);
  const index = periodIndexForDate(iso, plan);
  return addDays(plan.anchorDate, (index + 1) * plan.cycleDays);
}

export function periodsThrough(iso, plan) {
  if (iso < plan.anchorDate) return [periodFromIndex(0, plan)];
  const last = periodIndexForDate(iso, plan);
  const extra = isHere(iso, plan) ? 1 : 0;
  const periods = [];
  for (let index = 0; index <= last + extra; index += 1) {
    periods.push(periodFromIndex(index, plan));
  }
  return periods;
}

// Hvem som betaler uken. adults er familiens voksne i rekkefølge (adultsOf).
// «alternate_nils» med Nils og Mamma: Nils i uke 0, 2, 4 … og Mamma i uke 1, 3, 5 …
// Med flere voksne går det på rundgang. En voksen som ikke finnes lenger, blir den første.
export function payerOrder(child, chosen) {
  return child?.payerIds?.length === chosen.length && child.payerIds.every(id => chosen.includes(id))
    ? child.payerIds : chosen;
}

export function selectedPayers(plan, adults) {
  const mode = String(plan?.payerMode || "");
  if (!mode.startsWith(ALTERNATE)) return [adults.find(a => a.id === mode) || adults[0]].filter(Boolean);
  if (!plan.payerIds?.length) return adults; // Eldre lagring, før 1.36.
  return plan.payerIds.map(id => adults.find(a => a.id === id)).filter(Boolean);
}

export function payerFor(period, plan, adults = DEFAULT_ADULTS) {
  const ids = adults.map((adult) => adult.id);
  const known = (id) => !ids.length || ids.includes(id);
  if (period?.payerOverride && known(period.payerOverride)) return period.payerOverride;
  const mode = String(plan?.payerMode || "");
  if (mode.startsWith(ALTERNATE)) {
    const start = mode.slice(ALTERNATE.length);
    const rotation = selectedPayers(plan, adults).map(a => a.id);
    if (!rotation.length) return ids[0] || start;
    const first = Math.max(0, rotation.indexOf(start));
    return rotation[(first + (period?.index || 0)) % rotation.length];
  }
  if (mode && known(mode)) return mode;
  return ids[0] || DEFAULT_CHILD.payerMode;
}

const LEGACY_PAYERS = { nils: "Nils", mor: "Mamma" };

export function payerName(payer, adults = DEFAULT_ADULTS) {
  return adults.find((adult) => adult.id === payer)?.name || LEGACY_PAYERS[payer] || String(payer || "");
}

// Hvilken gang dette er blant oppgavene med samme navn i uken, for eksempel { index: 1, count: 2 }.
// Barnet ser «1. gang av 2» (fra 1.23.4). Forelderen ser «(1/2)» fra occurrenceLabel.
export function occurrenceOf(item, items, chores = []) {
  const key = item.title.trim().toLowerCase();
  const same = items.filter((other) => other.title.trim().toLowerCase() === key);
  if (same.length < 2) return { index: 1, count: 1 };
  const rank = (entry) => {
    if (Number.isFinite(entry.position)) return entry.position;
    const chore = chores.find((candidate) => candidate.id === entry.choreId);
    if (chore && Number.isFinite(chore.position)) return chore.position;
    return entry.sortOrder ?? 0;
  };
  const ordered = same.slice().sort((a, b) => rank(a) - rank(b) || String(a.id).localeCompare(String(b.id)));
  const index = ordered.findIndex((other) => other.id === item.id) + 1;
  return { index, count: ordered.length };
}

export function occurrenceLabel(item, items, chores = []) {
  const { index, count } = occurrenceOf(item, items, chores);
  return count < 2 ? item.title : `${item.title} (${index}/${count})`;
}

// Bildet står på oppgaven i katalogen (PERF-07, fra 1.20.0). En uke fra før 1.20.0 kan ha en egen kopi.
// Den brukes bare når oppgaven er borte fra katalogen og databasen ikke har tømt kopiene ennå.
export function instructionImageOf(item, state) {
  const chore = item.choreId ? (state.chores || []).find((other) => other.id === item.choreId) : null;
  return chore ? chore.instructionImage || null : item.instructionImage || null;
}

// Like kopier står på én rad hos barnet, med én boks per gang (fra 1.23.4). Hver kopi er fortsatt en egen
// oppgave som hukes av, godkjennes og betales for seg, så reglene er de samme. Bare kopier som er helt
// like, slås sammen: samme navn, beløp, punkter, forklaring, bilde, beskjed fra en forelder, felles eller
// ikke, og samme status. Et eget oppdrag, et eget område og et valg står alltid alene. items står i den
// rekkefølgen de vises, og raden står der den første kopien står.
export function copyRows(items, state) {
  const rows = [];
  const byKey = new Map();
  for (const item of items) {
    const alone = item.missionId || item.oneOff || item.egetOmrade || String(item.choiceGroup || "").trim();
    const key = alone ? null : JSON.stringify([
      item.title.trim().toLowerCase(),
      item.amountKr,
      item.doneCriteria || [],
      item.instructions || "",
      instructionImageOf(item, state) || "",
      item.reviewNote || "",
      !!item.shared,
      item.status,
      item.childId,
    ]);
    if (key && byKey.has(key)) {
      byKey.get(key).push(item);
      continue;
    }
    const row = [item];
    if (key) byKey.set(key, row);
    rows.push(row);
  }
  return rows;
}

// Rekkefølgen etter at barnet flytter en hel rad ett steg opp (-1) eller ned (1) (fra 1.23.4). Gir id-ene i
// den nye rekkefølgen, eller null når raden allerede står øverst eller nederst. Kopiene på en rad blir
// stående sammen.
export function moveRow(rows, id, direction) {
  const index = rows.findIndex((row) => row.some((item) => item.id === id));
  const swap = index + direction;
  if (index < 0 || swap < 0 || swap >= rows.length) return null;
  const order = rows.slice();
  [order[index], order[swap]] = [order[swap], order[index]];
  return order.flat().map((item) => item.id);
}

// Flyttingene, ett steg opp om gangen, som gjør rekkefølgen current om til target. Databasen flytter en
// oppgave ett steg av gangen (child_action 'move'), og reorderInstances gjør det samme lokalt.
export function stepMoves(current, target) {
  const order = current.slice();
  const moves = [];
  target.forEach((id, place) => {
    for (let at = order.indexOf(id); at > place; at -= 1) {
      [order[at - 1], order[at]] = [order[at], order[at - 1]];
      moves.push({ id, direction: -1 });
    }
  });
  return moves;
}

// Hvor mange ganger i uken en oppgave kan stå i katalogen (fra 1.24.0). Hver gang er en egen oppgave.
export const MAX_TIMES = 7;

// Like kopier står på én rad i katalogen hos forelderen, med «Ganger per uke» (fra 1.24.0). Kopiene er
// fortsatt egne oppgaver, så hver gang hukes av, godkjennes og betales for seg. Bare kopier som er helt
// like, slås sammen: samme navn, beløp, punkter, forklaring, bilde, ikon og barn. Et eget område og en
// oppgave i en valggruppe står alltid alene. Gir null for en oppgave som står alene.
function copyKey(chore) {
  if (chore.egetOmrade || String(chore.choiceGroup || "").trim()) return null;
  return JSON.stringify([
    String(chore.title || "").trim().toLowerCase(),
    chore.amountKr,
    chore.doneCriteria || [],
    chore.instructions || "",
    chore.instructionImage || "",
    chore.icon || "",
    chore.childId || null,
    chore.active !== false,
  ]);
}

// Radene i katalogen. chores står i den rekkefølgen de vises, og raden står der den første kopien står.
export function catalogRows(chores) {
  const rows = [];
  const byKey = new Map();
  for (const chore of chores) {
    const key = copyKey(chore);
    if (key && byKey.has(key)) {
      byKey.get(key).push(chore);
      continue;
    }
    const row = [chore];
    if (key) byKey.set(key, row);
    rows.push(row);
  }
  return rows;
}

// Kopiene på samme rad som oppgaven, oppgaven selv med, i den rekkefølgen de står.
export function choreCopies(state, id) {
  const chore = state.chores.find((item) => item.id === id);
  if (!chore) return [];
  const key = copyKey(chore);
  if (!key) return [chore];
  return state.chores.filter((item) => copyKey(item) === key).sort((a, b) => a.position - b.position);
}

export function parseTimes(value) {
  const text = String(value ?? "").trim();
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return number >= 1 && number <= MAX_TIMES ? number : null;
}

export function groupsOf(chores) {
  const map = new Map();
  for (const chore of chores) {
    if (!chore.active || chore.egetOmrade) continue;
    const name = String(chore.choiceGroup || "").trim();
    if (!name) continue;
    if (!map.has(name)) map.set(name, { name, pick: null, chores: [] });
    const group = map.get(name);
    group.chores.push(chore);
    // Som i databasen: står det ulike tall i gruppen, gjelder det minste.
    if (chore.choicePick) group.pick = Math.min(group.pick ?? 20, clampInt(chore.choicePick, 1, 20, 1));
  }
  return [...map.values()].map((group) => ({
    ...group,
    pick: Math.min(group.pick ?? 1, group.chores.length),
    chores: group.chores.slice().sort((a, b) => a.position - b.position),
  }));
}

export function fixedChores(chores) {
  return chores
    .filter((chore) => chore.active && (chore.egetOmrade || !String(chore.choiceGroup || "").trim()))
    .slice()
    .sort((a, b) => a.position - b.position);
}

// Det barnet får i en vanlig uke når alt er gjort og godkjent (1.25.0). Vises under Oppgaver hos de voksne.
// Samme oppgaver som uken får: de faste (egne og felles) og like mange fra hver valggruppe som barnet skal
// velge. Har oppgavene i en valggruppe ulikt beløp, kommer det an på hva barnet velger, og summen er et
// spenn (minKr til maxKr). Bonusen er med når uken har nok oppgaver til å nå den. Felles oppgaver er med,
// selv om et søsken kan ta dem først. Ekstra oppgaver (oppdrag) og hverdagsplikter er ikke med.
export function weekPotential(state, childId) {
  const child = childById(state, childId);
  const chores = choresFor(state, childId);
  const fixed = fixedChores(chores);
  const add = (list) => list.reduce((total, chore) => total + (Number(chore.amountKr) || 0), 0);
  let lowKr = add(fixed);
  let highKr = lowKr;
  let count = fixed.length;
  for (const group of groupsOf(chores)) {
    const amounts = group.chores.map((chore) => Number(chore.amountKr) || 0).sort((a, b) => a - b);
    lowKr += amounts.slice(0, group.pick).reduce((total, kr) => total + kr, 0);
    highKr += amounts.slice(amounts.length - group.pick).reduce((total, kr) => total + kr, 0);
    count += group.pick;
  }
  const need = child?.bonusChores || 0;
  const amount = child?.bonusAmount || 0;
  const bonusKr = need > 0 && amount > 0 && count >= need ? amount : 0;
  return {
    count,
    choreMinKr: lowKr,
    choreMaxKr: highKr,
    bonusKr,
    bonusNeed: need > 0 && amount > 0 ? need : 0,
    minKr: lowKr + bonusKr,
    maxKr: highKr + bonusKr,
    shared: fixed.some((chore) => !chore.childId),
  };
}

function emptyPeriod(meta) {
  return {
    id: meta.id,
    childId: meta.childId || null,
    start: meta.start,
    end: meta.end,
    index: meta.index,
    payerOverride: null,
    bonusAwarded: false,
    feedback: null,
    picks: {},
    requirements: { fixedIds: [], groups: [] },
    requirementsFrozen: false,
    menuCreated: false,
    closed: false,
    paused: false,
  };
}

function instanceId(periodId, choreId) {
  return `i-${periodId}-${choreId}`;
}

function snapshotFromChore(chore, period) {
  return {
    id: instanceId(period.id, chore.id),
    periodId: period.id,
    childId: period.childId || null,
    choreId: chore.id,
    missionId: null,
    originPeriodId: period.id,
    shared: !chore.childId,
    takenBy: null,
    title: chore.title,
    amountKr: chore.amountKr,
    doneCriteria: [...(chore.doneCriteria || [])],
    criteriaDone: [],
    instructions: chore.instructions || "",
    // Bildet ligger bare på oppgaven i katalogen, og uken viser det derfra (PERF-07, fra 1.20.0).
    // Før ble det kopiert inn i hver uke, og hver innlasting hentet det på nytt for alle ukene.
    instructionImage: null,
    egetOmrade: !!chore.egetOmrade,
    choiceGroup: chore.egetOmrade ? null : String(chore.choiceGroup || "").trim() || null,
    oneOff: false,
    sortOrder: chore.position,
    status: "open",
    checked: false,
    submittedOn: null,
    reviewNote: null,
  };
}

function syncRequirements(state, period, today) {
  if (period.requirementsFrozen || period.closed) {
    period.requirementsFrozen = true;
    return;
  }
  const ended = today > period.end;
  if (ended && period.menuCreated && period.requirements) {
    period.requirementsFrozen = true;
    return;
  }
  const chores = choresFor(state, period.childId);
  const groups = groupsOf(chores);
  period.requirements = {
    fixedIds: fixedChores(chores).map((chore) => chore.id),
    groups: groups.map((group) => ({ name: group.name, pick: group.pick })),
  };
  if (ended) period.requirementsFrozen = true;
}

function overlaps(a, b) {
  return Boolean(a && b && a.start <= b.end && a.end >= b.start);
}

// Barnet som har tatt en felles oppgave i en uke som overlapper. Avhuket, venter eller godkjent teller.
export function sharedClaimer(state, choreId, childId, start, end) {
  const range = { start, end };
  const hit = state.instances
    .filter((item) => {
      if (item.choreId !== choreId || !item.shared || item.childId === childId) return false;
      const claimed = (item.status === "open" && item.checked) || item.status === "pending" || item.status === "approved";
      return claimed && overlaps(state.periods[item.periodId], range);
    })
    .sort((a, b) => String(a.childId).localeCompare(String(b.childId)))[0];
  return hit ? hit.childId : null;
}

// Én jobb, ett barn: den som huker av først, tar oppgaven fra søsken med uke samtidig.
function claimShared(state, instance) {
  if (!instance.shared) return;
  const period = state.periods[instance.periodId];
  for (const other of state.instances) {
    if (other === instance || other.choreId !== instance.choreId || !other.shared) continue;
    if (other.childId === instance.childId || other.status !== "open") continue;
    if (!overlaps(period, state.periods[other.periodId])) continue;
    other.status = "taken";
    other.takenBy = instance.childId;
    other.checked = false;
    other.criteriaDone = [];
  }
}

// Huker barnet av igjen, kommer oppgaven tilbake hos søsken med en uke som fortsatt er åpen.
function releaseShared(state, instance, today) {
  if (!instance.shared) return;
  const period = state.periods[instance.periodId];
  for (const other of state.instances) {
    if (other.status !== "taken" || other.takenBy !== instance.childId || other.choreId !== instance.choreId) continue;
    const otherPeriod = state.periods[other.periodId];
    if (!otherPeriod || otherPeriod.closed || (today && today > otherPeriod.end)) continue;
    if (!overlaps(period, otherPeriod)) continue;
    other.status = "open";
    other.takenBy = null;
  }
}

function ensureInstances(state, period) {
  const existing = (choreId) =>
    state.instances.some((item) => item.periodId === period.id && item.choreId === choreId);
  const chores = choresFor(state, period.childId);

  for (const chore of fixedChores(chores)) {
    if (existing(chore.id)) continue;
    const instance = snapshotFromChore(chore, period);
    const claimer = instance.shared ? sharedClaimer(state, chore.id, period.childId, period.start, period.end) : null;
    if (claimer) {
      instance.status = "taken";
      instance.takenBy = claimer;
    }
    state.instances.push(instance);
  }

  const groups = groupsOf(chores);
  for (const group of groups) {
    const picks = period.picks[group.name] || [];
    for (const choreId of picks) {
      const chore = group.chores.find((item) => item.id === choreId);
      if (!chore || existing(chore.id)) continue;
      const instance = snapshotFromChore(chore, period);
      instance.choiceGroup = group.name;
      state.instances.push(instance);
    }
  }
}

// Huket av, med alle punktene sjekket. Bare det kan sendes inn.
function readyToSubmit(instance) {
  return instance.checked && instance.doneCriteria.every((item) => instance.criteriaDone.includes(item));
}

// En uke på pause (F-01) lager ingen oppgaver og får ingen ekstra oppgaver, og den har ingen krav.
// Det barnet ikke har huket av, fjernes, og det samme gjør felles oppgaver et søsken har tatt. Det barnet
// har huket av, sendt inn eller fått godkjent, blir, og det gjør også ekstra oppgaver som alt ligger i uken.
// Tas pausen bort mens uken er åpen, lager materialize oppgavene igjen. maintain_periods gjør det samme.
function pauseWeek(state, period, today) {
  if (!period.requirementsFrozen) period.requirements = { fixedIds: [], groups: [] };
  state.instances = state.instances.filter(
    (item) =>
      item.periodId !== period.id ||
      item.missionId ||
      item.oneOff ||
      !((item.status === "open" && !item.checked) || item.status === "taken"),
  );
  if (today > period.end) forfeitOpen(state, period);
}

// Dagen etter siste dag stenges uken. Det som er åpent, blir «Ikke gjort» og gir ingen penger.
// Har familien slått på autoSubmit, sendes det som er huket av, inn som om barnet trykket på siste dag.
// maintain_periods i supabase/schema.sql gjør det samme. Endres regelen, må begge endres.
function forfeitOpen(state, period) {
  const autoSubmit = state.settings?.autoSubmit === true;
  for (const instance of state.instances) {
    if (instance.periodId !== period.id || instance.status !== "open") continue;
    if (autoSubmit && readyToSubmit(instance)) {
      instance.status = "pending";
      instance.submittedOn = period.end;
      instance.reviewNote = null;
      continue;
    }
    instance.status = "missed";
    instance.checked = false;
    instance.criteriaDone = [];
  }
  period.closed = true;
  period.requirementsFrozen = true;
}

export function materialize(state, today) {
  state.settings = normalizeSettings(state.settings);
  state.children = (state.children || []).map((child, index) => normalizeChild(child, index));
  for (const child of childrenOf(state)) materializeChild(state, child, today);
  return state;
}

function materializeChild(state, child, today) {
  // En uke som er over, lages ikke i ettertid, akkurat som i databasen. Ellers ville et nytt barn
  // med første uke i fortiden, eller en flyttet startdato, fått en historikk med uker som aldri fantes.
  const metas = periodsThrough(today, child).filter((meta) => state.periods[meta.id] || meta.end >= today);
  for (const meta of metas) {
    if (!state.periods[meta.id]) state.periods[meta.id] = emptyPeriod(meta);
    else {
      state.periods[meta.id].childId = child.id;
      state.periods[meta.id].start = meta.start;
      state.periods[meta.id].end = meta.end;
      state.periods[meta.id].index = meta.index;
    }
  }
  // En stengt uke med låste krav og ingen åpne oppgaver kan ikke endre seg her. Før 1.20.0 gikk
  // materialize gjennom alle ukene ved hver tegning, og tiden vokste med kvadratet av historikken (PERF-10).
  const withOpen = new Set(state.instances.filter((item) => item.status === "open").map((item) => item.periodId));
  for (const meta of metas) {
    if (meta.start > today) continue;
    const period = state.periods[meta.id];
    // Pausen settes på uken mens den pågår. Når uken er over, står den fast, så historikken ikke endrer
    // seg om pausen endres senere.
    if (!period.closed && today <= period.end) period.paused = pausedOn(child, period.start);
    if (period.closed && period.requirementsFrozen && !withOpen.has(period.id)) continue;
    if (period.paused && !period.closed) {
      pauseWeek(state, period, today);
      continue;
    }
    const openNow = period.start <= today && period.end >= today;
    if (!period.requirementsFrozen) syncRequirements(state, period, today);
    if (!period.closed && (!period.menuCreated || openNow)) {
      ensureInstances(state, period);
      period.menuCreated = true;
    }
    if (openNow && !period.closed) placeMissions(state, child.id, period);
    if (today > period.end) forfeitOpen(state, period);
    if (!period.requirementsFrozen && periodQualifies(state, period)) period.requirementsFrozen = true;
  }
  // En åpen uke fra før startdatoen ble flyttet, stenges også når den er over.
  for (const period of Object.values(state.periods)) {
    if (period.childId === child.id && !period.closed && today > period.end) forfeitOpen(state, period);
  }
  return state;
}

export function isExtraInstance(item) {
  return !!(item?.missionId || item?.oneOff);
}

// En felles oppgave som et søsken har tatt, teller som ferdig, men gir ikke uken noe å vise til alene.
// Et eget oppdrag eller en engangsoppgave fra foreldre er ekstra. Det gir penger og teller mot bonusen,
// men gjør ikke uken hel og bryter ikke rekken.
function countsForWeek(item) {
  return item.status !== "taken" && !isExtraInstance(item);
}

// Oppgavene i hver uke, etter uken de ligger i (byPeriod) og uken de kom fra (byOrigin). Lages én gang
// for en hel liste med uker (PERF-10), i stedet for å søke i alle oppgavene for hver uke. Oppslaget er
// et øyeblikksbilde: det lages på nytt etter at oppgavene er endret.
export function indexInstances(state) {
  const byPeriod = new Map();
  const byOrigin = new Map();
  for (const item of state.instances || []) {
    if (!byPeriod.has(item.periodId)) byPeriod.set(item.periodId, []);
    byPeriod.get(item.periodId).push(item);
    if (!byOrigin.has(item.originPeriodId)) byOrigin.set(item.originPeriodId, []);
    byOrigin.get(item.originPeriodId).push(item);
  }
  return { byPeriod, byOrigin };
}

function inPeriod(state, periodId, index = null) {
  return index ? index.byPeriod.get(periodId) || [] : state.instances.filter((item) => item.periodId === periodId);
}

function fromPeriod(state, periodId, index = null) {
  return index ? index.byOrigin.get(periodId) || [] : state.instances.filter((item) => item.originPeriodId === periodId);
}

export function periodQualifies(state, period, index = null) {
  if (!period?.requirements) return false;
  const own = fromPeriod(state, period.id, index).filter(countsForWeek);
  const week = inPeriod(state, period.id, index);
  const fixedOk = period.requirements.fixedIds.every((choreId) =>
    week.some(
      (item) =>
        item.choreId === choreId &&
        (item.status === "taken" ||
          (item.status === "approved" && item.submittedOn && item.submittedOn <= period.end)),
    ),
  );
  if (!fixedOk) return false;
  for (const group of period.requirements.groups) {
    const picked = own.filter((item) => item.choiceGroup === group.name);
    if (picked.length < group.pick) return false;
    if (!picked.every((item) => item.status === "approved" && item.submittedOn && item.submittedOn <= period.end)) {
      return false;
    }
  }
  if (own.length === 0) return false;
  return own.every((item) => item.status === "approved" && item.submittedOn && item.submittedOn <= period.end);
}

// LOGIC-01: en uke der barnet ikke hadde noe å gjøre, er nøytral. Den verken teller eller bryter rekken.
// Det gjelder en ferieuke der foreldrene fjernet oppgavene, og en uke der søsken tok alle de felles.
// En uke med et valg barnet ikke tok, er ikke tom. Da hadde barnet noe å gjøre.
export function periodIsEmpty(state, period, index = null) {
  if (!period) return false;
  if (fromPeriod(state, period.id, index).some(countsForWeek)) return false;
  const requirements = period.requirements || { fixedIds: [], groups: [] };
  if ((requirements.groups || []).some((group) => group.pick > 0)) return false;
  const week = inPeriod(state, period.id, index);
  return (requirements.fixedIds || []).every((choreId) =>
    week.some((item) => item.choreId === choreId && item.status === "taken"),
  );
}

function addressedInTime(item, period) {
  return item.status === "approved" || (item.status === "pending" && item.submittedOn && item.submittedOn <= period.end);
}

function waitingOnApproval(state, period, index = null) {
  const own = fromPeriod(state, period.id, index).filter(countsForWeek);
  const week = inPeriod(state, period.id, index);
  if (week.some((item) => item.status === "missed" && !isExtraInstance(item))) return false;
  if (!own.length) return false;
  if (!own.every((item) => addressedInTime(item, period))) return false;
  const fixedOk = (period.requirements?.fixedIds || []).every((choreId) =>
    week.some((item) => item.choreId === choreId && (item.status === "taken" || addressedInTime(item, period))),
  );
  if (!fixedOk) return false;
  for (const group of period.requirements?.groups || []) {
    const picked = own.filter((item) => item.choiceGroup === group.name);
    if (picked.length < group.pick || !picked.every((item) => addressedInTime(item, period))) return false;
  }
  return own.some((item) => item.status === "pending");
}

export function streakInfo(state, today, childId = null, awaiting = null, index = indexInstances(state)) {
  const periods = Object.values(state.periods)
    .filter((period) => !childId || period.childId === childId)
    .sort((a, b) => a.start.localeCompare(b.start));
  let streak = 0, best = 0;
  let completedWeeks = 0;
  let pendingWeeks = 0;
  for (const period of periods) {
    if (period.start > today) continue;
    // En uke på pause verken teller eller bryter rekken (F-01).
    if (period.paused) continue;
    const qualifies = periodQualifies(state, period, index);
    if (qualifies) {
      if (awaiting?.has(period.id)) continue;
      streak += 1;
      best = Math.max(best, streak);
      completedWeeks += 1;
      continue;
    }
    if (waitingOnApproval(state, period, index)) {
      pendingWeeks++;
      continue;
    }
    if (periodIsEmpty(state, period, index)) continue;
    if (period.end < today || period.closed) streak = 0;
  }
  return { streak, best, completedWeeks, pendingWeeks, pendingWouldQualify: pendingWeeks > 0 };
}

export function birdProgress(completedWeeks) {
  let current = BIRD_UNLOCKS[0];
  let next = null;
  for (const unlock of BIRD_UNLOCKS) {
    if (completedWeeks >= unlock.at) current = unlock;
    else {
      next = unlock;
      break;
    }
  }
  return {
    current,
    next,
    done: completedWeeks,
    remaining: next ? next.at - completedWeeks : 0,
  };
}

// Uvalgte oppgaver teller med frem til barnet har gjort alle påkrevde valg.
export function taskProgress(items, period) {
  const done = items.filter(item => item.status === "open" ? item.checked : ["pending", "approved"].includes(item.status)).length;
  const missed = items.filter(item => item.status === "missed").length;
  let missing = 0;
  for (const group of period?.requirements?.groups || []) {
    const picked = items.filter(item => item.choiceGroup === group.name).length;
    missing += Math.max(0, group.pick - picked);
  }
  return { done, missed, missing, total: items.length + missing };
}

export function wornOutfit(child, progress) {
  return BIRD_UNLOCKS.find(o => o.id === child?.birdOutfit && o.at <= progress.done) || progress.current;
}

export const BIRD_PERSONALITIES = {
  calm: {
    label: "Rolig", greeting: "Hei",
    first: ["Første oppgave i boks!", "God start. Én oppgave er gjort."],
    half: ["Du er halvveis!", "Halvveis nå. Bra jobbet."],
    last: ["Bare én igjen!", "Én oppgave igjen nå."],
    done: ["Du klarte det! Husk å sende inn.", "Alt er gjort. Nå kan du sende inn."],
  },
  silly: {
    label: "Tøysete", greeting: "Pip pip",
    first: ["Oi! Jeg rakk ikke å blunke!", "Første kryss! Jeg mistet nesten en fjær."],
    half: ["Halvveis! Jeg feirer med én vinge.", "Halvveis! Gi meg en high five med vingen!"],
    last: ["Én igjen! Jeg holder nebbet.", "Bare én igjen. Jeg varmer opp danseføttene!"],
    done: ["Alle i boks! Tid for å sende inn.", "Ferdig! Jeg danser, du kan sende inn."],
  },
  cool: {
    label: "Kul", greeting: "Yo",
    first: ["Nice. Den satt.", "Første kryss. Smooth."],
    half: ["Halvveis. Fin flyt.", "Halve lista i boks."],
    last: ["Én igjen. Du har den.", "Siste nå."],
    done: ["I mål. Klar til å sende inn.", "Ferdig. Husk å sende inn."],
  },
  energetic: {
    label: "Energisk", greeting: "Heia",
    first: ["Yes! Du er i gang!", "For en start! Første kryss!"],
    half: ["Halvveis! Heia deg!", "Hurra! Halve lista er gjort!"],
    last: ["Bare én igjen! Heia!", "Siste oppgave! Du klarer det!"],
    done: ["Hurra! Nå kan du sende inn!", "Du klarte alle! Husk å sende inn!"],
  },
  silent: { label: "Stille" },
};

export function personalityId(value) {
  return typeof value === "string" && Object.hasOwn(BIRD_PERSONALITIES, value) ? value : "calm";
}

// Samme milepæler for alle. Stille bruker teksten bare til skjermlesere.
export function birdReaction({ done, total }, personality = "calm", week = 0) {
  if (!done || done > total) return "";
  const lines = BIRD_PERSONALITIES[personalityId(personality)];
  const variant = Math.abs(week) % 2;
  const message = key => (lines[key] || BIRD_PERSONALITIES.calm[key])[variant];
  if (done === total) return message("done");
  if (done === total - 1) return message("last");
  if (done === 1) return message("first");
  return done === Math.ceil(total / 2) ? message("half") : "";
}

// Sammenlign med rekken da de nylig godkjente ukene fortsatt ventet på svar.
export function birdAwards(state, today, childId, fresh) {
  const weeks = new Set(fresh.filter(p => p.childId === childId).map(p => p.periodId));
  const before = streakInfo(state, today, childId, weeks);
  const now = streakInfo(state, today, childId);
  return {
    outfits: BIRD_UNLOCKS.filter(o => o.at > before.completedWeeks && o.at <= now.completedWeeks),
    record: now.best > before.best ? now.best : 0,
  };
}

export const SLOTS = { head: "Hode", neck: "Hals", tail: "Hale", effect: "Pynt" };
const placement = { beanie: "head", crown: "head", bow: "tail", scarf: "neck", stars: "effect" };
export const TASK_GARMENTS = [
  { id: "shades", name: "Solbriller", slot: "effect", metric: "tasks", at: 25 },
  { id: "phones", name: "Hodetelefoner", slot: "head", metric: "tasks", at: 50 },
  { id: "cape", name: "Kappe", slot: "neck", metric: "tasks", at: 100 },
  { id: "detective", name: "Detektivhatt", slot: "head", metric: "missions", at: 1 },
];

export const CHRISTMAS = { head: "santa", neck: "holly", effect: "snow" };

export function isFavorite(child, clothes) {
  return !!child.favorite && Object.keys(SLOTS).every(slot => child.favorite[slot] === clothes[slot]);
}

export const GARMENTS = [
  { id: CHRISTMAS.head, name: "Nisselue", slot: "head", at: 0 },
  { id: CHRISTMAS.neck, name: "Juleskjerf", slot: "neck", at: 0 },
  { id: CHRISTMAS.effect, name: "Snøfnugg", slot: "effect", at: 0 },
  ...TASK_GARMENTS,
  { id: "cap", name: "Caps", slot: "head", at: 0 },
  { id: "bandana", name: "Halstørkle", slot: "neck", at: 0 },
  ...BIRD_UNLOCKS.slice(1).map(item => ({ ...item, slot: placement[item.id] })),
  // 1.47 tegnet kronen over lua. Behold dette som ett hodeplagg ved redigering.
  { id: "royal", name: "Lue med krone", slot: "head", at: 10 },
];

export const BIRD_GOALS = GARMENTS.filter(g => g.at > 0 && g.id !== "royal");

// Hver forekomst har én unik id. Bare godkjente oppgaver åpner plagg.
export function wardrobeProgress(state, childId, weeks, pendingWeeks = 0) {
  let tasks = 0, missions = 0, pendingTasks = 0, pendingMissions = 0;
  for (const item of state.instances) {
    if (item.childId !== childId) continue;
    if (item.status === "approved") {
      tasks++;
      if (item.missionId) missions++;
    } else if (item.status === "pending") {
      pendingTasks++;
      if (item.missionId) pendingMissions++;
    }
  }
  return { ...birdProgress(weeks), tasks, missions,
    pending: { done: pendingWeeks, tasks: pendingTasks, missions: pendingMissions } };
}

export function garmentTarget(garment, progress) {
  const metric = garment.metric || "done";
  const earned = progress[metric];
  const remaining = Math.max(0, garment.at - earned);
  return { garment, earned, remaining, waiting: remaining > 0 && progress.pending[metric] >= remaining };
}

export function birdGoal(progress, selected) {
  const chosen = BIRD_GOALS.find(g => g.id === selected);
  if (chosen) return garmentTarget(chosen, progress);
  // Ved lik fremgang prioriteres ukemålet. Innsendt arbeid vises først.
  const candidates = [BIRD_GOALS.find(g => g.id === progress.next?.id),
    ...TASK_GARMENTS.filter(g => !hasGarment(g, progress))].filter(Boolean);
  return candidates.map(g => garmentTarget(g, progress)).sort((a, b) =>
    Number(b.waiting) - Number(a.waiting) || b.earned / b.garment.at - a.earned / a.garment.at)[0];
}

export function hasGarment(item, progress) {
  return (progress[item.metric || "done"] ?? 0) >= item.at;
}

// Første gang på en enhet er gamle plagg tilgjengelige uten ekstra feiring.
export function newGarments(progress, seen, owner) {
  const key = `garderobe:${owner}:`;
  const started = seen.has(key);
  const earned = TASK_GARMENTS.filter(g => hasGarment(g, progress) && !seen.has(key + g.id));
  seen.add(key);
  for (const g of earned) seen.add(key + g.id);
  return started ? earned : [];
}

export function validWardrobe(value, progress = null) {
  return !!value && Object.keys(value).length === 4 && Object.keys(SLOTS).every(slot =>
    value[slot] === "" || GARMENTS.some(g => g.slot === slot && g.id === value[slot] &&
      (!progress || hasGarment(g, progress))));
}

export function birdClothes(child, progress) {
  if (validWardrobe(child?.wardrobe, progress)) return { ...child.wardrobe };
  const level = wornOutfit(child, progress).at;
  return {
    head: level >= 10 ? "royal" : level >= 3 ? "beanie" : "",
    neck: level >= 6 ? "scarf" : "",
    tail: level >= 1 ? "bow" : "",
    effect: level >= 15 ? "stars" : "",
  };
}

function findInstance(state, id) {
  return state.instances.find((item) => item.id === id) || null;
}

const TAKEN_MESSAGE = "Et søsken har allerede tatt denne oppgaven.";

function blockedByClaim(state, instance) {
  if (!instance.shared) return false;
  const period = state.periods[instance.periodId];
  if (!period) return false;
  const claimer = sharedClaimer(state, instance.choreId, instance.childId, period.start, period.end);
  if (!claimer) return false;
  instance.status = "taken";
  instance.takenBy = claimer;
  instance.checked = false;
  instance.criteriaDone = [];
  return true;
}

function setChecked(state, instance, checked, criteriaDone, today) {
  const was = instance.checked;
  if (checked && !was && blockedByClaim(state, instance)) return { ok: false, message: TAKEN_MESSAGE };
  instance.checked = checked;
  instance.criteriaDone = criteriaDone;
  if (checked) instance.reviewNote = null;
  if (checked && !was) claimShared(state, instance);
  if (!checked && was) releaseShared(state, instance, today);
  return { ok: true, instance };
}

export function toggleInstance(state, id, today = null) {
  const instance = findInstance(state, id);
  if (!instance || instance.status !== "open") return { ok: false, message: "Oppgaven kan ikke endres." };
  const checked = !instance.checked;
  return setChecked(state, instance, checked, checked ? [...instance.doneCriteria] : [], today);
}

export function toggleCriterion(state, id, criterion, today = null) {
  const instance = findInstance(state, id);
  if (!instance || instance.status !== "open") return { ok: false, message: "Oppgaven kan ikke endres." };
  if (!instance.doneCriteria.includes(criterion)) return { ok: false, message: "Punktet finnes ikke." };
  const done = instance.criteriaDone.includes(criterion)
    ? instance.criteriaDone.filter((item) => item !== criterion)
    : [...instance.criteriaDone, criterion];
  const checked = instance.doneCriteria.every((item) => done.includes(item));
  if (checked === instance.checked) {
    instance.criteriaDone = done;
    return { ok: true, instance };
  }
  return setChecked(state, instance, checked, done, today);
}

export function reorderInstances(state, periodId, id, direction) {
  const list = state.instances
    .filter((item) => item.periodId === periodId && item.status === "open")
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, "nb"));
  const index = list.findIndex((item) => item.id === id);
  const swap = index + direction;
  if (index < 0 || swap < 0 || swap >= list.length) return state;
  const current = list[index].sortOrder;
  list[index].sortOrder = list[swap].sortOrder;
  list[swap].sortOrder = current;
  if (list[index].sortOrder === list[swap].sortOrder) {
    list[index].sortOrder += direction;
  }
  return state;
}

export function pickChore(state, periodId, choreId) {
  const period = state.periods[periodId];
  const chores = period ? choresFor(state, period.childId) : [];
  const chore = chores.find((item) => item.id === choreId && item.active);
  if (!period || !chore) return { ok: false, message: "Oppgaven finnes ikke." };
  const groupName = String(chore.choiceGroup || "").trim();
  const group = groupsOf(chores).find((item) => item.name === groupName);
  if (!group) return { ok: false, message: "Oppgaven er ikke et valg." };
  if (period.closed) return { ok: false, message: "Uken er stengt." };
  if (period.paused) return { ok: false, message: "Uken er på pause." };
  if (state.instances.some((item) => item.periodId === periodId && item.choreId === choreId)) {
    return { ok: false, message: "Den er allerede valgt." };
  }
  const picks = new Set(period.picks[groupName] || []);
  if (picks.size >= group.pick) return { ok: false, message: `Du kan velge ${group.pick}.` };
  picks.add(choreId);
  period.picks[groupName] = [...picks];
  const instance = snapshotFromChore(chore, period);
  instance.choiceGroup = groupName;
  state.instances.push(instance);
  return { ok: true };
}

export function unpickChore(state, periodId, choreId) {
  const period = state.periods[periodId];
  if (!period) return state;
  const instance = state.instances.find(
    (item) => item.periodId === periodId && item.choreId === choreId && item.status === "open" && !item.checked,
  );
  if (!instance) return state;
  state.instances = state.instances.filter((item) => item.id !== instance.id);
  for (const [groupName, picks] of Object.entries(period.picks)) {
    period.picks[groupName] = picks.filter((id) => id !== choreId);
  }
  return state;
}

export function submitWeek(state, periodId, today) {
  const period = state.periods[periodId];
  if (!period) return { ok: false, message: "Uken finnes ikke." };
  if (today < period.start) return { ok: false, message: "Uken har ikke startet ennå." };
  if (today > period.end) return { ok: false, message: "Uken er over. Neste uke starter med en ny liste." };
  if (period.closed) return { ok: false, message: "Uken er allerede sendt inn." };
  const chosen = state.instances.filter((item) => item.periodId === periodId && item.status === "open" && item.checked);
  if (!chosen.length) return { ok: false, message: "Huk av det du har gjort først." };
  for (const instance of chosen) {
    if (instance.doneCriteria.length && !instance.doneCriteria.every((item) => instance.criteriaDone.includes(item))) {
      return { ok: false, message: `Sjekk alle punktene på «${instance.title}».` };
    }
  }
  for (const instance of chosen) {
    instance.status = "pending";
    instance.submittedOn = today;
    instance.reviewNote = null;
  }
  if (!period.requirementsFrozen && waitingOnApproval(state, period)) period.requirementsFrozen = true;
  const remainingOpen = state.instances.filter((item) => item.periodId === periodId && item.status === "open").length;
  return { ok: true, instances: chosen, missed: [], remainingOpen };
}

function payoutId(periodId, instances) {
  const key = instances
    .map((item) => item.id)
    .sort()
    .join("|");
  let hash = 0;
  for (const char of key) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
  return `pay-${periodId}-${(hash >>> 0).toString(36)}`;
}

// Bonusen gis én gang per uke, når nok oppgaver er godkjent.
function bonusFor(period, child, approvedCount) {
  if (period.bonusAwarded || !(child.bonusChores > 0) || !(child.bonusAmount > 0)) return 0;
  return approvedCount >= child.bonusChores ? child.bonusAmount : 0;
}

// Det Godkjenn-knappen viser før forelderen trykker: antall, beløp, bonus og hvem som betaler.
export function approvalPreview(state, periodId) {
  const period = state.periods[periodId];
  if (!period) return null;
  const week = state.instances.filter((item) => item.periodId === periodId);
  const pending = week.filter((item) => item.status === "pending");
  const approved = week.filter((item) => item.status === "approved").length;
  const child = planFor(state, period);
  const choreKr = pending.reduce((sum, item) => sum + item.amountKr, 0);
  const bonusKr = pending.length ? bonusFor(period, child, approved + pending.length) : 0;
  return {
    count: pending.length,
    choreKr,
    bonusKr,
    amountKr: choreKr + bonusKr,
    payer: payerFor(period, child, adultsOf(state)),
  };
}

export const THANKS_MAX = 200;

// Reglene står også i approve_week i supabase/schema.sql. Endres de her, må de endres der.
export function approvePending(state, periodId, today, nowIso = new Date().toISOString(), thanks = "") {
  const period = state.periods[periodId];
  if (!period) return { ok: false, message: "Uken finnes ikke." };
  const weekItems = state.instances.filter((item) => item.periodId === periodId);
  const pending = weekItems.filter((item) => item.status === "pending");
  if (!pending.length) return { ok: false, message: "Ingenting venter." };
  let choreKr = 0;
  const detail = [];
  for (const instance of pending) {
    instance.status = "approved";
    instance.reviewNote = null;
    choreKr += instance.amountKr;
    detail.push({ title: occurrenceLabel(instance, weekItems, state.chores), amountKr: instance.amountKr });
  }
  const approvedCount = weekItems.filter((item) => item.status === "approved").length;
  const child = planFor(state, period);
  const bonusKr = bonusFor(period, child, approvedCount);
  if (bonusKr) period.bonusAwarded = true;
  // En kort takk fra forelderen. Barnet ser den i feiringen. Den sendes ikke i varselet.
  const note = String(thanks || "").trim().slice(0, THANKS_MAX);
  const payer = payerFor(period, child, adultsOf(state));
  const delta = {
    id: payoutId(periodId, pending),
    periodId,
    childId: period.childId || null,
    amountKr: choreKr + bonusKr,
    bonusKr,
    choreKr,
    payer,
    detail,
    paid: false,
    paidAt: null,
    createdAt: nowIso,
    thanks: note || null,
  };
  // Løpende godkjenning (1.69.0): flere godkjenninger i samme uke for samme betaler slås sammen i én ubetalt utbetaling.
  const existing = state.payouts.find((item) => item.periodId === periodId && item.payer === payer && !item.paid);
  let payout;
  let merged = false;
  if (existing) {
    const baseChore = existing.choreKr ?? Math.max(0, (existing.amountKr || 0) - (existing.bonusKr || 0));
    existing.choreKr = baseChore + choreKr;
    existing.bonusKr = (existing.bonusKr || 0) + bonusKr;
    existing.amountKr = existing.choreKr + existing.bonusKr;
    existing.detail = [...(existing.detail || []), ...detail];
    existing.createdAt = nowIso;
    if (note) existing.thanks = note;
    payout = existing;
    merged = true;
  } else {
    if (state.payouts.some((item) => item.id === delta.id)) {
      delta.id = `pay-${periodId}-${Math.random().toString(36).slice(2, 10)}`;
    }
    state.payouts.push(delta);
    payout = delta;
  }
  period.feedback = null;
  if (!period.requirementsFrozen && periodQualifies(state, period)) period.requirementsFrozen = true;
  // I skyen lagrer approve_week i databasen det samme i én transaksjon. Den får oppgavene og deltaet herfra.
  return { ok: true, payout, delta, merged, instances: pending, today };
}

export function sendBack(state, periodId, ids, note, today) {
  const period = state.periods[periodId];
  const text = String(note || "").trim();
  if (!period) return { ok: false, message: "Uken finnes ikke." };
  if (!text) return { ok: false, message: "Skriv én konkret beskjed." };
  if (!ids?.length) return { ok: false, message: "Velg oppgaven som må gjøres på nytt." };
  const weekOver = Boolean(today && today > period.end);
  const touched = [];
  for (const id of ids) {
    const instance = state.instances.find((item) => item.id === id && item.periodId === periodId && item.status === "pending");
    if (!instance) continue;
    instance.checked = false;
    instance.criteriaDone = [];
    instance.submittedOn = null;
    instance.reviewNote = text;
    instance.status = weekOver ? "missed" : "open";
    touched.push(instance);
  }
  if (!touched.length) return { ok: false, message: "Fant ingen oppgaver å sende tilbake." };
  period.feedback = text;
  period.closed = weekOver ? true : false;
  if (weekOver) {
    return { ok: true, missed: true, instances: touched, note: text };
  }
  return { ok: true, instances: touched, note: text };
}

export function markPaid(state, payoutId, nowIso = new Date().toISOString()) {
  const payout = state.payouts.find((item) => item.id === payoutId);
  if (!payout) return { ok: false, message: "Fant ikke beløpet." };
  if (payout.paid) return { ok: true, payout };
  payout.paid = true;
  payout.paidAt = nowIso;
  return { ok: true, payout };
}

function stillOpen(instance) {
  return instance.status === "open" || instance.status === "taken";
}

function applyChoreToOpen(state, chore) {
  // Flyttes oppgaven til et annet barn, forsvinner den fra de åpne ukene til de andre barna.
  state.instances = state.instances.filter(
    (item) => item.choreId !== chore.id || !stillOpen(item) || !chore.childId || item.childId === chore.childId,
  );
  for (const instance of state.instances) {
    if (instance.choreId !== chore.id || !stillOpen(instance)) continue;
    instance.shared = !chore.childId;
    if (!instance.shared && instance.status === "taken") {
      instance.status = "open";
      instance.takenBy = null;
    }
    instance.title = chore.title;
    instance.amountKr = chore.amountKr;
    instance.instructions = chore.instructions || "";
    instance.egetOmrade = !!chore.egetOmrade;
    instance.choiceGroup = chore.egetOmrade ? null : String(chore.choiceGroup || "").trim() || null;
    const previous = new Set(instance.criteriaDone);
    instance.doneCriteria = [...(chore.doneCriteria || [])];
    instance.criteriaDone = instance.doneCriteria.filter((item) => previous.has(item));
    if (instance.status !== "open") continue;
    instance.checked =
      instance.doneCriteria.length > 0
        ? instance.doneCriteria.every((item) => instance.criteriaDone.includes(item))
        : instance.checked;
    // Blir en felles oppgave ferdig fordi et kriterium ble fjernet, gjelder det samme som ved avhuking:
    // har et søsken alt tatt den, beholder søskenet den. Ellers tar dette barnet den.
    if (instance.checked && !blockedByClaim(state, instance)) claimShared(state, instance);
  }
}

export function parseAmountKr(value) {
  const text = String(value ?? "").trim().replace(/\s+/g, "").replace(/kr$/i, "");
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  if (!Number.isFinite(number) || number > 10000) return null;
  return number;
}

export function upsertChore(state, input) {
  const title = String(input.title || "").trim();
  if (!title) return { ok: false, message: "Oppgaven trenger et navn." };
  if (title.length > LIMITS.titleChars) return { ok: false, message: `Navnet kan ha ${LIMITS.titleChars} tegn.` };
  const amountKr = parseAmountKr(input.amountKr);
  if (amountKr == null) return { ok: false, message: "Skriv inn beløpet i hele kroner." };
  const childId = input.childId && childById(state, input.childId) ? input.childId : null;
  if (!childId && (input.egetOmrade || String(input.choiceGroup || "").trim())) {
    return { ok: false, message: "En felles oppgave kan ikke være eget område eller ligge i en valggruppe." };
  }
  if (String(input.instructions || "").trim().length > LIMITS.instructionsChars) {
    return { ok: false, message: `Forklaringen kan ha ${LIMITS.instructionsChars} tegn.` };
  }
  if ((input.doneCriteria || []).some((item) => String(item).trim().length > LIMITS.criterionChars)) {
    return { ok: false, message: `Hvert punkt kan ha ${LIMITS.criterionChars} tegn.` };
  }
  if (!input.egetOmrade && String(input.choiceGroup || "").trim().length > LIMITS.groupChars) {
    return { ok: false, message: `Valggruppen kan ha ${LIMITS.groupChars} tegn.` };
  }
  const isNew = !input.id || !state.chores.some((item) => item.id === input.id);
  if (isNew && state.chores.length >= LIMITS.chores) {
    return { ok: false, message: `Familien kan ha høyst ${LIMITS.chores} oppgaver.` };
  }
  const chore = {
    id: input.id || `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    childId,
    title,
    amountKr,
    position: Number.isFinite(Number(input.position)) ? Number(input.position) : state.chores.length,
    active: input.active !== false,
    doneCriteria: (input.doneCriteria || []).map((item) => String(item).trim()).filter(Boolean).slice(0, LIMITS.criteria),
    instructions: String(input.instructions || "").trim(),
    instructionImage: input.instructionImage || null,
    egetOmrade: !!input.egetOmrade,
    choiceGroup: input.egetOmrade ? null : String(input.choiceGroup || "").trim() || null,
    choicePick: input.egetOmrade || !String(input.choiceGroup || "").trim() ? null : clampInt(input.choicePick, 1, 20, 1),
    icon: CHORE_ICONS.includes(input.icon) ? input.icon : null,
  };
  const index = state.chores.findIndex((item) => item.id === chore.id);
  if (index >= 0) state.chores[index] = chore;
  else state.chores.push(chore);
  // Antallet gjelder hele gruppen. Det siste som ble lagret, gjelder for alle oppgavene i den.
  if (chore.choiceGroup) {
    for (const other of state.chores) {
      if (other.childId === chore.childId && !other.egetOmrade && String(other.choiceGroup || "").trim() === chore.choiceGroup) {
        other.choicePick = chore.choicePick;
      }
    }
  }
  applyChoreToOpen(state, chore);
  rememberPick(state, chore);
  normalizePositions(state.chores);
  return { ok: true, chore };
}

function normalizePositions(items) {
  items
    .slice()
    .sort((a, b) => a.position - b.position || String(a.title).localeCompare(String(b.title), "nb") || String(a.id).localeCompare(String(b.id)))
    .forEach((item, index) => {
      item.position = index;
    });
}

function rememberPick(state, chore) {
  const name = chore.egetOmrade ? null : String(chore.choiceGroup || "").trim() || null;
  for (const period of Object.values(state.periods)) {
    if (period.closed || period.requirementsFrozen) continue;
    for (const [groupName, picks] of Object.entries(period.picks || {})) {
      period.picks[groupName] = picks.filter((id) => id !== chore.id);
    }
    const openHere = state.instances.some((item) => item.periodId === period.id && item.choreId === chore.id && item.status === "open");
    if (name && openHere) {
      const picks = new Set(period.picks[name] || []);
      picks.add(chore.id);
      period.picks[name] = [...picks];
    }
  }
}

export function duplicateChore(state, id) {
  const source = state.chores.find((chore) => chore.id === id);
  if (!source) return { ok: false, message: "Fant ikke oppgaven." };
  if (state.chores.length >= LIMITS.chores) return { ok: false, message: `Familien kan ha høyst ${LIMITS.chores} oppgaver.` };
  const copy = {
    ...source,
    id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    doneCriteria: [...(source.doneCriteria || [])],
    position: source.position + 1,
  };
  for (const chore of state.chores) {
    if (chore.id !== source.id && chore.position >= copy.position) chore.position += 1;
  }
  state.chores.push(copy);
  normalizePositions(state.chores);
  return { ok: true, chore: copy };
}

export function deleteChore(state, id) {
  state.chores = state.chores.filter((item) => item.id !== id);
  state.instances = state.instances.filter((item) => item.choreId !== id || !stillOpen(item));
  for (const period of Object.values(state.periods)) {
    for (const [groupName, picks] of Object.entries(period.picks || {})) {
      period.picks[groupName] = picks.filter((choreId) => choreId !== id);
    }
  }
  normalizePositions(state.chores);
  return state;
}

// Lagrer skjemaet på alle kopiene på raden og lager eller tar bort kopier til tallet i «Ganger per uke»
// stemmer (fra 1.24.0). Nye kopier står rett etter den siste. Skal noen bort, går de som ikke er påbegynt
// i en åpen uke, først, og den siste før den første. Det som er sendt inn, blir stående. Ingenting endres
// før alt er sjekket, så en feil lar katalogen være som den var.
export function saveChoreRow(state, input) {
  const times = parseTimes(input.times ?? 1);
  if (times == null) return { ok: false, message: `Skriv hvor mange ganger i uken, et tall fra 1 til ${MAX_TIMES}.` };
  if (times > 1 && (input.egetOmrade || String(input.choiceGroup || "").trim())) {
    return { ok: false, message: "En oppgave med eget område eller i en valggruppe kan bare være med én gang i uken." };
  }
  const copies = input.id ? choreCopies(state, input.id) : [];
  const created = Math.max(0, times - Math.max(copies.length, 1)) + (copies.length ? 0 : 1);
  if (state.chores.length + created > LIMITS.chores) {
    return { ok: false, message: `Familien kan ha høyst ${LIMITS.chores} oppgaver.` };
  }
  const started = (chore) => state.instances.some(
    (item) => item.choreId === chore.id && stillOpen(item) && (item.checked || (item.criteriaDone || []).length > 0),
  );
  const removed = copies.slice().reverse().sort((a, b) => started(a) - started(b)).slice(0, Math.max(0, copies.length - times));
  const kept = copies.filter((chore) => !removed.includes(chore));
  const first = upsertChore(state, { ...input, id: kept[0]?.id ?? input.id, position: kept[0]?.position ?? input.position });
  if (!first.ok) return first;
  for (const chore of removed) deleteChore(state, chore.id);
  const saved = [first.chore];
  for (const chore of kept.slice(1)) saved.push(upsertChore(state, { ...input, id: chore.id, position: chore.position }).chore);
  while (saved.length < times) saved.push(duplicateChore(state, saved[saved.length - 1].id).chore);
  return { ok: true, chore: first.chore, chores: saved, removed: removed.map((chore) => chore.id) };
}

// «Slett oppgaven» sletter alle kopiene på raden (fra 1.24.0). Gir hvor mange som ble slettet.
export function deleteChoreRow(state, id) {
  const copies = choreCopies(state, id);
  for (const chore of copies) deleteChore(state, chore.id);
  return copies.length;
}

// Med barnet flyttes oppgaven forbi neste rad barnet ser, ikke forbi et søskens oppgave. Kopiene på en rad
// i katalogen flyttes sammen og blir stående etter hverandre (fra 1.24.0).
export function reorderChore(state, id, direction, childId = null) {
  normalizePositions(state.chores);
  const list = (childId ? choresFor(state, childId) : state.chores).slice().sort((a, b) => a.position - b.position);
  const order = moveRow(catalogRows(list), id, direction);
  if (!order) return state;
  const slots = list.map((item) => item.position);
  const byId = new Map(list.map((item) => [item.id, item]));
  order.forEach((choreId, index) => {
    byId.get(choreId).position = slots[index];
  });
  normalizePositions(state.chores);
  for (const chore of state.chores) {
    for (const instance of state.instances) {
      if (instance.choreId === chore.id && instance.status === "open") {
        instance.sortOrder = chore.position;
      }
    }
  }
  return state;
}

export function upsertDuty(state, input) {
  const title = String(input.title || "").trim();
  if (!title) return { ok: false, message: "Plikten trenger et navn." };
  if (title.length > LIMITS.titleChars) return { ok: false, message: `Navnet kan ha ${LIMITS.titleChars} tegn.` };
  if ((!input.id || !state.duties.some((item) => item.id === input.id)) && state.duties.length >= LIMITS.duties) {
    return { ok: false, message: `Familien kan ha høyst ${LIMITS.duties} hverdagsplikter.` };
  }
  const duty = {
    id: input.id || `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    childId: input.childId && childById(state, input.childId) ? input.childId : null,
    title,
    position: Number.isFinite(Number(input.position)) ? Number(input.position) : state.duties.length,
    active: input.active !== false,
  };
  const index = state.duties.findIndex((item) => item.id === duty.id);
  if (index >= 0) state.duties[index] = duty;
  else state.duties.push(duty);
  normalizePositions(state.duties);
  return { ok: true, duty };
}

export function deleteDuty(state, id) {
  state.duties = state.duties.filter((item) => item.id !== id);
  normalizePositions(state.duties);
  return state;
}

export function reorderDuty(state, id, direction, childId = null) {
  const list = (childId ? dutiesFor(state, childId) : state.duties).slice().sort((a, b) => a.position - b.position);
  const index = list.findIndex((item) => item.id === id);
  const swap = index + direction;
  if (index < 0 || swap < 0 || swap >= list.length) return state;
  const current = list[index].position;
  list[index].position = list[swap].position;
  list[swap].position = current;
  if (list[index].position === list[swap].position) list[index].position += direction;
  normalizePositions(state.duties);
  return state;
}

// Avhuking av hverdagsplikter: dutyChecks[barn][dag][plikt].
export function dutyDone(state, childId, day, dutyId) {
  return Boolean(state.dutyChecks?.[childId]?.[day]?.[dutyId]);
}

export function toggleDuty(state, dutyId, today, childId) {
  if (!state.dutyChecks[childId]) state.dutyChecks[childId] = {};
  if (!state.dutyChecks[childId][today]) state.dutyChecks[childId][today] = {};
  state.dutyChecks[childId][today][dutyId] = !state.dutyChecks[childId][today][dutyId];
  return state;
}

export function updateSettings(state, patch) {
  state.settings = normalizeSettings({ ...state.settings, ...patch });
  return state;
}

// Nye foreldre får en rad ved godkjent invitasjon. Dette skjemaet redigerer bare eksisterende rader.
export function updateFamily(state, input = {}) {
  const name = String(input.name ?? state.familyName ?? "").trim();
  if (!name) return { ok: false, message: "Skriv et navn på familien, for eksempel «Mamma og Nils»." };
  if (name.length > 60) return { ok: false, message: "Navnet på familien kan være høyst 60 tegn." };
  const patch = new Map((input.adults || []).map((adult) => [adult.id, adult]));
  const adults = adultsOf(state).map((adult, index) => {
    const change = patch.get(adult.id) || {};
    return {
      ...adult,
      name: String(change.name ?? adult.name).trim(),
      accountRef: change.accountRef === undefined ? adult.accountRef : change.accountRef,
      position: index,
    };
  });
  if (adults.some((adult) => !adult.name)) return { ok: false, message: "Hver voksen må ha et navn." };
  if (adults.some((adult) => adult.name.length > 40)) return { ok: false, message: "Et navn kan være høyst 40 tegn." };
  const accounts = adults.map((adult) => adult.accountRef).filter(Boolean);
  if (new Set(accounts).size !== accounts.length) return { ok: false, message: "En konto kan bare kobles til én forelder." };
  if (input.newAdult) return { ok: false, message: "Inviter forelderen med egen konto." };
  state.familyName = name;
  state.adults = adults.map((adult, index) => normalizeAdult(adult, index));
  return { ok: true };
}

// En voksen som har betalt, eller som betaler for et barn, kan ikke fjernes. Da ville historikken
// og ukene miste navnet. Familien har alltid minst én voksen.
export function removeAdult(state, adultId) {
  const adult = adultById(state, adultId);
  if (!adult) return { ok: false, message: "Fant ikke den voksne." };
  const adults = adultsOf(state);
  if (adults.length <= 1) return { ok: false, message: "Familien må ha minst én voksen." };
  if ((state.payouts || []).some((payout) => payout.payer === adultId)) {
    return { ok: false, message: `${adult.name} står på utbetalinger og kan ikke fjernes. Endre navnet i stedet.` };
  }
  const payingFor = childrenOf(state).find((child) => selectedPayers(child, adults).some(a => a.id === adultId));
  if (payingFor) {
    return { ok: false, message: `${adult.name} er valgt som betaler for ${payingFor.name}. Velg en annen betaler først.` };
  }
  for (const period of Object.values(state.periods || {})) {
    if (period.payerOverride === adultId) return { ok: false, message: "Velg en annen betaler for uken under Oversikt → Se uker først." };
  }
  state.adults = adults.filter((item) => item.id !== adultId).map((item, index) => ({ ...item, position: index }));
  return { ok: true };
}

export function setChildReminder(state, childId, weekday, hour) {
  state.children = (state.children || []).map((child, index) =>
    child.id === childId ? normalizeChild({ ...child, reminderWeekday: weekday, reminderHour: hour }, index) : child,
  );
  return state;
}

function newChildId(state) {
  let id = "";
  do id = `b-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  while (childById(state, id));
  return id;
}

export function upsertChild(state, input) {
  const name = String(input.name || "").trim();
  if (!name) return { ok: false, message: "Barnet trenger et navn." };
  if (name.length > LIMITS.childNameChars) return { ok: false, message: `Navnet kan ha ${LIMITS.childNameChars} tegn.` };
  if (input.anchorDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.anchorDate)) {
    return { ok: false, message: "Velg datoen den første uken starter." };
  }
  const existing = input.id ? childById(state, input.id) : null;
  const children = state.children || [];
  if (!existing && children.length >= LIMITS.children) {
    return { ok: false, message: `Familien kan ha høyst ${LIMITS.children} barn.` };
  }
  const { bonusEnabled, payerSelection, firstPayer, ...fields } = input;
  if (payerSelection) {
    const chosen = adultsOf(state).filter(a => payerSelection.includes(a.id)).map(a => a.id);
    // Behold rekkefølgen ved navneendring og andre lagringer uten endring i utvalget.
    const ids = payerOrder(existing, chosen);
    if (!ids.length || chosen.length !== payerSelection.length) return { ok: false, message: "Velg minst én forelder som betaler." };
    if (ids.length > 1 && !ids.includes(firstPayer)) return { ok: false, message: "Velg hvem som betaler først." };
    fields.payerMode = ids.length === 1 ? ids[0] : ALTERNATE + firstPayer;
    fields.payerIds = ids.length === 1 ? null : ids;
  }
  const bonus = bonusEnabled === false && (!existing || (existing.bonusAmount > 0 && existing.bonusChores > 0))
    ? { bonusAmount: 0, bonusChores: 0 }
    : {};
  const child = normalizeChild(
    { bonusAmount: 0, bonusChores: 0, ...existing, ...fields, ...bonus, id: existing?.id || (input.id && !childById(state, input.id) ? input.id : newChildId(state)), name },
    existing ? existing.position : children.length,
  );
  state.children = existing ? children.map((item) => (item.id === child.id ? child : item)) : [...children, child];
  return { ok: true, child };
}

// Setter eller tar bort pausen for et barn (F-01). from er første dag i den første uken på pause, until er
// siste dag i den siste. Uten from tas pausen bort. Uker som er over, endres ikke (se materializeChild).
export function setPause(state, childId, from, until, today) {
  const child = childById(state, childId);
  if (!child) return { ok: false, message: "Fant ikke barnet." };
  let pause = { pauseFrom: null, pauseUntil: null };
  if (from) {
    if (!isIsoDate(from) || !isIsoDate(until)) return { ok: false, message: "Velg når pausen starter og slutter." };
    if (until < from) return { ok: false, message: "Pausen kan ikke slutte før den starter." };
    if (diffDays(from, until) > MAX_PAUSE_DAYS) return { ok: false, message: "En pause kan vare i høyst et år." };
    if (today && until < today) return { ok: false, message: "Den uken er allerede over." };
    pause = { pauseFrom: from, pauseUntil: until };
  }
  const updated = normalizeChild({ ...child, ...pause }, child.position);
  state.children = state.children.map((item) => (item.id === child.id ? updated : item));
  return { ok: true, child: updated };
}

// Ukene en forelder kan velge når pausen begynner og slutter: uken som pågår, og de neste. Ukene i det
// andre hjemmet er ikke med. Uten count er det tolv uker.
export function pauseWeeks(child, today, count = 12) {
  if (!child) return [];
  const first = Math.max(0, periodIndexForDate(today, child));
  const weeks = [];
  for (let index = first; weeks.length < count; index += 1) {
    const week = periodFromIndex(index, child);
    if (week.end < today) continue;
    weeks.push(week);
  }
  return weeks;
}

// Sletter barnet med alt som er barnets: oppgavene og pliktene bare barnet har, ukene, pengene,
// anbudene, sparemålene, avhukingene og barnekontoene. Det siste barnet kan ikke slettes, da slettes
// hele familien. En felles oppgave barnet hadde tatt i en uke som ikke er stengt, blir ledig igjen.
// Samme regel som delete_child i supabase/schema.sql.
export function removeChild(state, id) {
  const child = childById(state, id);
  if (!child) return { ok: false, message: "Fant ikke barnet." };
  if (childrenOf(state).length < 2) {
    return { ok: false, message: "Familien må ha minst ett barn. Slett hele familien i stedet." };
  }
  const periods = new Set(Object.values(state.periods).filter((period) => period.childId === id).map((period) => period.id));
  state.children = state.children.filter((item) => item.id !== id);
  state.chores = state.chores.filter((item) => item.childId !== id);
  state.duties = state.duties.filter((item) => item.childId !== id);
  for (const periodId of periods) delete state.periods[periodId];
  state.instances = state.instances.filter((item) => item.childId !== id && !periods.has(item.periodId));
  for (const instance of state.instances) {
    if (instance.takenBy !== id) continue;
    if (instance.status === "taken" && !state.periods[instance.periodId]?.closed) instance.status = "open";
    instance.takenBy = null;
  }
  state.payouts = state.payouts.filter((item) => item.childId !== id);
  delete state.dutyChecks[id];
  state.reminderLog = state.reminderLog.filter((key) => !String(key).startsWith(`${id}|`));
  state.missions = (state.missions || []).filter((item) => item.childId !== id);
  state.goals = (state.goals || []).filter((item) => item.childId !== id);
  state.allowedEmails = state.allowedEmails.filter((item) => item.childId !== id);
  normalizePositions(state.children);
  normalizePositions(state.chores);
  normalizePositions(state.duties);
  return { ok: true, child };
}

// Planen for barnet som eier uken. Gamle uker uten barn bruker det første barnet.
export function planFor(state, period) {
  return childById(state, period?.childId) || childrenOf(state)[0] || normalizeChild(DEFAULT_CHILD);
}

export function setPayerOverride(state, periodId, payer) {
  const period = state.periods[periodId];
  if (!period) return state;
  period.payerOverride = adultById(state, payer) ? payer : null;
  return state;
}

export function stats(state, childId = null) {
  const payouts = state.payouts.filter((item) => !childId || item.childId === childId);
  const earned = payouts.reduce((sum, item) => sum + item.amountKr, 0);
  const paid = payouts.filter((item) => item.paid).reduce((sum, item) => sum + item.amountKr, 0);
  const pendingKr = state.instances
    .filter((item) => item.status === "pending" && (!childId || item.childId === childId))
    .reduce((sum, item) => sum + item.amountKr, 0);
  return {
    earned,
    paid,
    unpaid: earned - paid,
    pendingKr,
  };
}

// «Det jeg har fått til» på barnets Meg: ukene der noe er godkjent, nyeste først. Beløpet er
// utbetalingene for uken, med bonus. Takken er fra forelderen. whole betyr at uken telte for uker på rad.
export const WEEKS_SHOWN = 8;

export function weeksAchieved(state, childId = null) {
  return achievementHistory(state, childId, Infinity).weeks;
}

// Grupper alle utbetalinger før avgrensning, slik at én uke alltid er én rad.
export function achievementHistory(state, childId, limit = WEEKS_SHOWN, index = null) {
  const byPeriod = new Map();
  for (const payout of state.payouts || []) {
    if (childId && payout.childId !== childId) continue;
    if (!byPeriod.has(payout.periodId)) byPeriod.set(payout.periodId, []);
    byPeriod.get(payout.periodId).push(payout);
  }
  const sum = (items, key) => items.reduce((total, item) => total + (Number(item[key]) || 0), 0);
  const recent = [...byPeriod.keys()].sort((a, b) =>
    String(state.periods?.[b]?.start || "").localeCompare(String(state.periods?.[a]?.start || "")) || b.localeCompare(a)
  ).slice(0, limit);
  if (!recent.length) return { weeks: [], total: byPeriod.size };
  index ??= indexInstances(state);
  const weeks = recent.map(periodId => {
    const payouts = byPeriod.get(periodId);
    const period = state.periods?.[periodId] || null;
    const weekItems = inPeriod(state, periodId, index);
    const approved = weekItems.filter((item) => item.status === "approved");
    const bonusTitles = payouts.flatMap((p) => (p.detail || []).filter((line) => line && line.bonus && line.title).map((line) => line.title));
    return {
      periodId,
      period,
      titles: [...approved.map((item) => occurrenceLabel(item, weekItems, state.chores)), ...bonusTitles],
      count: approved.length,
      amountKr: sum(payouts, "amountKr"),
      bonusKr: sum(payouts, "bonusKr"),
      paid: payouts.every((item) => item.paid),
      paidKr: sum(payouts.filter(item => item.paid), "amountKr"),
      thanks: payouts.map((item) => item.thanks).filter(Boolean),
      whole: period ? periodQualifies(state, period, index) : false,
    };
  });
  return { weeks, total: byPeriod.size };
}

// Etter så mange dager uten betaling viser «Å betale» hvor lenge utbetalingen har ventet,
// og den som skal betale, får en påminnelse (payerReminders).
export const PAY_LATE_DAYS = 1;

// Hele dager siden en forelder godkjente, i norsk tid. null når tidspunktet mangler eller er betalt.
export function unpaidDays(payout, today) {
  if (!payout || payout.paid) return null;
  const when = new Date(payout.createdAt);
  if (Number.isNaN(when.getTime())) return null;
  return Math.max(0, diffDays(osloToday(when), today));
}

// «Ubetalt i 1 dag», «Ubetalt i 3 dager».
export function unpaidLabel(days) {
  return `Ubetalt i ${days} ${days === 1 ? "dag" : "dager"}`;
}

// Påminnelsen om betaling. Er en godkjent utbetaling ikke markert som betalt dagen etter, kommer ett varsel
// om den. Varselet kommer på familiens tid for påminnelser, hvilken som helst ukedag, så ingen får det om
// natten. sent er utbetalingene som allerede har fått påminnelse. Én melding per voksen som skal betale,
// med det hvert barn venter på. Fra 1.32.0 sender påminnelsesjobben den som varsel på telefonen til alle de
// voksne i familien som har slått på varsler, fordi en konto ikke er koblet til en av de voksne i listen.
// Har familien flere voksne, sier meldingen hvem som skal betale.
export function payerReminders(state, today, hour, sent = []) {
  const late = hour - state.settings.reminderHour;
  if (late < 0 || late >= REMINDER_WINDOW_HOURS) return [];
  const done = new Set(sent);
  const due = state.payouts
    .filter((payout) => !done.has(payout.id) && (unpaidDays(payout, today) ?? -1) >= PAY_LATE_DAYS)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)) || a.id.localeCompare(b.id));
  const byPayer = new Map();
  for (const payout of due) {
    if (!byPayer.has(payout.payer)) byPayer.set(payout.payer, []);
    byPayer.get(payout.payer).push(payout);
  }
  return [...byPayer].map(([payer, payouts]) => {
    const owed = new Map();
    for (const payout of payouts) owed.set(payout.childId, (owed.get(payout.childId) || 0) + payout.amountKr);
    const parts = [...owed].map(([childId, kr], index) =>
      index === 0 ? `${childName(state, childId)} venter på ${formatKr(kr)}` : `${childName(state, childId)} på ${formatKr(kr)}`,
    );
    const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} og ${parts.at(-1)}` : parts[0];
    const adults = state.adults || [];
    const who = adults.length > 1 ? ` ${payerName(payer, adults)} skal betale.` : "";
    return {
      payer,
      payoutIds: payouts.map((payout) => payout.id),
      title: "Ukelønn som ikke er betalt",
      body: `${list}.${who} Trykk «Marker som betalt» i appen når pengene er sendt.`,
    };
  });
}

// Lommeboken: det barnet har til gode, og hva det har tjent denne uken, denne måneden og totalt.
// Uken er barnets uke hos Mamma og Nils: den som går nå, ellers den siste. Måneden er kalendermåneden
// da en forelder godkjente, i norsk tid.
export function walletFor(state, childId, today) {
  const numbers = stats(state, childId);
  const payouts = state.payouts
    .filter((item) => item.childId === childId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const sum = (items) => items.reduce((total, item) => total + item.amountKr, 0);
  const week = Object.values(state.periods)
    .filter((period) => period.childId === childId && period.start <= today)
    .sort((a, b) => b.start.localeCompare(a.start))[0] || null;
  const month = today.slice(0, 7);
  const approvedIn = (item) => {
    const when = new Date(item.createdAt);
    return !Number.isNaN(when.getTime()) && osloToday(when).slice(0, 7) === month;
  };
  return {
    owed: numbers.unpaid,
    earned: numbers.earned,
    paid: numbers.paid,
    pendingKr: numbers.pendingKr,
    weekKr: week ? sum(payouts.filter((item) => item.periodId === week.id)) : 0,
    weekLabel: !week || week.end >= today ? "denne uken" : "forrige uke",
    monthKr: sum(payouts.filter(approvedIn)),
    monthLabel: `i ${MONTHS[Number(month.slice(5, 7)) - 1]}`,
    payouts,
  };
}

// Skiller spontan påskjønnelse (detail-linjer merket bonus: true) fra ukebonus for oppgaver.
export function spontaneousBonusKr(payout) {
  return (payout?.detail || [])
    .filter((line) => line && line.bonus)
    .reduce((sum, line) => sum + (Number(line.amountKr) || 0), 0);
}

export function weeklyBonusKr(payout) {
  return Math.max(0, (Number(payout?.bonusKr) || 0) - spontaneousBonusKr(payout));
}

// Fordeling per betaler under Penger (1.73.0): måned, år og totalt i norsk tid, pluss betalt/ubetalt.
export function payerTotals(state, today, childId = null) {
  const adults = adultsOf(state);
  const month = today.slice(0, 7);
  const year = today.slice(0, 4);
  const map = new Map();
  const ensure = (id) => {
    if (!map.has(id)) {
      map.set(id, { id, name: payerName(id, adults), monthKr: 0, yearKr: 0, totalKr: 0, paidKr: 0, unpaidKr: 0 });
    }
    return map.get(id);
  };
  for (const adult of adults) ensure(adult.id);
  for (const payout of state.payouts || []) {
    if (childId && payout.childId !== childId) continue;
    const row = ensure(payout.payer);
    const amount = Number(payout.amountKr) || 0;
    row.totalKr += amount;
    if (payout.paid) row.paidKr += amount;
    else row.unpaidKr += amount;
    const when = new Date(payout.createdAt || payout.paidAt || "");
    if (!Number.isNaN(when.getTime())) {
      const day = osloToday(when);
      if (day.slice(0, 4) === year) row.yearKr += amount;
      if (day.slice(0, 7) === month) row.monthKr += amount;
    }
  }
  const rows = [...map.values()];
  const sum = (key) => rows.reduce((total, row) => total + row[key], 0);
  return {
    monthLabel: `i ${MONTHS[Number(month.slice(5, 7)) - 1]}`,
    yearLabel: `i ${year}`,
    rows,
    monthTotal: sum("monthKr"),
    yearTotal: sum("yearKr"),
    total: sum("totalKr"),
    paidTotal: sum("paidKr"),
    unpaidTotal: sum("unpaidKr"),
  };
}

// Spontan påskjønnelse («Gi en bonus», 1.73.0): forelder gir en engangsbonus direkte til utbetaling
// uten oppgave. Slår seg inn i eksisterende ubetalt utbetaling for samme barn, uke og betaler.
// Reglene står også i give_bonus i supabase/schema.sql.
export function giveBonus(state, today, input = {}, nowIso = new Date().toISOString()) {
  const child = childById(state, input.childId);
  if (!child) return { ok: false, message: "Velg hvilket barn som får bonusen." };
  const reason = String(input.reason || "").trim();
  if (!reason) return { ok: false, message: "Skriv kort hva bonusen er for." };
  if (reason.length > LIMITS.titleChars) return { ok: false, message: `Begrunnelsen kan ha ${LIMITS.titleChars} tegn.` };
  const rawAmount = String(input.amountKr ?? "").trim().replace(/\s+/g, "").replace(/kr$/i, "");
  const amountKr = /^\d{1,5}$/.test(rawAmount) ? Number(rawAmount) : 0;
  if (amountKr < 1 || amountKr > 10000) {
    return { ok: false, message: "Skriv beløpet som et helt tall fra 1 til 10 000." };
  }
  const adults = adultsOf(state);
  const current = periodForDate(today, child);
  const period = (current && state.periods?.[current.id])
    || Object.values(state.periods || {})
      .filter((item) => item.childId === child.id && item.start <= today)
      .sort((a, b) => b.start.localeCompare(a.start))[0]
    || null;
  const periodId = period ? period.id : `bonus-${child.id}_${today}`;
  const defaultPayer = period ? payerFor(period, child, adults) : (adults[0]?.id || "nils");
  const requestedPayer = String(input.payer || "").trim();
  const payer = requestedPayer || defaultPayer;
  if (adults.length && !adults.some((adult) => adult.id === payer)) {
    return { ok: false, message: "Den som skal betale, finnes ikke i familien." };
  }
  const note = String(input.thanks || "").trim().slice(0, THANKS_MAX);
  const line = { title: reason, amountKr, bonus: true };
  const existing = (state.payouts || []).find((item) => item.periodId === periodId && item.childId === child.id && item.payer === payer && !item.paid);
  if (existing) {
    existing.bonusKr = (existing.bonusKr || 0) + amountKr;
    existing.amountKr = (existing.amountKr || 0) + amountKr;
    existing.detail = [...(existing.detail || []), line];
    existing.createdAt = nowIso;
    if (note) existing.thanks = note;
    return { ok: true, payout: existing, merged: true, amountKr, reason, payer, childId: child.id, thanks: note };
  }
  const payout = {
    id: `pay-${periodId}-${Math.random().toString(36).slice(2, 10)}`,
    periodId,
    childId: child.id,
    amountKr,
    bonusKr: amountKr,
    choreKr: 0,
    payer,
    detail: [line],
    paid: false,
    paidAt: null,
    createdAt: nowIso,
    thanks: note || null,
  };
  state.payouts = [...(state.payouts || []), payout];
  return { ok: true, payout, merged: false, amountKr, reason, payer, childId: child.id, thanks: note };
}

export function bonusProgress(state, period, child = planFor(state, period)) {
  if (!period) return { have: 0, need: child.bonusChores, amount: child.bonusAmount, awarded: false };
  const have = state.instances.filter((item) => item.periodId === period.id && item.status === "approved").length;
  return {
    have,
    need: child.bonusChores,
    amount: child.bonusAmount,
    awarded: !!period.bonusAwarded,
  };
}

export function periodSummaries(state, today, childId = null, index = indexInstances(state)) {
  return Object.values(state.periods)
    .filter((period) => !childId || period.childId === childId)
    .filter((period) => period.start <= today || index.byPeriod.has(period.id))
    .sort((a, b) => b.start.localeCompare(a.start))
    .map((period) => {
      const instances = inPeriod(state, period.id, index);
      const qualifies = periodQualifies(state, period, index);
      let status = "pagar";
      if (period.start > today) status = "kommer";
      else if (period.paused && !instances.some((item) => item.status === "pending")) status = "pause";
      else if (qualifies) status = "fullfort";
      else if (instances.some((item) => item.status === "pending")) status = "venter";
      else if (periodIsEmpty(state, period, index)) status = "tom";
      else if (period.closed || today > period.end) {
        status = instances.some((item) => item.status === "approved") ? "delvis" : "ikke-fullfort";
      }
      return { period, instances, qualifies, status };
    });
}

export function effectiveReminder(settings, child = {}) {
  return {
    weekday: child.reminderWeekday == null ? settings.reminderWeekday : child.reminderWeekday,
    hour: child.reminderHour == null ? settings.reminderHour : child.reminderHour,
  };
}

export function reminderKey(childId, day) {
  return `${childId}|${day}`;
}

// GitHub kan starte oppdraget sent eller hoppe over en kjøring.
// Derfor sendes påminnelsen fra valgt time og inntil to timer etter, men aldri etter midnatt.
export const REMINDER_WINDOW_HOURS = 3;

// Påminnelsen kommer på den valgte ukedagen og på ukens siste dag (LOGIC-03), når noe ikke er sendt inn.
// Den teller bare det som ikke er huket av (LOGIC-02). Jobben ser ikke uvalgte oppgaver. Be derfor barnet se over listen før innsending.
// Har familien slått på innsending ved ukeslutt, sendes det som er huket av, inn av seg selv. Da er det
// ingen påminnelse når alt er huket av. Fra 1.32.0 sender påminnelsesjobben den som varsel på telefonen,
// bare til barnet.
export function reminderPlan(state, childId, today, hour, weekday, force = false) {
  const settings = state.settings;
  const child = childById(state, childId);
  if (!child) return { send: false, reason: "ukjent-barn" };
  const when = effectiveReminder(settings, child);
  const period = periodForDate(today, child);
  if (!period) return { send: false, reason: "ikke-hos-oss" };
  // En uke på pause gir ingen påminnelse (F-01). Påminnelsesjobben ser barnet, ikke ukene, så det er
  // pausen på barnet som avgjør.
  if (pausedOn(child, period.start)) return { send: false, reason: "pause" };
  if (!force && state.reminderLog.includes(reminderKey(childId, today))) return { send: false, reason: "allerede-sendt" };
  const late = hour - when.hour;
  const lastDay = today === period.end;
  const inWindow = (weekday === when.weekday || lastDay) && late >= 0 && late < REMINDER_WINDOW_HOURS;
  if (!force && !inWindow) return { send: false, reason: "feil-tid" };
  const open = state.instances.filter((item) => item.periodId === period.id && item.status === "open");
  if (!open.length) return { send: false, reason: "ingen-apne" };
  const left = open.filter((item) => !item.checked).length;
  if (!left && settings?.autoSubmit === true) return { send: false, reason: "sendes-selv" };
  const start = lastDay ? `Hei ${child.name}! I dag er siste dag i uken.` : `Hei ${child.name}!`;
  let body;
  if (!left) body = `${start} Se over oppgavene dine og send inn uken når du er ferdig.`;
  else if (lastDay) body = `${start} Du har fortsatt ${left} ${left === 1 ? "oppgave" : "oppgaver"}. Husk å sende inn uken når du er ferdig.`;
  else body = `${start} Du har fortsatt ${left} ${left === 1 ? "oppgave" : "oppgaver"} denne uken. Du rekker det.`;
  return {
    send: true,
    reason: "klar",
    childId,
    openCount: left,
    lastDay,
    title: lastDay ? "Siste dag i uken" : "En liten påminnelse",
    body,
  };
}

export function markReminded(state, childId, today) {
  const key = reminderKey(childId, today);
  if (!state.reminderLog.includes(key)) state.reminderLog.push(key);
  return state;
}

export function instanceSort(a, b) {
  return a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, "nb");
}

// Bare lokale bilder som data-URL (samme som img-src i CSP). Eksterne adresser tillates ikke, så et bilde
// aldri kan sende forespørsler ut av appen.
export function safeImage(src) {
  if (!src) return null;
  if (/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=\s]+$/i.test(src)) return src;
  return null;
}

export function isAppleTouch(userAgent = "", maxTouchPoints = 0) {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true;
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1;
}

// Enheten bestemmer bare teksten. Bare et tilbud fra nettleseren gir en installeringsknapp.
export function installDevice(userAgent = "", maxTouchPoints = 0) {
  if (isAppleTouch(userAgent, maxTouchPoints)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  if (/Macintosh/.test(userAgent) && /Version\/.*Safari\//.test(userAgent)) return "mac";
  return "desktop";
}

export function installOffer(install = {}, settings = false) {
  const { standalone, installed, dismissed, canPrompt, apple, device, outcome } = install;
  if (standalone || installed || (dismissed && !settings)) return "none";
  if (canPrompt) return "prompt";
  if (apple || device === "ios") return "apple";
  if (settings || outcome || device === "android" || device === "mac") return "guide";
  return "none";
}

// Varsler på telefonen (fra 1.30.0): hva Varsler-siden skal vise på denne telefonen.
// "local": prøvemodus, uten innlogging. "setup": vapidPublicKey mangler i js/config.js.
// "install": iPhone eller iPad i nettleseren. Der virker varsler bare fra Hjem-skjermen (iOS 16.4 og nyere).
// "unsupported": nettleseren kan ikke vise varsler. "denied": telefonen har sagt nei til varsler for appen.
// "on" og "off": om varsler er slått på for denne telefonen.
export function pushOffer({ cloud = false, configured = false, supported = false, apple = false, standalone = false, permission = "default", subscribed = false } = {}) {
  if (!cloud) return "local";
  if (!configured) return "setup";
  if (!supported) return apple && !standalone ? "install" : "unsupported";
  if (permission === "denied") return "denied";
  return subscribed ? "on" : "off";
}

// Gjør den offentlige nøkkelen i base64url om til byte, slik pushManager.subscribe vil ha den.
// Gir null når nøkkelen ikke er et offentlig P-256-punkt (65 byte som starter med 4).
export function vapidKeyBytes(key) {
  const text = String(key || "").trim();
  if (!/^[A-Za-z0-9_-]{87}$/.test(text)) return null;
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/") + "=";
  let binary;
  try {
    binary = atob(base64);
  } catch {
    return null;
  }
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return bytes.length === 65 && bytes[0] === 4 ? bytes : null;
}

// Barnas egne oppdrag. Barnet ser et problem, foreslår en løsning og en pris: et anbud.
// En forelder godkjenner, gir motbud eller avslår. Et motbud må barnet si ja til.
// Et godkjent oppdrag blir en ekstra oppgave i barnets uke. Er barnet ikke her, eller er uken
// sendt inn, venter det til neste uke.
export const MAX_OPEN_MISSIONS = 5;
const MISSION_SORT = 1000;

function newMissionId() {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function validateMission(input = {}) {
  const title = String(input.title || "").trim();
  // Feltet «Hva er galt?» er borte fra 1.25.0. Tittelen sier det samme. Eldre anbud har fortsatt teksten.
  const problem = String(input.problem || "").trim();
  const solution = String(input.solution || "").trim();
  if (!title) return { ok: false, message: "Skriv hva du vil gjøre." };
  if (title.length > 80) return { ok: false, message: "Navnet kan ha 80 tegn." };
  if (!solution) return { ok: false, message: "Skriv hvordan du vil gjøre det." };
  if (problem.length > 500 || solution.length > 500) return { ok: false, message: "Problemet og løsningen kan ha 500 tegn hver." };
  const priceKr = parseAmountKr(input.priceKr);
  if (!priceKr) return { ok: false, message: "Skriv prisen som et helt tall, for eksempel 50." };
  return { ok: true, mission: { title, problem, solution, priceKr } };
}

export function missionsFor(state, childId) {
  return (state.missions || [])
    .filter((mission) => !childId || mission.childId === childId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function openMissions(state, childId) {
  return missionsFor(state, childId).filter((mission) => mission.status === "proposed" || mission.status === "countered");
}

function findMission(state, id) {
  return (state.missions || []).find((mission) => mission.id === id) || null;
}

function missionInstance(mission, period) {
  return {
    id: instanceId(period.id, mission.id),
    periodId: period.id,
    childId: mission.childId,
    choreId: null,
    missionId: mission.id,
    originPeriodId: period.id,
    shared: false,
    takenBy: null,
    title: mission.title,
    amountKr: mission.amountKr,
    doneCriteria: [],
    criteriaDone: [],
    instructions: mission.solution,
    instructionImage: null,
    egetOmrade: false,
    choiceGroup: null,
    oneOff: false,
    sortOrder: MISSION_SORT,
    status: "open",
    checked: false,
    submittedOn: null,
    reviewNote: null,
  };
}

// Legger godkjente oppdrag som ikke har fått en uke ennå, i barnets åpne uke.
function placeMissions(state, childId, period) {
  // En uke på pause får ingen ekstra oppgaver. De venter til neste uke uten pause (F-01).
  if (!period || period.closed || period.paused) return;
  for (const mission of state.missions || []) {
    if (mission.childId !== childId || mission.status !== "accepted" || mission.instanceId) continue;
    const id = instanceId(period.id, mission.id);
    if (!state.instances.some((item) => item.id === id)) state.instances.push(missionInstance(mission, period));
    mission.instanceId = id;
  }
}

function placeNow(state, childId, today) {
  const child = childById(state, childId);
  if (!child || !today) return;
  const meta = periodForDate(today, child);
  if (!meta || !state.periods[meta.id] || today < meta.start || pausedOn(child, meta.start)) return;
  placeMissions(state, childId, state.periods[meta.id]);
}

export function proposeMission(state, childId, input, nowIso = new Date().toISOString()) {
  if (!childById(state, childId)) return { ok: false, message: "Fant ikke barnet." };
  const checked = validateMission(input);
  if (!checked.ok) return checked;
  if (openMissions(state, childId).length >= MAX_OPEN_MISSIONS) {
    return { ok: false, message: `Du har allerede ${MAX_OPEN_MISSIONS} forslag som venter på svar.` };
  }
  const mission = {
    id: newMissionId(),
    childId,
    ...checked.mission,
    offerKr: null,
    amountKr: null,
    status: "proposed",
    parentNote: null,
    instanceId: null,
    createdAt: nowIso,
    decidedAt: null,
  };
  state.missions = [...(state.missions || []), mission];
  return { ok: true, mission };
}

export function withdrawMission(state, id, nowIso = new Date().toISOString()) {
  const mission = findMission(state, id);
  if (!mission || (mission.status !== "proposed" && mission.status !== "countered")) {
    return { ok: false, message: "Forslaget kan ikke trekkes tilbake." };
  }
  mission.status = "withdrawn";
  mission.decidedAt = nowIso;
  return { ok: true, mission };
}

export function approveMission(state, id, today, nowIso = new Date().toISOString()) {
  const mission = findMission(state, id);
  if (!mission || mission.status !== "proposed") return { ok: false, message: "Forslaget venter ikke på svar." };
  mission.status = "accepted";
  mission.amountKr = mission.priceKr;
  mission.decidedAt = nowIso;
  placeNow(state, mission.childId, today);
  return { ok: true, mission };
}

export function counterMission(state, id, amount, note, nowIso = new Date().toISOString()) {
  const mission = findMission(state, id);
  if (!mission || mission.status !== "proposed") return { ok: false, message: "Forslaget venter ikke på svar." };
  const offerKr = parseAmountKr(amount);
  if (!offerKr) return { ok: false, message: "Skriv motbudet som et helt tall, for eksempel 40." };
  if (offerKr === mission.priceKr) return { ok: false, message: "Prisen er den samme som barnet foreslo. Velg «Godta forslag»." };
  mission.status = "countered";
  mission.offerKr = offerKr;
  mission.parentNote = String(note || "").trim() || null;
  mission.decidedAt = nowIso;
  return { ok: true, mission };
}

export function rejectMission(state, id, note, nowIso = new Date().toISOString()) {
  const mission = findMission(state, id);
  if (!mission || mission.status !== "proposed") return { ok: false, message: "Forslaget venter ikke på svar." };
  const text = String(note || "").trim();
  if (!text) return { ok: false, message: "Skriv en kort beskjed om hvorfor." };
  mission.status = "rejected";
  mission.parentNote = text;
  mission.decidedAt = nowIso;
  return { ok: true, mission };
}

export function answerOffer(state, id, accept, today, nowIso = new Date().toISOString()) {
  const mission = findMission(state, id);
  if (!mission || mission.status !== "countered") return { ok: false, message: "Det er ingen ny pris å svare på." };
  mission.decidedAt = nowIso;
  if (!accept) {
    mission.status = "withdrawn";
    return { ok: true, mission };
  }
  mission.status = "accepted";
  mission.amountKr = mission.offerKr;
  placeNow(state, mission.childId, today);
  return { ok: true, mission };
}

// Hvor et oppdrag er nå. Et godkjent oppdrag uten oppgave venter på barnets neste uke.
// Ellers følger det oppgaven: open, pending, approved eller missed.
export function missionStage(state, mission) {
  if (mission.status !== "accepted") return mission.status;
  const instance = mission.instanceId ? state.instances.find((item) => item.id === mission.instanceId) : null;
  return instance ? instance.status : "waiting";
}

// En forelder kan avlyse et godkjent oppdrag så lenge det ikke er sendt inn.
export function cancelMission(state, id, nowIso = new Date().toISOString()) {
  const mission = findMission(state, id);
  if (!mission || mission.status !== "accepted") return { ok: false, message: "Ekstraoppgaven kan ikke avlyses." };
  const instance = mission.instanceId ? state.instances.find((item) => item.id === mission.instanceId) : null;
  if (instance && instance.status !== "open") return { ok: false, message: "Ekstraoppgaven er allerede sendt inn eller stengt." };
  if (instance) state.instances = state.instances.filter((item) => item.id !== instance.id);
  mission.status = "rejected";
  mission.parentNote = "Avlyst.";
  mission.instanceId = null;
  mission.decidedAt = nowIso;
  return { ok: true, mission };
}

// Sparemål. Barnet har ett aktivt mål om gangen, med navn, beløp og valgfritt beløp som allerede
// er spart (for eksempel bursdagspenger). Fremdriften er startbeløpet pluss det barnet har tjent
// siden målet ble satt: utbetalingene fra da av, med bonus, betalt eller ikke. Endres navnet,
// målbeløpet eller startbeløpet, teller fremdriften fortsatt fra da målet ble satt. Avsluttede mål
// som ble nådd vises i historikken over nådde sparemål. I skyen bruker barnet child_action
// (set_goal og end_goal).
export const GOAL_TITLE_MAX = 40;
export const GOAL_MAX_KR = 50000;

function newGoalId() {
  return `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function validateGoal(input = {}) {
  const title = String(input.title || "").trim();
  if (!title) return { ok: false, field: "title", message: "Skriv hva du sparer til." };
  if (title.length > GOAL_TITLE_MAX) return { ok: false, field: "title", message: `Navnet på målet kan ha ${GOAL_TITLE_MAX} tegn.` };
  const text = String(input.targetKr ?? "").trim().replace(/\s+/g, "").replace(/kr$/i, "");
  const targetKr = /^\d{1,6}$/.test(text) ? Number(text) : 0;
  if (targetKr < 1 || targetKr > GOAL_MAX_KR) {
    return { ok: false, field: "target", message: "Skriv beløpet som et helt tall fra 1 til 50 000, for eksempel 500." };
  }
  const startText = String(input.startKr ?? "").trim().replace(/\s+/g, "").replace(/kr$/i, "");
  let startKr = 0;
  if (startText !== "") {
    if (!/^\d{1,6}$/.test(startText) || Number(startText) > GOAL_MAX_KR) {
      return { ok: false, field: "startKr", message: "Skriv det du har spart som et helt tall fra 0 til 50 000." };
    }
    startKr = Number(startText);
  }
  return { ok: true, goal: { title, targetKr, startKr } };
}

export function activeGoal(state, childId) {
  return (state.goals || []).find((goal) => goal.childId === childId && !goal.endedAt) || null;
}

function timeOf(iso) {
  const time = new Date(iso).getTime();
  return Number.isNaN(time) ? null : time;
}

// Tidspunktene kommer både fra databasen og fra telefonen, med ulikt format. Derfor sammenlignes tid, ikke tekst.
export function goalProgress(state, childId, goal = activeGoal(state, childId)) {
  if (!goal) return null;
  const start = timeOf(goal.startedAt);
  const end = goal.endedAt ? timeOf(goal.endedAt) : null;
  const fromChoresKr = start === null ? 0 : state.payouts
    .filter((payout) => {
      if (payout.childId !== childId) return false;
      const at = timeOf(payout.createdAt);
      if (at === null || at < start) return false;
      if (end !== null && at > end) return false;
      return true;
    })
    .reduce((sum, payout) => sum + payout.amountKr, 0);
  const startKr = Math.max(0, Number(goal.startKr) || 0);
  const earnedKr = startKr + fromChoresKr;
  return {
    goal,
    startKr,
    fromChoresKr,
    earnedKr,
    leftKr: Math.max(0, goal.targetKr - earnedKr),
    percent: Math.min(100, Math.floor((earnedKr * 100) / goal.targetKr)),
    reached: earnedKr >= goal.targetKr,
  };
}

// Tidligere sparemål som ble avsluttet etter at målet var nådd, nyeste først.
export function achievedGoals(state, childId) {
  return (state.goals || [])
    .filter((goal) => goal.childId === childId && Boolean(goal.endedAt))
    .map((goal) => goalProgress(state, childId, goal))
    .filter((progress) => progress && progress.reached)
    .sort((a, b) => (timeOf(b.goal.endedAt) ?? 0) - (timeOf(a.goal.endedAt) ?? 0)
      || (timeOf(b.goal.startedAt) ?? 0) - (timeOf(a.goal.startedAt) ?? 0)
      || String(b.goal.id).localeCompare(String(a.goal.id)));
}

// Lager et mål, eller endrer navnet, målbeløpet og eventuelt allerede spart beløp på målet barnet har.
export function setGoal(state, childId, input, nowIso = new Date().toISOString()) {
  if (!childById(state, childId)) return { ok: false, message: "Fant ikke barnet." };
  const checked = validateGoal(input);
  if (!checked.ok) return checked;
  const hasStart = Boolean(input && Object.prototype.hasOwnProperty.call(input, "startKr") && input.startKr !== undefined);
  const current = activeGoal(state, childId);
  if (current) {
    current.title = checked.goal.title;
    current.targetKr = checked.goal.targetKr;
    if (hasStart) current.startKr = checked.goal.startKr;
    return { ok: true, goal: current, created: false };
  }
  const goal = { id: newGoalId(), childId, ...checked.goal, startedAt: nowIso, endedAt: null };
  state.goals = [...(state.goals || []), goal];
  return { ok: true, goal, created: true };
}

// Avslutter målet, nådd eller ikke. Det står igjen i historikken, men teller ikke lenger.
export function endGoal(state, childId, nowIso = new Date().toISOString()) {
  const current = activeGoal(state, childId);
  if (!current) return { ok: false, message: "Du har ikke noe sparemål." };
  current.endedAt = nowIso;
  return { ok: true, goal: current };
}

// Barnet kan velge mellom personlige oppgaver som står én gang i uken.
export function choiceCandidates(state, childId, name = "") {
  if (!childId) return [];
  return catalogRows(choresFor(state, childId)).filter(row => row.length === 1)
    .flat().filter(c => c.active && c.childId === childId && !c.egetOmrade &&
      (!c.choiceGroup?.trim() || c.choiceGroup.trim() === name));
}

export function saveChoices(state, childId, name, ids, pick) {
  const selected = new Set(ids);
  const candidates = choiceCandidates(state, childId, name);
  const previous = candidates.filter(c => name && c.choiceGroup?.trim() === name);
  if ((name && !previous.length) || candidates.filter(c => selected.has(c.id)).length !== selected.size)
    return { ok: false, message: "Oppgavene er endret. Åpne listen på nytt." };
  if (!(name && !ids.length) && (!Number.isInteger(pick) || pick < 1 || pick > 20 || pick >= selected.size))
    return { ok: false, message: "Velg minst to oppgaver og la barnet gjøre færre enn alle." };
  const key = name || `valg-${crypto.randomUUID().slice(0, 24)}`;
  const remove = new Set();
  const updates = [];
  for (const period of Object.values(state.periods)) {
    if (period.childId !== childId || period.closed || period.requirementsFrozen) continue;
    const picks = [];
    for (const item of state.instances) {
      if (item.periodId !== period.id || !selected.has(item.choreId)) continue;
      // En urørt fast oppgave skal ikke telle som et valg barnet har tatt.
      if (item.status === "open" && !item.choiceGroup && !item.checked && !item.criteriaDone?.length && !item.reviewNote)
        remove.add(item);
      else picks.push(item.choreId);
    }
    if (picks.length > pick)
      return { ok: false, message: `Barnet har allerede valgt eller startet på ${picks.length} av oppgavene. Øk antallet eller endre utvalget.` };
    updates.push({ period, picks });
  }
  state.instances = state.instances.filter(item => !remove.has(item));
  const affected = new Set([...previous, ...candidates.filter(c => selected.has(c.id))]);
  for (const chore of affected) {
    chore.choiceGroup = selected.has(chore.id) ? key : null;
    chore.choicePick = chore.choiceGroup ? pick : null;
  }
  for (const { period, picks } of updates) {
    if (ids.length) period.picks[key] = picks;
    else delete period.picks[key];
    for (const item of state.instances) {
      if (item.periodId !== period.id || item.status !== "open") continue;
      if (selected.has(item.choreId)) item.choiceGroup = key;
      else if (item.choiceGroup === key) item.choiceGroup = null;
    }
  }
  return { ok: true };
}

// Barn i familien som har en åpen, ikke-pauset uke akkurat nå og kan motta en engangsoppgave.
export function openChildrenForOneOff(state, today) {
  const result = [];
  for (const child of childrenOf(state)) {
    const meta = periodForDate(today, child);
    if (!meta || today < meta.start || today > meta.end) continue;
    if (pausedOn(child, meta.start)) continue;
    const period = state.periods[meta.id];
    if (period && (period.closed || period.paused)) continue;
    result.push({ child, period: period || emptyPeriod(meta) });
  }
  return result;
}

// Engangsoppgave fra forelder for denne uken (1.70.0). Legges rett inn som chore_instances
// (for ett barn eller felles for alle barn med åpen uke), uten å opprette en fast oppgave.
export function addOneOffChore(state, today, input) {
  const title = String(input.title || "").trim();
  if (!title) return { ok: false, message: "Oppgaven trenger et navn." };
  if (title.length > LIMITS.titleChars) return { ok: false, message: `Navnet kan ha ${LIMITS.titleChars} tegn.` };
  const amountKr = parseAmountKr(input.amountKr);
  if (amountKr == null) return { ok: false, message: "Skriv inn beløpet i hele kroner." };
  const instructions = String(input.instructions || "").trim();
  if (instructions.length > LIMITS.instructionsChars) {
    return { ok: false, message: `Forklaringen kan ha ${LIMITS.instructionsChars} tegn.` };
  }
  const rawCriteria = Array.isArray(input.doneCriteria) ? input.doneCriteria : [];
  if (rawCriteria.some((item) => String(item).trim().length > LIMITS.criterionChars)) {
    return { ok: false, message: `Hvert punkt kan ha ${LIMITS.criterionChars} tegn.` };
  }
  const doneCriteria = rawCriteria.map((item) => String(item).trim()).filter(Boolean).slice(0, LIMITS.criteria);

  materialize(state, today);
  const open = openChildrenForOneOff(state, today);
  let targets = open;
  if (input.childId) {
    const child = childById(state, input.childId);
    if (!child) return { ok: false, message: "Fant ikke barnet." };
    targets = open.filter((entry) => entry.child.id === child.id);
    if (!targets.length) return { ok: false, message: `${child.name} har ingen åpen uke akkurat nå.` };
  } else if (!targets.length) {
    return { ok: false, message: "Ingen barn har åpen uke akkurat nå." };
  }

  const shared = !input.childId && targets.length > 1;
  const choreId = input.choreId || `e-${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
  const created = [];
  for (const { child, period } of targets) {
    const existingPeriod = state.periods[period.id];
    if (!existingPeriod) continue;
    const item = {
      id: instanceId(existingPeriod.id, choreId),
      periodId: existingPeriod.id,
      childId: child.id,
      choreId,
      missionId: null,
      originPeriodId: existingPeriod.id,
      shared,
      takenBy: null,
      title,
      amountKr,
      doneCriteria: [...doneCriteria],
      criteriaDone: [],
      instructions,
      instructionImage: null,
      egetOmrade: false,
      choiceGroup: null,
      oneOff: true,
      sortOrder: MISSION_SORT,
      status: "open",
      checked: false,
      submittedOn: null,
      reviewNote: null,
    };
    state.instances.push(item);
    created.push(item);
  }
  return { ok: true, choreId, instances: created, shared };
}

export function deleteOneOffChore(state, choreId) {
  const matches = (state.instances || []).filter((item) => item.oneOff && item.choreId === choreId);
  if (!matches.length) return { ok: false, message: "Fant ikke ekstrajobben." };
  if (matches.some((item) => item.status === "pending" || item.status === "approved")) {
    return { ok: false, message: "Ekstrajobben er allerede sendt inn eller godkjent." };
  }
  state.instances = state.instances.filter((item) => !(item.oneOff && item.choreId === choreId));
  return { ok: true };
}

// Aktivt utvalg av engangsoppgaver denne uken, samlet på choreId så felles jobber vises én gang.
export function oneOffJobsFor(state, today, childId = null) {
  const currentPeriodIds = new Set();
  for (const child of childrenOf(state)) {
    const meta = periodForDate(today, child);
    if (meta && state.periods[meta.id]) currentPeriodIds.add(meta.id);
  }
  const byChore = new Map();
  for (const item of state.instances || []) {
    if (!item.oneOff || !item.choreId || !currentPeriodIds.has(item.periodId)) continue;
    if (!byChore.has(item.choreId)) byChore.set(item.choreId, []);
    byChore.get(item.choreId).push(item);
  }
  const jobs = [];
  for (const [choreId, instances] of byChore) {
    if (childId && !instances.some((item) => item.childId === childId)) continue;
    const first = instances[0];
    const active = instances.find((i) => i.status === "approved")
      || instances.find((i) => i.status === "pending")
      || instances.find((i) => i.status === "open" && i.checked)
      || instances.find((i) => i.status === "open")
      || first;
    const canDelete = !instances.some((i) => i.status === "pending" || i.status === "approved");
    jobs.push({
      choreId,
      title: first.title,
      amountKr: first.amountKr,
      shared: instances.some((i) => i.shared),
      childId: instances.length === 1 ? first.childId : null,
      instances,
      active,
      canDelete,
    });
  }
  return jobs;
}
