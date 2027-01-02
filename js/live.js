// Sanntid fra Supabase sier bare at noe er endret i familien. Appen laster da familien på nytt,
// men ikke mens den lagrer, rett etter en lagring, mens et skjema er åpent eller noe er skrevet uten
// å være sendt. Før 1.13.0 ble en slik hendelse forkastet, og endringen kom ikke før neste hendelse
// (FUGL-04). Nå huskes én ventende innlasting for familien som var åpen. Flere hendelser blir én
// innlasting. Køen prøver igjen til det er trygt. Byttes familien, eller logger noen ut, glemmes den.
//
// blocked() sier om en innlasting nå ville overskrevet noe. currentFamily() er familien som er åpen.
// reload(work) laster familien på nytt. timers kan byttes ut i testene.
//
// Fra 1.20.0 (PERF-08) husker køen hva som skal lastes. Før lastet hver hendelse alt: medlemskapet,
// versjonen og alle tabellene med hele historikken, 16–18 kall. work er:
// - { session: true }: alt, også medlemskapet. request() uten endring, for eksempel når appen kommer
//   tilbake fra bakgrunnen eller dagen er ny.
// - { data: true }: alle tabellene i familien, men ikke medlemskapet. request({ data: true }), for
//   eksempel når sanntid har vært borte og kan ha mistet hendelser.
// - { changes: [...] }: bare radene hendelsene fra sanntid gjelder. request({ table, type, row, old }).
// Det største vinner. Over MAX_CHANGES endringer lastes alle tabellene.
export const RELOAD_DELAY = 500;
export const RELOAD_RETRY = 1500;
export const MAX_CHANGES = 200;

export function mergeWork(work, change) {
  const current = work || { session: false, data: false, changes: [] };
  if (!change) return { session: true, data: true, changes: [] };
  if (current.session || current.data) return current;
  if (change.data || !change.table || current.changes.length >= MAX_CHANGES) return { session: false, data: true, changes: [] };
  return { session: false, data: false, changes: [...current.changes, change] };
}

export function createReloadQueue({ blocked, currentFamily, reload, timers = globalThis, delay = RELOAD_DELAY, retry = RELOAD_RETRY }) {
  let pending = null;
  let work = null;
  let timer = null;

  function arm(ms) {
    if (timer !== null) timers.clearTimeout(timer);
    timer = timers.setTimeout(run, ms);
  }

  function run() {
    timer = null;
    if (!pending) return;
    // Hendelsen gjaldt en annen familie enn den som er åpen nå. Den lastes ikke.
    if (pending.family !== currentFamily()) {
      pending = null;
      work = null;
      return;
    }
    if (blocked()) {
      arm(retry);
      return;
    }
    const job = work || { session: true, data: true, changes: [] };
    pending = null;
    work = null;
    reload(job);
  }

  return {
    // En hendelse fra sanntid (change), at telefonen våknet, eller at dagen er ny (uten change).
    request(change = null) {
      const family = currentFamily();
      if (pending && pending.family !== family) work = null;
      pending = { family };
      work = mergeWork(work, change);
      arm(blocked() ? retry : delay);
    },
    // Ved utlogging og familiebytte.
    forget() {
      pending = null;
      work = null;
      if (timer !== null) timers.clearTimeout(timer);
      timer = null;
    },
    get pending() {
      return pending ? { ...pending } : null;
    },
    get work() {
      return work ? { ...work, changes: [...work.changes] } : null;
    },
  };
}

// Innloggingen sier fra når noe skjer med økten (onAuthStateChange i js/app.js). Før 1.19.0 lastet appen
// hele familien på nytt for hver hendelse, også når Supabase bare fornyet tokenet, omtrent én gang i
// timen, eller når fanen fikk fokus igjen. Innlastingen tegnet skjermen på nytt, og et skjema som var
// åpent, mistet det som var skrevet (AUTH-01). Nå lastes familien bare når kontoen er en annen enn før,
// ved utlogging, og når kontoen er endret (USER_UPDATED). Ellers byttes bare økten.
export function authNeedsReload(event, beforeUserId, afterUserId) {
  if (event === "SIGNED_OUT" || event === "USER_UPDATED") return true;
  return (beforeUserId || null) !== (afterUserId || null);
}

