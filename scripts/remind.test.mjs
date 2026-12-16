// Påminnelsesjobben mot en falsk Supabase (FUGL-03). Svarene har oppdiktede verdier som ligner på data fra
// en familie. Loggen er offentlig, så de skal aldri stå i standard ut, standard feil eller i en annotasjon
// (::error:: og ::warning::). Feilkoden og et nyttig hint skal stå der. Fra 1.32.0 regner jobben ut
// påminnelsene, gir dem til queue_reminders og kaller sendefunksjonen send-push.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { addDays, osloHour, osloToday, weekdayOf } from "../js/logic.js";

const script = join(dirname(fileURLToPath(import.meta.url)), "remind.mjs");
const KEY = "sb_secret_fiktiv_nokkel_123";
const SECRETS = ["Ola Nordmann", "ola@eksempel.no", "hemmelig-verdi-123", "permission denied", "Could not find", "Mamma Fiktiv", KEY];
const TABLES = ["families", "adults", "children", "chore_instances", "reminder_log", "payouts", "pay_reminders"];

// routes: navn → [status, body, headers]. Navnet er tabellen, «rpc/…» eller «fn/send-push». En nøkkel som
// «GET reminder_log» gjelder bare den metoden. En rute kan også være en funksjon som får det som ble sendt.
// Det som ikke står der: tabeller svarer tomt, funksjonene i databasen svarer 204, og send-push sender ingenting.
// requests er det jobben spurte etter, i rekkefølge, med metoden, filteret, det som ble sendt og hodene.
async function runRemind(routes, extraEnv = {}) {
  const requests = [];
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      const url = new URL(req.url, "http://x");
      const name = url.pathname.replace(/^\/rest\/v1\//, "").replace(/^\/functions\/v1\//, "fn/");
      let body = null;
      try {
        body = raw ? JSON.parse(raw) : null;
      } catch {
        body = raw;
      }
      requests.push({ method: req.method, name, query: decodeURIComponent(url.search), body, headers: req.headers });
      const fallback = name === "fn/send-push"
        ? [200, { sent: 0, failed: 0, removed: 0 }]
        : name.startsWith("rpc/") ? [204, ""] : [200, [], { "content-range": "*/0" }];
      const route = routes[`${req.method} ${name}`] || routes[name] || fallback;
      const [status, answer, headers] = typeof route === "function" ? route(body) : route;
      res.writeHead(status, { "content-type": "application/json", ...(headers || {}) });
      res.end(typeof answer === "string" ? answer : JSON.stringify(answer));
    });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const env = {
    PATH: process.env.PATH,
    SUPABASE_URL: `http://127.0.0.1:${server.address().port}`,
    SUPABASE_SERVICE_ROLE_KEY: KEY,
    ...extraEnv,
  };
  try {
    return await new Promise((done) => {
      execFile(process.execPath, [script], { env, timeout: 15000 }, (error, stdout, stderr) => {
        const calls = requests.map((item) => item.name);
        done({ code: error ? error.code : 0, stdout, stderr, log: `${stdout}\n${stderr}`, calls, requests });
      });
    });
  } finally {
    server.close();
  }
}

function assertNoSecrets(log) {
  for (const secret of SECRETS) assert.ok(!log.includes(secret), `Loggen har «${secret}»:\n${log}`);
}

const rows = (list) => [200, list, { "content-range": `${list.length ? `0-${list.length - 1}` : "*"}/${list.length}` }];

