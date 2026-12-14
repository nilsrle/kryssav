// Påminnelsesjobben mot en falsk Supabase som svarer med feil (FUGL-03). Svarene har oppdiktede verdier som
// ligner på data fra en familie. Loggen er offentlig, så de skal aldri stå i standard ut, standard feil
// eller i en annotasjon (::error:: og ::warning::). Feilkoden og et nyttig hint skal stå der.
// Fra 1.29.0 sender jobben ingen varsler. Den kaller bare tre funksjoner i databasen.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "remind.mjs");
const KEY = "sb_secret_fiktiv_nokkel_123";
const SECRETS = ["Ola Nordmann", "ola@eksempel.no", "hemmelig-verdi-123", "permission denied", "Could not find", KEY];

// routes: funksjon → [status, body]. Det som ikke står der, svarer tomt og ok.
// requests er det jobben spurte etter, i rekkefølge, med metoden.
async function runRemind(routes, extraEnv = {}) {
  const requests = [];
  const server = createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      const name = new URL(req.url, "http://x").pathname.replace(/^\/rest\/v1\//, "");
      requests.push({ method: req.method, name });
      const [status, body] = routes[name] || [204, ""];
      res.writeHead(status, { "content-type": "application/json" });
      res.end(typeof body === "string" ? body : JSON.stringify(body));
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

test("jobben lukker ukene, sletter gamle familier og lagrer tidspunktet, og leser ingen tabeller (1.29.0)", async () => {
  const result = await runRemind({ "rpc/purge_deleted_families": [200, 2] });
  assert.equal(result.code, 0, result.log);
  assert.deepEqual(result.calls, ["rpc/maintain_periods", "rpc/purge_deleted_families", "rpc/reminder_ran"]);
  assert.ok(result.requests.every((item) => item.method === "POST"));
  assert.match(result.stdout, /Slettet for godt: 2 familier\./);
  assert.match(result.stdout, /Ukene er oppdatert\. Appen sender ingen varsler fra 1\.29\.0\./);
  assert.doesNotMatch(result.stdout, /::warning::|::error::/);

  const none = await runRemind({ "rpc/purge_deleted_families": [200, 0] });
  assert.equal(none.code, 0, none.log);
  assert.doesNotMatch(none.stdout, /Slettet for godt/);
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
