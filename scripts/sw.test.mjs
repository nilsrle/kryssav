// Service workeren med falske cacher (FUGL-05). sw.js kjøres i en sandkasse med sin egen self og caches.
// Når den nye workeren tar over, skal bare appens gamle cacher slettes. En annen app på samme
// adresse beholder sin.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const CACHE = source.match(/const CACHE = "([^"]+)";/)[1];

// network er svaret fra nettet. putFails gjør cache.put til en feil, som når cachen er full. copies er
// det som ligger i cachen, med full adresse. timeout gjør at tidsgrensen for nettet går ut med en gang.
function worker(names, { network = { ok: false }, putFails = false, putGate = null, copies = null, timeout = false, windows = [] } = {}) {
  const stored = new Set(names);
  const notifications = [];
  const opened = [];
  const deleted = [];
  const handlers = {};
  const fetched = [];
  const puts = [];
  const background = [];
  const lookups = [];
  const lookup = async (request, options = {}) => {
    const url = typeof request === "string" ? request : request.url;
    lookups.push({ url, ignoreSearch: !!options.ignoreSearch });
    if (!copies) return "gammel kopi";
    if (copies[url]) return copies[url];
    if (options.ignoreSearch) {
      const bare = url.split("?")[0];
      const key = Object.keys(copies).find((item) => item.split("?")[0] === bare);
      if (key) return copies[key];
    }
    return undefined;
  };
  const caches = {
    keys: async () => [...stored],
    delete: async (name) => {
      deleted.push(name);
      return stored.delete(name);
    },
    open: async (name) => {
      stored.add(name);
      return {
        put: async (request) => {
          if (putGate) await putGate;
          if (putFails) throw new Error("QuotaExceededError");
          puts.push(typeof request === "string" ? request : request.url);
        },
        match: lookup,
      };
    },
    match: lookup,
  };
  let skipped = false;
  const self = {
    location: { origin: "https://eksempel.test" },
    addEventListener: (type, handler) => {
      handlers[type] = handler;
    },
    skipWaiting: async () => { skipped = true; },
    registration: {
      scope: "https://eksempel.test/kryssav/",
      showNotification: async (title, options) => {
        notifications.push({ title, options });
      },
    },
    clients: {
      claim: async () => {},
      matchAll: async () => windows,
      openWindow: async (url) => {
        opened.push(url);
      },
    },
  };
  class Request {
    constructor(request) {
      this.url = typeof request === "string" ? request : request.url;
    }
  }
  const timers = {
    setTimeout: (fn, ms, value) => (timeout ? (queueMicrotask(() => fn(value)), 1) : 0),
    clearTimeout: () => {},
  };
  const fetch = async (request) => {
    fetched.push(request.url);
    return typeof network === "function" ? network(request.url) : network;
  };
  vm.runInNewContext(source, { self, caches, URL, Request, Response: { error: () => "feil" }, fetch, queueMicrotask, ...timers });
  return {
    stored,
    deleted,
    fetched,
    notifications,
    opened,
    get skipped() { return skipped; },
    async install() {
      let work = null;
      handlers.install({ waitUntil: (promise) => { work = promise; } });
      await work;
    },
    async push(data) {
      let work = null;
      handlers.push({ data, waitUntil: (promise) => { work = promise; } });
      await work;
    },
    async click(data, title) {
      let work = null;
      let closed = false;
      handlers.notificationclick({
        notification: { data, title, close: () => { closed = true; } },
        waitUntil: (promise) => { work = promise; },
      });
      await work;
      return closed;
    },
    puts,
    background,
    lookups,
    async activate() {
      let work = null;
      handlers.activate({ waitUntil: (promise) => { work = promise; } });
      await work;
    },
    async fetch(path, mode = "cors") {
      let answer = null;
      handlers.fetch({
        request: { url: `https://eksempel.test${path}`, method: "GET", mode },
        respondWith: (promise) => { answer = promise; },
        waitUntil: promise => background.push(promise),
      });
      return answer;
    },
  };
}