// Familier med et barn som skal ha påminnelse nå: valgt dag og time er nå, og uken startet i dag. Barnet
// har én oppgave som ikke er huket av, og én ukelønn som ble godkjent for to dager siden og ikke er betalt.
// Barnet heter «Ola Nordmann» og den voksne «Mamma Fiktiv», så testene ser at navnene aldri kommer i loggen.
function dueFamilies(...ids) {
  const now = new Date();
  const today = osloToday(now);
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const families = ids.map((id) => ({ id, name: "Familien", reminder_weekday: weekdayOf(today), reminder_hour: osloHour(now), auto_submit: false }));
  const adults = ids.map((id) => ({ family_id: id, id: "mamma", name: "Mamma Fiktiv", position: 0 }));
  const children = ids.map((id, position) => ({
    id: `${id}-barn`, family_id: id, name: "Ola Nordmann", position, anchor_date: today, cycle_days: 14, stay_days: 7, payer_mode: "mamma",
  }));
  const instances = ids.map((id) => ({
    id: `${id}-i`, family_id: id, period_id: `${id}-barn_${today}`, child_id: `${id}-barn`, status: "open", checked: false,
  }));
  const payouts = ids.map((id) => ({
    id: `pay-${id}-barn_x-1`, family_id: id, child_id: `${id}-barn`, period_id: `${id}-barn_x`, payer: "mamma", amount_kr: 120,
    bonus_kr: 0, chore_kr: 120, detail: [], paid: false, created_at: twoDaysAgo,
  }));
  return {
    today,
    routes: {
      families: rows(families), adults: rows(adults), children: rows(children), chore_instances: rows(instances), payouts: rows(payouts),
    },
  };
}

test("uten påminnelser nå lukker jobben ukene, rydder, leser tabellene, sender køen og lagrer tidspunktet", async () => {
  const result = await runRemind({ "rpc/purge_deleted_families": [200, 2], "fn/send-push": [200, { sent: 3, failed: 1, removed: 1 }] });
  assert.equal(result.code, 0, result.log);
  assert.deepEqual(result.calls.slice(0, 2), ["rpc/maintain_periods", "rpc/purge_deleted_families"]);
  assert.deepEqual(result.calls.slice(2, 9).sort(), [...TABLES].sort());
  assert.deepEqual(result.calls.slice(9), ["fn/send-push", "rpc/reminder_ran"], "Uten påminnelser kalles ikke queue_reminders");
  assert.match(result.stdout, /Slettet for godt: 2 familier\./);
  assert.match(result.stdout, /Ukene er oppdatert\. 0 familier, 0 barn\./);
  assert.match(result.stdout, /Påminnelser i kø: 0 til barn og 0 om betaling\./);
  assert.match(result.stdout, /Varsler: 3 sendt, 1 feilet, 1 telefoner fjernet\./);
  assert.doesNotMatch(result.stdout, /::warning::|::error::/);

  const none = await runRemind({ "rpc/purge_deleted_families": [200, 0] });
  assert.equal(none.code, 0, none.log);
  assert.doesNotMatch(none.stdout, /Slettet for godt/);
});

test("den nye hemmelige nøkkelen står bare i apikey, den eldre service_role også i Authorization (1.32.0)", async () => {
  const fresh = await runRemind({});
  assert.ok(fresh.requests.every((item) => item.headers.apikey === KEY && !item.headers.authorization), "sb_secret_ sendes bare i apikey");
  const legacy = "eyJfiktiv.service.role";
  const old = await runRemind({}, { SUPABASE_SERVICE_ROLE_KEY: legacy });
  assert.ok(old.requests.every((item) => item.headers.apikey === legacy && item.headers.authorization === `Bearer ${legacy}`));
});

