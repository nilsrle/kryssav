// Den ventende innlastingen fra sanntid (FUGL-04), med en falsk klokke.
import assert from "node:assert/strict";
import test from "node:test";
import { createRefreshQueue, createFamilySubscription, MAX_CHANGES, RELOAD_DELAY, RELOAD_RETRY, authNeedsReload, changeFromPayload, createInstaller, createReloadQueue, mergeWork } from "./live.js";

function fakeClock() {
  let now = 0;
  let next = 1;
  const jobs = new Map();
  return {
    setTimeout(fn, ms) {
      const id = next++;
      jobs.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimeout(id) {
      jobs.delete(id);
    },
    tick(ms) {
      const end = now + ms;
      for (;;) {
        const due = [...jobs.entries()].filter(([, job]) => job.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        jobs.delete(due[0]);
        now = due[1].at;
        due[1].fn();
      }
      now = end;
    },
  };
}

// En telefon med én familie åpen. busy er lagring, editing er et åpent skjema med et utkast.
function phone() {
  const clock = fakeClock();
  const app = { family: "f-berg", busy: false, editing: false, draft: "", reloads: [] };
  const queue = createReloadQueue({
    blocked: () => app.busy || app.editing,
    currentFamily: () => app.family,
    reload: () => {
      // En innlasting tegner skjermen på nytt. Et åpent utkast ville blitt borte.
      app.reloads.push(app.family);
      app.draft = "";
    },
    timers: clock,
  });
  return { clock, app, queue };
}

test("flere hendelser blir én innlasting", () => {
  const { clock, app, queue } = phone();
  queue.request();
  clock.tick(100);
  queue.request();
  queue.request();
  clock.tick(RELOAD_DELAY);
  assert.deepEqual(app.reloads, ["f-berg"]);
  clock.tick(60_000);
  assert.deepEqual(app.reloads, ["f-berg"], "Ingen flere innlastinger uten ny hendelse");
});

test("en hendelse under redigering bevarer utkastet og gir én innlasting etterpå", () => {
  const { clock, app, queue } = phone();
  app.editing = true;
  app.draft = "Vask sykkelen, 40 kr";
  queue.request();
  clock.tick(30_000);
  queue.request();
  clock.tick(30_000);
  assert.deepEqual(app.reloads, [], "Ingen innlasting mens skjemaet er åpent");
  assert.equal(app.draft, "Vask sykkelen, 40 kr", "Utkastet er der");
  assert.deepEqual(queue.pending, { family: "f-berg" });

  app.editing = false;
  app.draft = "";
  clock.tick(RELOAD_RETRY);
  assert.deepEqual(app.reloads, ["f-berg"], "Én innlasting når skjemaet er lukket, uten ny hendelse");
  assert.equal(queue.pending, null);
  clock.tick(60_000);
  assert.equal(app.reloads.length, 1);
});

test("en hendelse under lagring gir én innlasting når lagringen er ferdig", () => {
  const { clock, app, queue } = phone();
  app.busy = true;
  queue.request();
  clock.tick(RELOAD_DELAY * 3);
  queue.request();
  assert.deepEqual(app.reloads, []);
  app.busy = false;
  clock.tick(RELOAD_RETRY);
  assert.deepEqual(app.reloads, ["f-berg"]);
});

test("familiebytte laster ikke den forrige familien", () => {
  const { clock, app, queue } = phone();
  app.editing = true;
  queue.request();
  // Familien byttes uten at køen får beskjed. Hendelsen gjaldt Berg og lastes ikke.
  app.family = "f-dal";
  app.editing = false;
  clock.tick(RELOAD_RETRY * 4);
  assert.deepEqual(app.reloads, []);
  assert.equal(queue.pending, null);

  // Med beskjed glemmes den med en gang.
  app.editing = true;
  queue.request();
  queue.forget();
  app.editing = false;
  clock.tick(RELOAD_RETRY * 4);
  assert.deepEqual(app.reloads, []);

  // En ny hendelse i den nye familien lastes som vanlig.
  queue.request();
  clock.tick(RELOAD_DELAY);
  assert.deepEqual(app.reloads, ["f-dal"]);
});

test("utlogging glemmer den ventende innlastingen", () => {
  const { clock, app, queue } = phone();
  app.busy = true;
  queue.request();
  queue.forget();
  app.family = null;
  app.busy = false;
  clock.tick(60_000);
  assert.deepEqual(app.reloads, []);
});

test("et nytt token for samme konto laster ikke familien på nytt, så et åpent skjema blir stående (AUTH-01)", () => {
  const kari = "11111111-1111-1111-1111-111111111111";
  const per = "22222222-2222-2222-2222-222222222222";
  // Supabase fornyer tokenet omtrent én gang i timen, og sier SIGNED_IN når fanen får fokus igjen.
  assert.equal(authNeedsReload("TOKEN_REFRESHED", kari, kari), false);
  assert.equal(authNeedsReload("SIGNED_IN", kari, kari), false);
  assert.equal(authNeedsReload("INITIAL_SESSION", kari, kari), false);
  // Innlogging, kontobytte, utlogging og endret konto lastes med en gang.
  assert.equal(authNeedsReload("SIGNED_IN", null, kari), true);
  assert.equal(authNeedsReload("SIGNED_IN", kari, per), true);
  assert.equal(authNeedsReload("TOKEN_REFRESHED", kari, per), true);
  assert.equal(authNeedsReload("SIGNED_OUT", kari, null), true);
  assert.equal(authNeedsReload("SIGNED_OUT", null, null), true);
  assert.equal(authNeedsReload("USER_UPDATED", kari, kari), true);
  // Gikk tokenet ut uten ny økt, er kontoen borte.
  assert.equal(authNeedsReload("TOKEN_REFRESHED", kari, undefined), true);
});

// Fra 1.20.0 (PERF-08): køen husker hvilke rader hendelsene gjelder, så bare de lastes.
test("hendelser fra sanntid blir én jobb med radene, og en vekking blir hel innlasting", () => {
  const app = { family: "f-berg", jobs: [] };
  const clock = fakeClock();
  const queue = createReloadQueue({ blocked: () => false, currentFamily: () => app.family, reload: (job) => app.jobs.push(job), timers: clock });
  queue.request({ table: "chores", type: "UPDATE", row: { id: "gang" }, old: null });
  queue.request({ table: "periods", type: "INSERT", row: { id: "p-1" }, old: null });
  clock.tick(RELOAD_DELAY);
  assert.equal(app.jobs.length, 1);
  assert.deepEqual(app.jobs[0].changes.map((change) => change.table), ["chores", "periods"]);
  assert.equal(app.jobs[0].session, false);
  assert.equal(app.jobs[0].data, false);
  queue.request({ table: "chores", type: "UPDATE", row: { id: "gang" }, old: null });
  queue.request();
  clock.tick(RELOAD_DELAY);
  assert.deepEqual(app.jobs[1], { session: true, data: true, changes: [] });
});

test("mergeWork: data vinner over rader, og for mange endringer laster alle tabellene", () => {
  const change = { table: "chores", type: "UPDATE", row: { id: "a" }, old: null };
  assert.deepEqual(mergeWork(null, null), { session: true, data: true, changes: [] });
  assert.deepEqual(mergeWork(mergeWork(null, change), { data: true }), { session: false, data: true, changes: [] });
  assert.deepEqual(mergeWork(mergeWork(null, { data: true }), change), { session: false, data: true, changes: [] });
  assert.equal(mergeWork(mergeWork(null, { data: true }), null).session, true);
  assert.deepEqual(mergeWork(null, { table: null }), { session: false, data: true, changes: [] });
  let work = null;
  for (let index = 0; index < MAX_CHANGES; index += 1) work = mergeWork(work, change);
  assert.equal(work.changes.length, MAX_CHANGES);
  assert.deepEqual(mergeWork(work, change), { session: false, data: true, changes: [] });
});

test("changeFromPayload tar med tabellen, typen og radene", () => {
  assert.deepEqual(
    changeFromPayload({ table: "chores", eventType: "UPDATE", new: { id: "gang", family_id: "f-berg" }, old: { id: "gang" } }),
    { table: "chores", type: "UPDATE", row: { id: "gang", family_id: "f-berg" }, old: { id: "gang" } },
  );
  // Ved sletting er new et tomt objekt.
  assert.deepEqual(
    changeFromPayload({ table: "payouts", eventType: "DELETE", new: {}, old: { id: "u-1" } }),
    { table: "payouts", type: "DELETE", row: null, old: { id: "u-1" } },
  );
  assert.deepEqual(changeFromPayload(null), { table: null, type: null, row: null, old: null });
});

test("Ikke nå huskes lokalt og bruker ikke opp nettleserens tilbud", async () => {
  const values = new Map();
  const storage = () => ({ getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) });
  const installer = createInstaller(storage);
  let calls = 0;
  installer.offer({ prompt() { calls++; return { outcome: "accepted" }; } });
  installer.dismiss();
  assert.equal(createInstaller(storage).snapshot().dismissed, true);
  assert.equal(installer.snapshot().canPrompt, true);
  assert.equal(calls, 0);
  const first = installer.request();
  assert.equal(calls, 1, "Dialogen åpnes under trykket");
  await Promise.all([first, installer.request()]);
  assert.equal(calls, 1);
  assert.equal(installer.snapshot().outcome, "accepted");
  installer.installed();
  assert.equal(installer.snapshot().installed, true);
  assert.equal(installer.snapshot().canPrompt, false);
});

test("avbrutt installasjon, nytt tilbud og feil uten tilgang til lokal lagring", async () => {
  const installer = createInstaller(() => { throw Error("Lagring sperret"); });
  installer.dismiss();
  assert.equal(installer.snapshot().dismissed, true);
  installer.offer({ prompt() {}, userChoice: Promise.resolve({ outcome: "dismissed" }) });
  await installer.request();
  assert.equal(installer.snapshot().outcome, "dismissed");
  installer.offer({ prompt() { throw Error("Avvist"); } });
  assert.equal(installer.snapshot().outcome, "");
  await installer.request();
  assert.equal(installer.snapshot().outcome, "failed");
  assert.equal(installer.snapshot().canPrompt, false);
  installer.offer({ prompt: async () => ({ outcome: "accepted" }) });
  const pending = installer.request();
  installer.installed();
  await pending;
  assert.equal(installer.snapshot().outcome, "", "appinstalled har siste ord");
});

test("medlemskap og sanntid står i samme kø som går videre etter feil", async () => {
  const calls = [];
  let release;
  const first = new Promise(resolve => { release = resolve; });
  const queue = createRefreshQueue(async () => {
    calls.push("konto");
    await first;
  }, async work => {
    calls.push(work.id);
    if (work.id === "feil") throw new Error("nett");
  });
  const started = queue();
  const failure = assert.rejects(queue({ id: "feil" }), /nett/);
  const last = queue({ id: "rad" });
  await Promise.resolve();
  assert.deepEqual(calls, ["konto"]);
  release();
  await Promise.all([started, failure, last]);
  assert.deepEqual(calls, ["konto", "feil", "rad"]);
});

test("bare nåværende kanal får utløse oppdatering, også etter A → B → A", () => {
  const channels = [], removed = [], requests = [];
  const client = {
    channel(name) {
      const channel = {
        name, filters: {},
        on(event, filter, callback) { this.filters[filter.table] = filter.filter; this.receive = callback; },
        subscribe(callback) { this.status = callback; },
      };
      channels.push(channel);
      return channel;
    },
    removeChannel(channel) { removed.push(channel); },
  };
  const subscribe = createFamilySubscription({ chores: { live: true }, members: { live: false } }, {
    forget() {}, request: change => requests.push(change),
  });
  subscribe(client, "a");
  subscribe(client, "a");
  subscribe(client, "b");
  subscribe(client, "a");
  assert.equal(channels.length, 3);
  const [old, other, current] = channels;
  assert.deepEqual(removed, [old, other]);
  assert.deepEqual(current.filters, { families: "id=eq.a", chores: "family_id=eq.a" });
  const event = { table: "chores", eventType: "UPDATE", new: { id: "i" } };
  old.receive(event);
  other.receive(event);
  current.status("SUBSCRIBED");
  assert.deepEqual(requests, []);
  current.receive(event);
  current.status("SUBSCRIBED");
  subscribe(client, null);
  current.receive(event);
  current.status("SUBSCRIBED");
  assert.deepEqual(requests, [changeFromPayload(event), { data: true }]);
  assert.equal(removed.at(-1), current);
});

test("Installasjon kan skjules i 14 dager eller til lagringen tømmes", () => {
  const values = new Map();
  let time = 100000;
  const open = () => createInstaller(() => ({
    getItem: key => values.get(key), setItem: (key, value) => values.set(key, value),
  }), () => time);
  const first = open();
  assert.ok(first.snapshot().remind);
  first.reminderVisible(true);
  assert.ok(first.snapshot().remind);
  assert.ok(!open().snapshot().remind);
  first.dismiss();
  time += 14 * 86400000 - 1;
  assert.ok(open().snapshot().dismissed);
  time++;
  assert.ok(!open().snapshot().dismissed);
  assert.ok(open().snapshot().remind);
  open().dismiss(true);
  time += 365 * 86400000;
  assert.ok(open().snapshot().dismissed);
});