test("et godt svar fra nettet brukes også når cachen ikke kan lagre det (SW-01)", async () => {
  const fresh = { ok: true, status: 200, body: "ny JavaScript", clone() { return this; } };
  const sw = worker([CACHE], { network: fresh, putFails: true });
  assert.equal(await sw.fetch("/kryssav/js/app.js"), fresh, "Svaret fra nettet, ikke den gamle kopien");
  // Uten nett brukes kopien som før.
  const offline = worker([CACHE], { network: Promise.reject(new TypeError("offline")) });
  assert.equal(await offline.fetch("/kryssav/js/app.js"), "gammel kopi");
});

test("bare appens gamle cacher slettes når en ny worker tar over", async () => {
  // fugl-v… er cachene fra før appen het KryssAv.
  const old = ["fugl-v1", "fugl-v23", "fugl-v27", "kryssav-v1", "kryssav-v27"];
  const others = ["annen-app-v3", "workbox-precache-v2", "fugl-notater", "fugl-v2-ekstra", "kryssav-notater", "kryssav-v2-ekstra"];
  const sw = worker([...old, CACHE, ...others]);
  await sw.activate();
  assert.deepEqual(sw.deleted.sort(), old.filter((name) => name !== CACHE).sort());
  assert.ok(sw.stored.has(CACHE), "Den gjeldende cachen beholdes");
  for (const other of others) {
    assert.ok(sw.stored.has(other), `${other} beholdes`);
  }
});

test("den gjeldende cachen heter kryssav-v og et tall", () => {
  assert.match(CACHE, /^kryssav-v\d+$/);
});

// PERF-11 (fra 1.20.0): filer med ?v= endres aldri, og appen starter fra kopien uten å vente på nettet.
test("en fil med ?v= kommer fra kopien uten å spørre nettet", async () => {
  const copy = { ok: true, body: "app.js v33" };
  const sw = worker([CACHE], { copies: { "https://eksempel.test/kryssav/js/app.js?v=33": copy } });
  assert.equal(await sw.fetch("/kryssav/js/app.js?v=33"), copy);
  assert.deepEqual(sw.fetched, []);
  // Bare nøyaktig samme adresse. En ny versjon hentes fra nettet og lagres.
  const fresh = { ok: true, body: "app.js v34", clone() { return this; } };
  const next = worker([CACHE], { network: fresh, copies: { "https://eksempel.test/kryssav/js/app.js?v=33": copy } });
  assert.equal(await next.fetch("/kryssav/js/app.js?v=34"), fresh);
  assert.deepEqual(next.fetched, ["https://eksempel.test/kryssav/js/app.js?v=34"]);
  assert.equal(next.lookups[0].ignoreSearch, false);
});

test("skriften og Supabase-biblioteket kommer fra kopien", async () => {
  const font = { ok: true };
  const lib = { ok: true };
  const sw = worker([CACHE], { copies: {
    "https://eksempel.test/kryssav/fonts/dm-sans-5.3.1-latin.woff2": font,
    "https://eksempel.test/kryssav/vendor/supabase-js-2.120.0.js": lib,
  } });
  assert.equal(await sw.fetch("/kryssav/fonts/dm-sans-5.3.1-latin.woff2"), font);
  assert.equal(await sw.fetch("/kryssav/vendor/supabase-js-2.120.0.js"), lib);
  assert.deepEqual(sw.fetched, []);
});

test("config.js og siden hentes fra nettet først", async () => {
  const fresh = { ok: true, body: "ny", clone() { return this; } };
  const copies = { "https://eksempel.test/kryssav/js/config.js?v=33": { ok: true, body: "gammel" } };
  const sw = worker([CACHE], { network: fresh, copies });
  assert.equal(await sw.fetch("/kryssav/js/config.js?v=33"), fresh);
  assert.equal(await sw.fetch("/kryssav/", "navigate"), fresh);
  assert.deepEqual(sw.fetched, ["https://eksempel.test/kryssav/js/config.js?v=33", "https://eksempel.test/kryssav/"]);
});