test("påminnelsen til barnet og om betaling går til queue_reminders, og loggen har bare tall (1.32.0)", async () => {
  const { today, routes } = dueFamilies("f-berg", "f-dal");
  const result = await runRemind({
    ...routes,
    // f-dal har alt fått påminnelsen i dag, og utbetalingen der har fått sin.
    "GET reminder_log": rows([{ family_id: "f-dal", child_id: "f-dal-barn", day: today }]),
    pay_reminders: rows([{ payout_id: "pay-f-dal-barn_x-1", family_id: "f-dal" }]),
    "rpc/queue_reminders": [200, { children: 1, payers: 1 }],
    "fn/send-push": [200, { sent: 2, failed: 0, removed: 0 }],
  });
  assert.equal(result.code, 0, result.log);
  const queue = result.requests.filter((item) => item.name === "rpc/queue_reminders");
  assert.equal(queue.length, 1, "Alle påminnelsene går i ett kall");
  assert.deepEqual(queue[0].body, {
    p_items: [
      {
        kind: "child", family_id: "f-berg", child_id: "f-berg-barn", day: today, title: "En liten påminnelse",
        body: "Hei Ola Nordmann! Du har fortsatt 1 oppgave denne uken. Du rekker det.",
      },
      {
        kind: "payer", family_id: "f-berg", payout_ids: ["pay-f-berg-barn_x-1"], title: "Ukelønn som ikke er betalt",
        body: "Ola Nordmann venter på 120 kr. Trykk «Marker som betalt» i appen når pengene er sendt.",
      },
    ],
  });
  assert.deepEqual(result.calls.slice(-3), ["rpc/queue_reminders", "fn/send-push", "rpc/reminder_ran"]);
  assert.match(result.stdout, /Ukene er oppdatert\. 2 familier, 2 barn\./);
  assert.match(result.stdout, /Påminnelser i kø: 1 til barn og 1 om betaling\./);
  assert.match(result.stdout, /Varsler: 2 sendt, 0 feilet, 0 telefoner fjernet\./);
  assertNoSecrets(result.log);
});