// Én hendelse fra sanntid som en endring køen kan huske: tabellen, typen og primærnøkkelen.
// Supabase sender hele raden i new ved INSERT og UPDATE. Ved DELETE har old bare primærnøkkelen, og
// en sletting kan ikke filtreres på familien, så den kan gjelde en annen familie (se refreshRows).
export function changeFromPayload(payload) {
  const table = payload?.table || null;
  const type = payload?.eventType || null;
  const pick = (row) => (row && typeof row === "object" && Object.keys(row).length ? row : null);
  return { table, type, row: pick(payload?.new), old: pick(payload?.old) };
}

// Valgene gjelder denne nettleseren. Ingen bruker- eller familie-ID lagres.
// Et beforeinstallprompt kan bare brukes én gang. Et nytt tilbud kan komme etter avbrudd.
export function createInstaller(storage = () => localStorage, now = Date.now) {
  const key = "kryssav-skjul-installasjon";
  const seenKey = "kryssav-installasjon-vist";
  const delay = 14 * 86400000;
  let hideUntil = 0;
  let seen = false;
  let showing = false;
  let installed = false;
  let prompt = null;
  let outcome = "";
  try {
    const stored = storage().getItem(key);
    // Behold tidligere skjuling på enheten.
    hideUntil = stored === "1" ? Infinity : Number(stored) || 0;
    seen = storage().getItem(seenKey) === "1";
  } catch {
    // Innstillingen virker fortsatt i minnet når nettleseren nekter lagring.
  }
  return {
    snapshot: () => ({
      dismissed: hideUntil > now(), installed, canPrompt: !!prompt, outcome,
      remind: showing || !seen,
    }),
    // Vis kortet gjennom første besøk, også ved bakgrunnsoppdateringer.
    reminderVisible(visible) {
      showing = visible;
      if (!visible || seen) return;
      seen = true;
      try { storage().setItem(seenKey, "1"); } catch { /* Bare i minnet. */ }
    },
    offer(event) {
      prompt = event;
      installed = false;
      outcome = "";
    },
    dismiss(forever = false) {
      hideUntil = forever ? Infinity : now() + delay;
      showing = false;
      seen = false;
      try {
        storage().setItem(key, forever ? "1" : String(hideUntil));
        storage().setItem(seenKey, "0");
      } catch {
        // Behold valget på den åpne siden.
      }
    },
    installed() {
      installed = true;
      prompt = null;
      outcome = "";
    },
    async request() {
      if (!prompt) return;
      const current = prompt;
      prompt = null;
      let result;
      try {
        // Må starte direkte fra brukerens trykk, før første await.
        const choice = await current.prompt() ?? await current.userChoice;
        result = choice?.outcome === "accepted" ? "accepted" : "dismissed";
      } catch {
        result = "failed";
      }
      // appinstalled eller et nytt tilbud kan ha kommet mens dialogen var åpen.
      if (!installed && !prompt) outcome = result;
    },
  };
}

// Medlemskap og familiedata oppdateres i samme kø. En feil må ikke stoppe neste jobb.
export function createRefreshQueue(refreshMember, refreshData) {
  let tail = Promise.resolve();
  return function queueRefresh(work) {
    const job = tail.then(() => !work || work.session ? refreshMember() : refreshData(work));
    tail = job.catch(() => {});
    return job;
  };
}

// Én kanal per åpen familie. Sene hendelser fra en avsluttet kanal skal ikke
// havne i den nye køen, heller ikke etter et bytte fra A til B og tilbake til A.
export function createFamilySubscription(tables, reloads) {
  const names = ["families", ...Object.keys(tables).filter(name => tables[name].live)];
  let active = null;
  return function subscribeFamily(client, family) {
    if (!client || (active && active.family === family && active.client === client)) return;
    if (!active && !family) return;
    reloads.forget();
    const previous = active;
    active = null;
    if (previous) previous.client.removeChannel(previous.channel);
    if (!family) return;

    const channel = client.channel(`kryssav-${family}`);
    const subscription = { client, family, channel };
    active = subscription;
    for (const table of names) {
      const key = table === "families" ? "id" : "family_id";
      const filter = `${key}=eq.${family}`;
      channel.on("postgres_changes", { event: "*", schema: "public", table, filter }, payload => {
        if (active === subscription) reloads.request(changeFromPayload(payload));
      });
    }
    let joined = false;
    channel.subscribe(status => {
      if (active !== subscription || status !== "SUBSCRIBED") return;
      if (joined) reloads.request({ data: true });
      joined = true;
    });
  };
}