test("svarer ikke nettet i tide, åpnes siden fra kopien", async () => {
  const page = { ok: true, body: "forsiden" };
  const never = new Promise(() => {});
  const sw = worker([CACHE], { network: never, copies: { "https://eksempel.test/kryssav/": page }, timeout: true });
  assert.equal(await sw.fetch("/kryssav/?dato=2026-12-08", "navigate"), page);
  // Uten kopi venter siden på nettet, og en feil fra nettet blir en feil, ikke HTML i et skript.
  const offline = worker([CACHE], { network: Promise.reject(new TypeError("offline")), copies: {}, timeout: false });
  assert.equal(await offline.fetch("/kryssav/js/config.js?v=33"), "feil");
});

test("versjonen er den samme i sw.js, index.html og personvern.html, og alle filene finnes", () => {
  const version = CACHE.replace("kryssav-v", "");
  const assets = JSON.parse(source.match(/const ASSETS = (\[[\s\S]*?\]);/)[1].replace(/,\s*\]/, "]"));
  for (const file of ["../index.html", "../personvern.html"]) {
    const html = readFileSync(new URL(file, import.meta.url), "utf8");
    const found = [...html.matchAll(/\?v=(\d+)/g)].map((match) => match[1]);
    assert.ok(found.length > 0, file);
    assert.deepEqual([...new Set(found)], [version], file);
  }
  for (const asset of assets) {
    const match = asset.match(/\?v=(\d+)$/);
    if (match) assert.equal(match[1], version, asset);
    const path = asset === "./" ? "index.html" : asset.replace("./", "").split("?")[0];
    assert.ok(existsSync(new URL(`../${path}`, import.meta.url)), asset);
  }
  // Skriptene som index.html laster, er med i ASSETS med samme adresse.
  const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const [, ref] of index.matchAll(/(?:src|href)="(\.\/(?:js|css|fonts)\/[^"]+)"/g)) {
    assert.ok(assets.includes(ref), ref);
  }
});

// Varsler på telefonen (fra 1.30.0).
test("et varsel vises alltid, også når innholdet mangler eller er feil", async () => {
  const sw = worker([CACHE]);
  await sw.push({ json: () => ({ title: "Fugl har sendt inn uken", body: "2 oppgaver venter på godkjenning.", tab: "godkjenning", family: "f-1" }) });
  await sw.push(null);
  await sw.push({ json: () => { throw new SyntaxError("ikke JSON"); } });
  await sw.push({ json: () => ({ title: 42, body: { html: "<b>" }, tab: "x".repeat(99) }) });
  assert.equal(sw.notifications.length, 4);
  assert.equal(sw.notifications[0].title, "Fugl har sendt inn uken");
  assert.equal(sw.notifications[0].options.body, "2 oppgaver venter på godkjenning.");
  assert.equal(JSON.stringify(sw.notifications[0].options.data), JSON.stringify({ tab: "godkjenning", family: "f-1" }));
  assert.equal(sw.notifications[0].options.icon, "./icons/icon-192.png");
  for (const shown of sw.notifications.slice(1)) assert.equal(shown.title, "KryssAv");
  assert.equal(sw.notifications[3].options.body, "");
  assert.equal(sw.notifications[3].options.data.tab.length, 40);
});