test("jobben leser bare åpne oppgaver uten bilder, dagens logg og ukelønn som ikke er betalt", async () => {
  const { today, routes } = dueFamilies("f-berg");
  const result = await runRemind(routes);
  assert.equal(result.code, 0, result.log);
  assert.ok(!result.calls.includes("chores"), "Katalogen hentes ikke");
  assert.ok(!result.calls.includes("periods"), "Ukene hentes ikke");
  const instances = result.requests.find((item) => item.name === "chore_instances");
  assert.match(instances.query, /select=id,family_id,period_id,origin_period_id,child_id,status,checked&status=eq\.open/);
  assert.doesNotMatch(instances.query, /instruction_image|select=\*/);
  assert.match(result.requests.find((item) => item.name === "reminder_log").query, new RegExp(`day=eq\\.${today}`));
  assert.match(result.requests.find((item) => item.name === "payouts").query, /paid=eq\.false/);
  assert.ok(result.requests.every((item) => item.method !== "GET" || TABLES.includes(item.name)));
  assert.ok(!result.requests.some((item) => ["PATCH", "DELETE"].includes(item.method) || (item.method === "POST" && !/^(rpc|fn)\//.test(item.name))),
    "Jobben skriver ingenting direkte i tabellene");
});

test("et barn på pause får ingen påminnelse, men den om betaling går som før (F-01)", async () => {
  const { today, routes } = dueFamilies("f-berg");
  const [, children] = routes.children;
  const paused = children.map((child) => ({ ...child, pause_from: today, pause_until: addDays(today, 7) }));
  const result = await runRemind({ ...routes, children: rows(paused), "rpc/queue_reminders": [200, { children: 0, payers: 1 }] });
  assert.equal(result.code, 0, result.log);
  const queue = result.requests.find((item) => item.name === "rpc/queue_reminders");
  assert.deepEqual(queue.body.p_items.map((item) => item.kind), ["payer"]);
  assert.match(result.stdout, /Påminnelser i kø: 0 til barn og 1 om betaling\./);
  assertNoSecrets(result.log);
});

test("en slettet familie får ingen påminnelser", async () => {
  const { routes } = dueFamilies("f-berg");
  const [, [family]] = routes.families;
  const result = await runRemind({ ...routes, families: rows([{ ...family, deleted_at: new Date().toISOString() }]) });
  assert.equal(result.code, 0, result.log);
  assert.ok(!result.calls.includes("rpc/queue_reminders"));
  assert.match(result.stdout, /Ukene er oppdatert\. 0 familier, 0 barn\./);
});

test("med en database eldre enn 1.32.0 blir det en advarsel, og resten går som før", async () => {
  const { routes } = dueFamilies("f-berg");
  const result = await runRemind({
    ...routes,
    "rpc/queue_reminders": [404, { code: "PGRST202", message: "Could not find the function public.queue_reminders, Ola Nordmann" }],
  });
  assert.equal(result.code, 0, result.log);
  assert.match(result.stdout, /::warning::Påminnelsene er ikke sendt\. Databasen er ikke oppdatert/);
  assert.match(result.stdout, /Påminnelser i kø: 0 til barn og 0 om betaling\./);
  assert.deepEqual(result.calls.slice(-2), ["fn/send-push", "rpc/reminder_ran"]);
  assertNoSecrets(result.log);
});

test("avviser sendefunksjonen nøkkelen, blir kjøringen rød, men tidspunktet lagres", async () => {
  const result = await runRemind({ "fn/send-push": [401, { error: "logg inn først", detail: "Ola Nordmann" }] });
  assert.equal(result.code, 1, result.log);
  assert.match(result.stdout, /::error::Sendefunksjonen avviste nøkkelen \(send-push → 401\)\. Legg ut send-push fra 1\.32\.0 på nytt/);
  assert.equal(result.calls.at(-1), "rpc/reminder_ran");
  assertNoSecrets(result.log);
});

test("andre feil fra sendefunksjonen gir en advarsel, og kjøringen er grønn", async () => {
  const missing = await runRemind({ "fn/send-push": [503, { error: "varsler er ikke satt opp" }] });
  assert.equal(missing.code, 0, missing.log);
  assert.match(missing.stdout, /::warning::Varslene er ikke sendt nå \(send-push → 503\)\. Neste kjøring prøver igjen\. Varsler er ikke satt opp/);
  const broken = await runRemind({ "fn/send-push": [500, "<p>Ola Nordmann hemmelig-verdi-123</p>"] });
  assert.equal(broken.code, 0, broken.log);
  assert.match(broken.stdout, /::warning::Varslene er ikke sendt nå \(send-push → 500\)/);
  assertNoSecrets(broken.log);
});

test("en avvist funksjon gir kode og hint, men ikke svarteksten", async () => {
  const result = await runRemind({
    "rpc/maintain_periods": [403, {
      code: "42501",
      message: "permission denied for table children",
      details: "Ola Nordmann, ola@eksempel.no",
      hint: "hemmelig-verdi-123",
    }],
  });
  assert.equal(result.code, 1, "Kjøringen blir rød");
  assert.ok(!result.calls.includes("rpc/reminder_ran"), "En kjøring som stoppet, lagrer ikke at den kjørte");
  assert.match(result.stdout, /::error::Påminnelsen stoppet: rpc\/maintain_periods → 403 \(42501\)/);
  assert.match(result.stdout, /::error::Service-nøkkelen får ikke lese tabellene/);
  assertNoSecrets(result.log);
});

test("en tabell som ikke kan leses, stopper kjøringen med kode og hint", async () => {
  const result = await runRemind({ payouts: [403, { code: "42501", message: "permission denied for table payouts", details: "Ola Nordmann" }] });
  assert.equal(result.code, 1, result.log);
  assert.match(result.stdout, /::error::Påminnelsen stoppet: payouts → 403 \(42501\)/);
  assert.ok(!result.calls.includes("fn/send-push"));
  assert.ok(!result.calls.includes("rpc/reminder_ran"));
  assertNoSecrets(result.log);
});

test("en feil nøkkel gir hint om nøkkelen", async () => {
  const result = await runRemind({
    "rpc/maintain_periods": [401, { message: "Invalid API key", hint: "hemmelig-verdi-123" }],
  });
  assert.equal(result.code, 1);
  assert.match(result.stdout, /rpc\/maintain_periods → 401/);
  assert.match(result.stdout, /SUPABASE_SERVICE_ROLE_KEY skal være secret-nøkkelen/);
  assertNoSecrets(result.log);
});

test("et svar som ikke er JSON, eller en ukjent kode, kommer ikke i loggen", async () => {
  const html = await runRemind({ "rpc/maintain_periods": [500, "<p>Ola Nordmann hemmelig-verdi-123</p>"] });
  assert.equal(html.code, 1);
  assert.match(html.stdout, /::error::Påminnelsen stoppet: rpc\/maintain_periods → 500\n/);
  assertNoSecrets(html.log);

  const text = await runRemind({ "rpc/purge_deleted_families": [200, "ola@eksempel.no er ikke JSON"] });
  assert.equal(text.code, 0, text.log);
  assert.match(text.stdout, /::warning::Slettede familier er ikke slettet for godt\. rpc\/purge_deleted_families → 200 \(svaret var ikke JSON\)/);
  assert.equal(text.calls.at(-1), "rpc/reminder_ran");
  assertNoSecrets(text.log);

  const odd = await runRemind({ "rpc/maintain_periods": [400, { code: "ola@eksempel.no", message: "Ola Nordmann" }] });
  assert.equal(odd.code, 1);
  assert.match(odd.stdout, /rpc\/maintain_periods → 400\n/);
  assertNoSecrets(odd.log);
});

test("med en eldre database blir det advarsler med hint, og kjøringen er grønn", async () => {
  const result = await runRemind({
    "rpc/purge_deleted_families": [404, { code: "PGRST202", message: "Could not find the function, hemmelig-verdi-123" }],
    "rpc/reminder_ran": [404, { code: "PGRST202", message: "Could not find the function public.reminder_ran, Ola Nordmann" }],
  });
  assert.equal(result.code, 0, result.log);
  assert.match(result.stdout, /::warning::Slettede familier er ikke slettet for godt\. Databasen er ikke oppdatert/);
  assert.match(result.stdout, /::warning::Tidspunktet for siste kjøring er ikke lagret\. Databasen er ikke oppdatert/);
  assertNoSecrets(result.log);
});

test("uten hemmeligheter blir en kjøring i Actions rød, også når workeren startet den", async () => {
  const missing = { SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "" };
  for (const event of ["schedule", "workflow_dispatch"]) {
    const result = await runRemind({}, { ...missing, GITHUB_ACTIONS: "true", GITHUB_EVENT_NAME: event });
    assert.equal(result.code, 1, `${event}: ${result.log}`);
    assert.match(result.stdout, /::error::SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY mangler/);
    assert.equal(result.calls.length, 0);
  }
  // En kjøring lokalt gir bare en advarsel.
  const local = await runRemind({}, missing);
  assert.equal(local.code, 0, local.log);
  assert.match(local.stdout, /::warning::SUPABASE_URL/);
});

test("flere enn 1000 påminnelser deles opp i bolker på høyst 1000 mot queue_reminders", async () => {
  const ids = Array.from({ length: 505 }, (_, i) => `f-${i + 1}`);
  const { routes } = dueFamilies(...ids);
  const result = await runRemind({
    ...routes,
    "rpc/queue_reminders": (body) => {
      const children = body.p_items.filter((x) => x.kind === "child").length;
      const payers = body.p_items.filter((x) => x.kind === "payer").length;
      return [200, { children, payers }];
    },
  });
  assert.equal(result.code, 0, result.log);
  const calls = result.requests.filter((item) => item.name === "rpc/queue_reminders");
  assert.equal(calls.length, 2, "1010 påminnelser deles i to kall");
  assert.equal(calls[0].body.p_items.length, 1000);
  assert.equal(calls[1].body.p_items.length, 10);
  assert.match(result.stdout, /Påminnelser i kø: 505 til barn og 505 om betaling\./);
});