test("et trykk på varselet åpner appen på riktig fane, eller gir beskjed til appen som er åpen", async () => {
  const closed = worker([CACHE]);
  assert.equal(await closed.click({ tab: "godkjenning", family: "f-1" }), true, "varselet lukkes");
  assert.deepEqual(closed.opened, ["https://eksempel.test/kryssav/?fane=godkjenning&familie=f-1"]);
  const plain = worker([CACHE]);
  await plain.click(undefined);
  assert.deepEqual(plain.opened, ["https://eksempel.test/kryssav/"]);

  const messages = [];
  let focused = 0;
  const other = { url: "https://eksempel.test/annen-app/", postMessage: () => assert.fail("feil app"), focus: async () => assert.fail("feil app") };
  const app = { url: "https://eksempel.test/kryssav/?x=1", postMessage: (message) => messages.push(message), focus: async () => { focused += 1; } };
  const open = worker([CACHE], { windows: [other, app] });
  await open.click({ tab: "godkjenning", family: "f-2" });
  // Meldingen er laget i sandkassen, så den sammenlignes som JSON.
  assert.equal(JSON.stringify(messages), JSON.stringify([{ type: "kryssav-varsel", tab: "godkjenning", family: "f-2" }]));
  assert.equal(focused, 1);
  assert.deepEqual(open.opened, []);
});


test("betalingspåminnelsen åpner Penger i riktig familie selv med den gamle fanen", async () => {
  const { blankState, payerReminders } = await import("../js/logic.js");
  const state = blankState();
  state.payouts.push({ id: "u", childId: state.children[0].id, amountKr: 50, paid: false, payer: "nils", createdAt: "2026-12-14T11:00:00Z" });
  const [notice] = payerReminders(state, "2026-12-15", state.settings.reminderHour);
  const sw = worker([CACHE]);
  await sw.click({ tab: "godkjenning", family: "f-1" }, notice.title);
  assert.deepEqual(sw.opened, ["https://eksempel.test/kryssav/?fane=penger&familie=f-1"]);
});

test("et ferskt svar sendes mens cache.put fremdeles venter", async () => {
  let release;
  const putGate = new Promise(resolve => { release = resolve; });
  const fresh = { ok: true, clone() { return { ok: true }; } };
  const sw = worker([CACHE], { network: fresh, putGate });
  const response = sw.fetch("/kryssav/js/config.js");
  // La alle mikrokøene tømmes uten å gjøre testen avhengig av en målt tid.
  const nextTurn = new Promise(resolve => setImmediate(resolve));
  try {
    assert.equal(await Promise.race([response, nextTurn]), fresh);
    assert.deepEqual(sw.puts, []);
    assert.equal(sw.background.length, 1);
    assert.equal(await Promise.race([Promise.all(sw.background).then(() => "ferdig"), nextTurn]), undefined);
  } finally {
    release();
  }
  await Promise.all(sw.background);
  assert.deepEqual(sw.puts, ["https://eksempel.test/kryssav/js/config.js"]);
});

test("etter tidsavbrudd leveres kopien og det sene svaret lagres", async () => {
  let deliver;
  const network = new Promise(resolve => { deliver = resolve; });
  const sw = worker([CACHE], { network, timeout: true });
  assert.equal(await sw.fetch("/kryssav/", "navigate"), "gammel kopi");
  deliver({ ok: true, clone() { return { ok: true }; } });
  await Promise.all(sw.background);
  assert.deepEqual(sw.puts, ["https://eksempel.test/kryssav/"]);
});

test("installasjon avbrytes og sletter halvferdig cache hvis en fil feiler med HTTP-feil", async () => {
  const sw = worker(["kryssav-v1"], {
    network: (url) => (url.includes("js/app.js") ? { ok: false, status: 503 } : { ok: true, status: 200 }),
  });
  await assert.rejects(() => sw.install(), /Kunne ikke hente .*503/);
  assert.equal(sw.skipped, false, "skipWaiting skal ikke kalles ved ufullstendig precache");
  assert.equal(sw.stored.has(CACHE), false, "Halvferdig cache skal slettes ved feil");
  assert.equal(sw.stored.has("kryssav-v1"), true, "Forrige fungerende cache skal beholdes");

  const okSw = worker(["kryssav-v1"], { network: () => ({ ok: true, status: 200 }) });
  await okSw.install();
  assert.equal(okSw.skipped, true, "skipWaiting kalles når alle filer ble hentet");
  assert.equal(okSw.stored.has(CACHE), true, "Ny cache beholdes ved fullført installasjon");
});
