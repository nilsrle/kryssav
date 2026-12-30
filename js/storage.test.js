import { weekTasks } from "../scripts/history-fixture.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { achievementHistory, bonusProgress, periodSummaries, addDays, streakInfo, walletFor, wardrobeProgress, approveMission, approvePending, blankState as freshState, counterMission, deleteChore, endGoal, materialize, proposeMission, removeAdult, sendBack, setChildReminder, setGoal, setPause, submitWeek, toggleDuty, toggleInstance, updateFamily, updateSettings, upsertChild, upsertChore } from "./logic.js";
import { EXPORT_FORMAT, exportFamily, payoutsCsv, stateFromTables, tablesFromState } from "./map.js";
import { readFileSync } from "node:fs";
import { sameData, readMembership, childCheck, DB_VERSION, approveCloud, codeLoginError, sendCodeError, verifyCodeError, databaseWarning, explainSaveError, fetchWithTimeout, isNetworkError, hydrate, loadCloud, missingChoreAmount, missingFunction, olderVersion, REMINDER_STALE_HOURS, reminderWarning, outdatedDatabase, planCloudSave, readAllPages, saveCloud, saveLocal, schemaInfo, schemaVersion, selectAll, sendBackCloud, refreshRows, applySaved, loadActiveTables, loadTables, returnedColumns, CLOUD_TABLES, ROW_BATCH, readPendingLogin, resendWait, PENDING_LOGIN_MS, readPairing, PAIRING_KEY, OUTDATED_PAIRING, storageGet, storageSet, storageRemove } from "./storage.js";

// Testene bruker en fast, oppdiktet ukeplan, så datoene i testene ikke avhenger av når de kjøres.
// Prøvemodus starter i dag med én uke om gangen (DEMO-01).
const TEST_PLAN = { anchorDate: "2026-11-27", cycleDays: 14, stayDays: 7 };
const blankState = () => {
  const state = freshState();
  state.children = state.children.map((child) => ({ ...child, ...TEST_PLAN }));
  return state;
};

// En familie i skyen. Alt appen lagrer, hører til den.
function familyState(day = "2026-12-02") {
  return materialize({ ...blankState(), familyId: "f-1", familyName: "Mamma og Nils" }, day);
}

// Sletting går gjennom .in(...), og med familie også .eq("family_id", ...), før .select().
function deleteChain(onDone) {
  const filters = {};
  const chain = {
    in(column, ids) {
      filters[column] = ids;
      return chain;
    },
    eq(column, value) {
      filters[column] = value;
      return chain;
    },
    select: async () => onDone(filters),
  };
  return chain;
}

function fakeClient(onUpsert) {
  return {
    from(table) {
      return {
        delete() {
          return deleteChain((filters) => ({ data: (filters.id || filters.email || []).map((id) => ({ id })), error: null }));
        },
        upsert(rows) {
          return { select: async () => onUpsert(table, rows) };
        },
        update(patch) {
          const filters = {};
          const chain = {
            in(column, ids) {
              filters[column] = ids;
              return chain;
            },
            eq(column, value) {
              filters[column] = value;
              return chain;
            },
            select: async () => onUpsert(table, (filters.id || []).map((id) => ({ id, ...patch }))),
          };
          return chain;
        },
      };
    },
  };
}

test("endret beløp blir med i det som skal skrives til Supabase", () => {
  const before = materialize(blankState(), "2026-12-02");
  const after = structuredClone(before);
  const gang = after.chores.find((item) => item.id === "gang");
  const saved = upsertChore(after, { ...gang, amountKr: 15 });
  assert.equal(saved.ok, true);
  const plan = planCloudSave(before, after);
  // Bare beløpet sendes, ikke hele oppgaven (SAVE-01).
  const chore = plan.chores.patches.find((row) => row.id === "gang");
  const open = before.instances.find((row) => row.choreId === "gang" && row.status === "open");
  const instance = plan.instances.patches.find((row) => row.id === open.id);
  assert.deepEqual(chore.patch, { amount_kr: 15 });
  assert.equal(plan.chores.upserts.length, 0);
  assert.deepEqual(instance.patch, { amount_kr: 15 });
  const same = planCloudSave(before, structuredClone(before)).chores;
  assert.equal(same.upserts.length + same.patches.length, 0);
});

test("avvist skriving og tomt svar blir en synlig feil", async () => {
  const state = familyState();
  const changed = structuredClone(state);
  upsertChore(changed, { ...changed.chores.find((item) => item.id === "bad"), amountKr: 100 });
  await assert.rejects(
    () => saveCloud(fakeClient(() => ({ data: null, error: { code: "42501", message: "new row violates row-level security policy" } })), state, changed),
    /avviste lagringen av chores/,
  );
  await assert.rejects(
    () => saveCloud(fakeClient(() => ({ data: [], error: null })), state, changed),
    /returnerte 0 av /,
  );
  assert.match(explainSaveError({ message: "JWT expired" }, "chores"), /Logg inn på nytt/);
  assert.doesNotMatch(explainSaveError({ message: "permission denied for table chores" }, "chores"), /utløpt/);
});

test("svar med gammelt beløp, tomt svar, null og delvis svar blir avvist", async () => {
  const before = familyState();
  const after = structuredClone(before);
  const gang = after.chores.find((item) => item.id === "gang");
  upsertChore(after, { ...gang, amountKr: 15 });
  const stale = (table, rows) => {
    if (table !== "chores") return { data: rows, error: null };
    return { data: rows.map((row) => ({ ...row, amount_kr: row.id === "gang" ? 70 : row.amount_kr })), error: null };
  };
  await assert.rejects(() => saveCloud(fakeClient(stale), before, after), /Beløpet for gang .*70 kr, ikke 15 kr/);
  const staleWithTitle = (table, rows) => {
    const answer = stale(table, rows);
    if (table === "chores") answer.data = answer.data.map((row) => ({ ...row, title: "Vask og rydd skogangen" }));
    return answer;
  };
  await assert.rejects(() => saveCloud(fakeClient(staleWithTitle), before, after), /Beløpet for Vask og rydd skogangen/);
  await assert.rejects(
    () => saveCloud(fakeClient(() => ({ data: [], error: null })), before, after),
    /returnerte 0 av /,
  );
  const zero = structuredClone(before);
  upsertChore(zero, { ...zero.chores.find((item) => item.id === "gang"), amountKr: 0 });
  const asNull = (table, rows) => {
    if (table !== "chores") return { data: rows, error: null };
    return { data: rows.map((row) => ({ ...row, amount_kr: row.id === "gang" ? null : row.amount_kr })), error: null };
  };
  await assert.rejects(() => saveCloud(fakeClient(asNull), before, zero), /tomt beløp/);
  const partial = (table, rows) => ({ data: table === "chores" ? rows.slice(0, 1) : rows, error: null });
  const both = structuredClone(before);
  upsertChore(both, { ...both.chores.find((item) => item.id === "gang"), amountKr: 15 });
  upsertChore(both, { ...both.chores.find((item) => item.id === "bad"), amountKr: 15 });
  await assert.rejects(() => saveCloud(fakeClient(partial), before, both), /returnerte 1 av /);
});

test("endring på et frosset øyeblikksbilde sendes, samme objekt gjør ikke det", () => {
  const state = materialize(blankState(), "2026-12-02");
  const before = structuredClone(state);
  const gang = state.chores.find((item) => item.id === "gang");
  gang.amountKr = 15;
  assert.equal(planCloudSave(before, state).chores.patches.find((row) => row.id === "gang").patch.amount_kr, 15);
  assert.equal(planCloudSave(state, state).chores.patches.find((row) => row.id === "gang"), undefined);
  assert.equal(missingChoreAmount(before, state, gang), null);
  assert.equal(missingChoreAmount(state, state, gang), null);
  const wanted = { ...before.chores.find((item) => item.id === "gang"), amountKr: 15 };
  assert.equal(missingChoreAmount(before, before, wanted).title, "Vask og rydd skogangen");
});

test("godkjenningen sendes samlet til approve_week med oppgavene forelderen så", async () => {
  const state = familyState("2026-12-15");
  const period = state.periods["fugl_2026-12-11"];
  for (const instance of state.instances.filter((item) => item.periodId === period.id).slice(0, 2)) {
    toggleInstance(state, instance.id);
  }
  assert.equal(submitWeek(state, period.id, "2026-12-15").ok, true);
  const result = approvePending(state, period.id, "2026-12-15", "2026-12-15T18:00:00Z", " Takk! ");
  const calls = [];
  const client = {
    rpc(name, args) {
      calls.push({ name, args });
      return Promise.resolve({ data: null, error: null });
    },
  };
  const ids = result.instances.map((item) => item.id);
  assert.deepEqual(await approveCloud(client, result.payout, ids), { error: null });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, "approve_week");
  assert.deepEqual(calls[0].args.p_ids, ids);
  assert.equal(calls[0].args.p_payout.period_id, period.id);
  assert.equal(calls[0].args.p_payout.chore_kr, result.payout.choreKr);
  assert.equal(calls[0].args.p_payout.bonus_kr, result.payout.bonusKr);
  assert.equal(calls[0].args.p_payout.amount_kr, result.payout.amountKr);
  assert.equal(calls[0].args.p_payout.thanks, "Takk!");

  const refused = { code: "P0001", message: "uken er endret siden du åpnet den. Se over og godkjenn på nytt" };
  const failing = { rpc: () => Promise.resolve({ data: null, error: refused }) };
  assert.deepEqual(await approveCloud(failing, result.payout, ids), { error: refused });
  assert.equal(missingFunction(refused), false);
  assert.equal(missingFunction({ code: "PGRST202", message: "Could not find the function public.approve_week(p_ids, p_payout) in the schema cache" }), true);
});

test("tilbakesendingen sendes samlet til send_back, ikke som vanlig lagring (FUGL-02)", async () => {
  const state = familyState("2026-12-15");
  const period = state.periods["fugl_2026-12-11"];
  for (const instance of state.instances.filter((item) => item.periodId === period.id).slice(0, 2)) {
    toggleInstance(state, instance.id);
  }
  assert.equal(submitWeek(state, period.id, "2026-12-15").ok, true);
  const before = structuredClone(state);
  const result = sendBack(state, period.id, [state.instances.find((item) => item.periodId === period.id && item.status === "pending").id], "  Gjør det på nytt ", "2026-12-15");
  assert.equal(result.ok, true);
  const calls = [];
  const client = {
    rpc(name, args) {
      calls.push({ name, args });
      return Promise.resolve({ data: { missed: false }, error: null });
    },
    from() {
      throw new Error("Tilbakesendingen skal ikke skrive i tabellene direkte");
    },
  };
  const ids = result.instances.map((item) => item.id);
  assert.deepEqual(await sendBackCloud(client, period.id, ids, result.note), { data: { missed: false }, error: null });
  assert.deepEqual(calls, [{ name: "send_back", args: { p_period: period.id, p_ids: ids, p_note: "Gjør det på nytt" } }]);
  // Den vanlige lagringen ville sendt det samme som endringer i tabellene. Den brukes ikke for tilbakesending.
  assert.ok(planCloudSave(before, state).instances.patches.some((item) => ids.includes(item.id)));

  const refused = { code: "P0001", message: "uken er endret siden du åpnet den. Se over og prøv på nytt" };
  const failing = { rpc: () => Promise.resolve({ data: null, error: refused }) };
  assert.deepEqual(await sendBackCloud(failing, period.id, ids, result.note), { data: null, error: refused });
  assert.equal(missingFunction({ code: "PGRST202", message: "Could not find the function public.send_back(p_ids, p_note, p_period) in the schema cache" }), true);
});

test("foreldrekonto følger foreldreraden ved lagring og endrer ingen tilganger", () => {
  const state = { ...blankState(), familyId: "f-1", familyName: "Familie" };
  const before = structuredClone(state);
  const accountRef = "email:forelder@example.no";
  assert.equal(updateFamily(state, { adults: [{ id: "nils", accountRef }] }).ok, true);
  assert.equal(updateFamily(state, { name: "Nytt familienavn" }).ok, true);
  const after = tablesFromState(state);
  assert.equal(stateFromTables({ ...after, family: after.settings }).adults.find((adult) => adult.id === "nils").accountRef, accountRef);
  const plan = planCloudSave(before, state);
  assert.equal(plan.adults.patches[0].patch.account_ref, accountRef);
  assert.deepEqual(plan.emails, { upserts: [], patches: [], remove: [] });
  assert.equal(updateFamily(state, { adults: [{ id: "mor", accountRef }] }).ok, false);
  assert.equal(updateFamily(state, { adults: [{ id: "nils", accountRef: "" }] }).ok, true);
  assert.equal(tablesFromState(state).adults.find((adult) => adult.id === "nils").account_ref, null);
});

test("versjonen i databasen er den samme som appen trenger, og en eldre gir beskjed", async () => {
  const schema = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");
  const set = schema.match(/insert into public\.schema_version \(id, version\)\s+values \(true, '([^']+)'/);
  assert.ok(set, "schema.sql setter versjonen");
  assert.equal(set[1], DB_VERSION);

  assert.equal(olderVersion("1.6.1", "1.7.0"), true);
  assert.equal(olderVersion("1.7.0", "1.7.0"), false);
  assert.equal(olderVersion("1.10.0", "1.7.0"), false);
  assert.equal(olderVersion("2.0", "1.7.0"), false);
  assert.equal(databaseWarning(DB_VERSION), "");
  assert.equal(databaseWarning("1.76.1"), "");
  assert.equal(databaseWarning(null), "");
  assert.match(databaseWarning("1.59.0"), /trenger 1\.76\.0/);
  assert.match(databaseWarning("1.33.1"), /på versjon 1\.33\.1.*trenger 1\.76\.0.*schema\.sql/);
  assert.match(databaseWarning("1.33.0"), /på versjon 1\.33\.0.*trenger 1\.76\.0.*schema\.sql/);
  assert.match(databaseWarning("1.32.0"), /på versjon 1\.32\.0.*trenger 1\.76\.0.*schema\.sql/);
  assert.match(databaseWarning("1.6.1"), /på versjon 1\.6\.1.*trenger 1\.76\.0/);
  assert.match(databaseWarning(""), /eldre enn 1\.7\.0/);

  const answer = (result) => ({ from: () => ({ select: () => ({ limit: async () => result }) }) });
  assert.equal(await schemaVersion(answer({ data: [{ version: "1.7.0" }], error: null })), "1.7.0");
  assert.equal(await schemaVersion(answer({ data: null, error: { code: "PGRST205", message: "Could not find the table 'public.schema_version' in the schema cache" } })), "");
  assert.equal(await schemaVersion(answer({ data: null, error: { message: "Failed to fetch" } })), null);

  // Fra 1.29.0 leser appen ikke notify lenger. En eldre database som har kolonnen, gir ingen beskjed om den.
  assert.deepEqual(await schemaInfo(answer({ data: [{ version: "1.25.0", notify: false }], error: null })), { version: "1.25.0", reminderRanAt: null });
  assert.deepEqual(await schemaInfo(answer({ data: [{ version: "1.8.0" }], error: null })), { version: "1.8.0", reminderRanAt: null });
  assert.deepEqual(await schemaInfo(answer({ data: null, error: { message: "Failed to fetch" } })), { version: null, reminderRanAt: null });
  assert.deepEqual(
    await schemaInfo(answer({ data: [{ version: "1.29.0", reminder_ran_at: "2026-12-05T13:08:00+00:00" }], error: null })),
    { version: "1.29.0", reminderRanAt: "2026-12-05T13:08:00+00:00" },
  );
});

test("foreldrene får beskjed når påminnelsen ikke har kjørt på tre timer (OPS-03)", () => {
  const now = new Date("2026-12-05T18:00:00Z");
  const hoursAgo = (hours) => new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();
  assert.equal(REMINDER_STALE_HOURS, 3);
  assert.equal(reminderWarning({ reminderRanAt: hoursAgo(0.5) }, now), "");
  assert.equal(reminderWarning({ reminderRanAt: hoursAgo(3) }, now), "", "Akkurat tre timer er ikke for gammelt");
  assert.equal(
    reminderWarning({ reminderRanAt: "2026-12-05T13:08:00Z" }, now),
    "Påminnelsen har ikke kjørt siden 5. desember kl. 14.08. Påminnelser sendes ikke før den kjører igjen. Uker som er over, lukkes ikke før den kjører igjen eller barnet åpner appen.",
  );
  // En database som ikke vet det ennå (eldre enn 1.14.0, eller påminnelsen har aldri kjørt), gir ingen beskjed.
  assert.equal(reminderWarning({ reminderRanAt: null }, now), "");
  assert.equal(reminderWarning({ version: "1.13.0" }, now), "");
  assert.equal(reminderWarning(null, now), "");
  assert.equal(reminderWarning({ reminderRanAt: "tull" }, now), "");
});

test("nedlastingen har familiens tabeller, og CSV-en kan ikke bli formler i et regneark", () => {
  const state = familyState("2026-12-15");
  const period = state.periods["fugl_2026-12-11"];
  const week = state.instances.filter((item) => item.periodId === period.id);
  toggleInstance(state, week[0].id);
  submitWeek(state, period.id, "2026-12-15");
  approvePending(state, period.id, "2026-12-15", "2026-12-15T22:30:00Z", `=1+1; "hei"`);

  const data = exportFamily(state, "2026-12-16T08:00:00Z");
  assert.equal(data.format, EXPORT_FORMAT);
  assert.equal(data.version, 1);
  assert.equal(data.familyId, "f-1");
  assert.equal(data.tables.payouts.length, 1);
  for (const name of ["children", "chores", "periods", "instances", "payouts"]) {
    assert.ok(data.tables[name].every((row) => row.family_id === "f-1"), name);
  }
  // Det som lastes ned, kan leses inn igjen som samme familie.
  assert.equal(stateFromTables(JSON.parse(JSON.stringify(data.tables))).payouts[0].amountKr, state.payouts[0].amountKr);

  const csv = payoutsCsv(state);
  assert.ok(csv.startsWith("﻿Godkjent;Barn;Uke fra;Uke til;Beløp;"));
  const [, row] = csv.trim().split("\r\n");
  const cells = row.split(";");
  // 22:30 UTC er 23:30 i Oslo samme dag.
  assert.equal(cells[0], "2026-12-15");
  assert.equal(cells[1], "Fugl");
  assert.equal(cells[2], "2026-12-11");
  assert.equal(cells[4], String(state.payouts[0].amountKr));
  assert.equal(cells[7], "nei");
  assert.ok(row.endsWith(`"'=1+1; ""hei"""`), row);
});

function clientWithDeletes({ left = [], role = "parent", writes = [] } = {}) {
  return {
    rpc(name, args) {
      assert.equal(name, "family_role");
      assert.deepEqual(args, { f: "f-1" });
      return Promise.resolve({ data: role, error: null });
    },
    from(table) {
      const api = {
        select() {
          return {
            in() {
              return { eq: async (column, value) => {
                assert.deepEqual([column, value], ["family_id", "f-1"]);
                return { data: left.map((id) => ({ id })), error: null };
              } };
            },
          };
        },
        delete() {
          return deleteChain((filters) => {
            writes.push({ table, op: "delete", ids: filters.id || filters.email, family: filters.family_id });
            return { data: [], error: null };
          });
        },
        upsert(rows, options) {
          writes.push({ table, op: "upsert", ids: rows.map((row) => row.id), families: rows.map((row) => row.family_id), onConflict: options?.onConflict });
          return { select: async () => ({ data: rows, error: null }) };
        },
        update(row) {
          const filters = {};
          let where = null;
          const chain = {
            in(column, ids) {
              filters[column] = ids;
              return chain;
            },
            eq(column, value) {
              filters[column] = value;
              where = where || [column, value];
              return chain;
            },
            select: async () => {
              const ids = Array.isArray(filters.id) ? filters.id : [filters.id];
              writes.push({ table, op: "update", row, where, ids, family: filters.family_id });
              return { data: Array.isArray(filters.id) ? ids.map((id) => ({ id, ...row })) : [row], error: null };
            },
          };
          return chain;
        },
      };
      return api;
    },
  };
}

test("saveCloud skriver det nye beløpet, og en sletting som alt er borte er grei", async () => {
  const before = familyState();
  const after = structuredClone(before);
  upsertChore(after, { ...after.chores.find((item) => item.id === "gang"), amountKr: 15 });
  deleteChore(after, "middag");
  const writes = [];
  await saveCloud(clientWithDeletes({ writes }), before, after);
  const gang = writes.find((item) => item.table === "chores" && item.op === "update");
  assert.deepEqual(gang.ids, ["gang"]);
  assert.deepEqual(gang.row, { amount_kr: 15 });
  assert.equal(gang.family, "f-1");
  assert.ok(writes.some((item) => item.table === "chores" && item.op === "delete" && item.ids.includes("middag") && item.family === "f-1"));
});

test("familien følger med i alt som lagres, og innstillingene lagres i familiens rad", async () => {
  const before = familyState();
  const after = structuredClone(before);
  after.settings.reminderHour = 20;
  after.allowedEmails.push({ email: "mor@test.no", role: "parent", displayName: "Mor", childId: null });
  const writes = [];
  await saveCloud(clientWithDeletes({ writes }), before, after);
  const emails = writes.find((item) => item.table === "allowed_emails");
  assert.equal(emails.onConflict, "family_id,email");
  assert.deepEqual(emails.families, ["f-1"]);
  const family = writes.find((item) => item.table === "families");
  assert.equal(family.op, "update");
  assert.deepEqual(family.where, ["id", "f-1"]);
  assert.equal(family.row.reminder_hour, 20);
  assert.equal(family.row.id, undefined);
  assert.ok(!writes.some((item) => item.table === "settings"));

  const tables = tablesFromState(after);
  for (const name of ["children", "chores", "periods", "instances", "emails"]) {
    assert.ok(tables[name].length && tables[name].every((row) => row.family_id === "f-1"), name);
  }
  assert.equal(tables.settings.id, "f-1");
  // Prøvemodus har ingen familie, og da sendes ikke feltet.
  assert.equal(tablesFromState(materialize(blankState(), "2026-12-02")).chores[0].family_id, undefined);
});

test("uten familie, eller med en annen familie enn før, lagres ingenting", async () => {
  const writes = [];
  const local = materialize(blankState(), "2026-12-02");
  await assert.rejects(() => saveCloud(clientWithDeletes({ writes }), local, structuredClone(local)), /schema\.sql/);
  const before = familyState();
  const other = { ...structuredClone(before), familyId: "f-2" };
  await assert.rejects(() => saveCloud(clientWithDeletes({ writes }), before, other), /Familien ble byttet/);
  assert.deepEqual(writes, []);
});

test("loadCloud leser bare familien som er åpen", async () => {
  const filters = [];
  const client = {
    from(table) {
      const query = {
        select: () => query,
        order: () => query,
        eq(column, value) {
          filters.push({ table, column, value });
          return query;
        },
        maybeSingle: async () => ({ data: { id: "f-1", name: "Mamma og Nils", reminder_weekday: 3, reminder_hour: 19, auto_submit: true }, error: null }),
        range: async () => (table === "adults"
          ? { data: [{ family_id: "f-1", id: "mor", name: "Mamma", ntfy_topic: "m", position: 1 }, { family_id: "f-1", id: "nils", name: "Nils", position: 0 }], error: null, count: 2 }
          : { data: [], error: null, count: 0 }),
      };
      return query;
    },
  };
  const state = await loadCloud(client, "f-1");
  assert.equal(state.familyId, "f-1");
  assert.equal(state.familyName, "Mamma og Nils");
  assert.equal(state.settings.reminderHour, 19);
  assert.equal(state.settings.autoSubmit, true);
  // En database som ennå ikke har kjørt 1.29.0, har fortsatt ntfy_topic. Appen tar den ikke med (1.29.0).
  assert.deepEqual(state.adults.map((adult) => [adult.id, adult.name]), [["nils", "Nils"], ["mor", "Mamma"]]);
  assert.ok(state.adults.every((adult) => !("ntfyTopic" in adult)));
  assert.deepEqual(filters.find((item) => item.table === "families"), { table: "families", column: "id", value: "f-1" });
  for (const table of ["adults", "children", "chores", "duties", "periods", "chore_instances", "payouts", "duty_checks", "reminder_log", "allowed_emails", "missions", "goals"]) {
    assert.deepEqual(filters.find((item) => item.table === table), { table, column: "family_id", value: "f-1" }, table);
  }
  await assert.rejects(() => loadCloud(client, null), /schema\.sql/);
});

test("sletting som databasen bare filtrerer bort, blir en feil", async () => {
  const before = familyState();
  const after = structuredClone(before);
  deleteChore(after, "middag");
  await assert.rejects(
    () => saveCloud(clientWithDeletes({ left: ["middag"] }), before, after),
    /avviste slettingen i chores/,
  );
});

test("barn, felles oppgaver og plikter kommer likt tilbake fra databasen", () => {
  const state = blankState();
  upsertChild(state, { id: "ola", name: "Ola", ...TEST_PLAN, bonusAmount: 20 });
  const shared = upsertChore(state, { title: "Tøm søppel", amountKr: 30, childId: null, icon: "🗑️" }).chore;
  materialize(state, "2026-12-02");
  toggleInstance(state, state.instances.find((item) => item.childId === "ola" && item.choreId === shared.id).id, "2026-12-02");
  toggleDuty(state, "seng", "2026-12-02", "ola");
  state.reminderLog.push("ola|2026-12-01");
  const tables = tablesFromState(state);
  assert.equal(tables.children.length, 2);
  assert.equal(tables.chores.find((row) => row.id === shared.id).child_id, null);
  assert.equal(tables.chores.find((row) => row.id === "bad").child_id, "fugl");
  assert.equal(tables.chores.find((row) => row.id === shared.id).icon, "🗑️");
  assert.equal(tables.chores.find((row) => row.id === "bad").icon, null);
  assert.equal(tables.periods.find((row) => row.id === "ola_2026-11-27").child_id, "ola");
  const taken = tables.instances.find((row) => row.child_id === "fugl" && row.chore_id === shared.id);
  assert.equal(taken.status, "taken");
  assert.equal(taken.taken_by, "ola");
  assert.equal(taken.shared, true);
  assert.deepEqual(tables.dutyChecks, [{ id: "seng|ola|2026-12-02", duty_id: "seng", child_id: "ola", day: "2026-12-02", done: true }]);
  assert.deepEqual(tables.reminders, [{ child_id: "ola", day: "2026-12-01" }]);
  assert.deepEqual(Object.keys(tables.settings).sort(), ["auto_submit", "id", "name", "reminder_hour", "reminder_weekday"]);
  assert.deepEqual(tables.adults.map((row) => row.id), ["nils", "mor"]);
  const back = stateFromTables({ ...tables, emails: tables.emails });
  assert.deepEqual(back.children, state.children);
  assert.deepEqual(back.chores, state.chores);
  assert.deepEqual(back.dutyChecks, state.dutyChecks);
  assert.deepEqual(back.reminderLog, state.reminderLog);
  assert.deepEqual(back.instances, state.instances);
  assert.deepEqual(planCloudSave(state, back).instances.upserts, []);
});

test("nye barn lagres før oppgavene som hører til dem", async () => {
  const before = familyState();
  const after = structuredClone(before);
  upsertChild(after, { id: "ola", name: "Ola", ...TEST_PLAN });
  upsertChore(after, { title: "Rydd rommet", amountKr: 30, childId: "ola" });
  const writes = [];
  await saveCloud(clientWithDeletes({ writes }), before, after);
  const order = writes.filter((item) => item.op === "upsert").map((item) => item.table);
  assert.ok(order.indexOf("children") < order.indexOf("chores"));
});

test("godkjenning lagrer utbetalingen før uken og oppgavene", async () => {
  const before = familyState();
  const period = Object.values(before.periods).find((item) => item.childId === "fugl");
  // Tre godkjente gir bonus, så uken endres også.
  for (const item of before.instances.filter((row) => row.periodId === period.id).slice(0, 3)) {
    toggleInstance(before, item.id, "2026-12-02");
  }
  submitWeek(before, period.id, "2026-12-02");
  const after = structuredClone(before);
  approvePending(after, period.id, "2026-12-02", "2026-12-02T18:00:00Z");
  const writes = [];
  await saveCloud(clientWithDeletes({ writes }), before, after);
  const order = writes.map((item) => item.table);
  assert.ok(order.includes("payouts"));
  assert.ok(order.includes("periods"));
  assert.ok(order.indexOf("payouts") < order.indexOf("periods"));
  assert.ok(order.indexOf("payouts") < order.indexOf("chore_instances"));
});

test("forelderen sender bare det som er endret på uker og oppgaver, så barnets avhuking blir stående", async () => {
  const before = familyState();
  const after = structuredClone(before);
  const gang = after.chores.find((item) => item.id === "gang");
  upsertChore(after, { ...gang, title: "Rydd gangen", amountKr: 25 });
  const writes = [];
  await saveCloud(clientWithDeletes({ writes }), before, after);
  const open = before.instances.filter((row) => row.choreId === "gang" && row.status === "open").map((row) => row.id);
  const sent = writes.filter((item) => item.table === "chore_instances");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].op, "update");
  assert.deepEqual(sent[0].row, { title: "Rydd gangen", amount_kr: 25 });
  assert.deepEqual(sent[0].ids.slice().sort(), open.slice().sort());
  assert.equal(sent[0].family, "f-1");
  assert.ok(!("checked" in sent[0].row) && !("criteria_done" in sent[0].row) && !("status" in sent[0].row));

  // Ulike endringer gir én oppdatering hver. En uke som stenges, sender bare det som er endret.
  const later = structuredClone(after);
  const [first, second] = later.instances.filter((row) => row.choreId === "gang" && row.status === "open");
  first.reviewNote = "Husk skoene";
  if (second) second.reviewNote = "Husk jakkene";
  materialize(later, "2027-02-01");
  const more = [];
  await saveCloud(clientWithDeletes({ writes: more }), after, later);
  const updates = more.filter((item) => item.table === "chore_instances" && item.op === "update");
  assert.ok(updates.some((item) => item.row.review_note === "Husk skoene" && item.ids.length === 1));
  const weeks = more.filter((item) => item.table === "periods");
  assert.ok(weeks.length && weeks.every((item) => item.op === "update" && !("picks" in item.row) && !("child_id" in item.row)));
});

test("en ny uke og et nytt barn sendes hele", () => {
  const before = familyState();
  const after = structuredClone(before);
  upsertChild(after, { id: "ola", name: "Ola", ...TEST_PLAN });
  upsertChore(after, { title: "Rydd rommet", amountKr: 30, childId: "ola" });
  materialize(after, "2026-12-02");
  const plan = planCloudSave(before, after);
  const fresh = plan.periods.upserts.filter((row) => row.child_id === "ola");
  assert.ok(fresh.length);
  assert.ok(fresh.every((row) => row.id && row.start_date && row.family_id === "f-1"));
  assert.ok(plan.instances.upserts.some((row) => row.child_id === "ola" && row.status));
  assert.ok(!plan.periods.patches.some((item) => item.id.startsWith("ola_")));
});

test("gammel lagring på telefonen lastes som Fugls", () => {
  const state = hydrate({
    settings: { anchorDate: "2026-11-27", cycleDays: 14, stayDays: 7, bonusAmount: 60, ntfyFugl: "f" },
    chores: [{ id: "bad", title: "Bad", amountKr: 80, position: 0 }],
    periods: { "2026-11-27": { id: "2026-11-27", start: "2026-11-27", end: "2026-12-04", index: 0 } },
    instances: [{ id: "i-2026-11-27-bad", periodId: "2026-11-27", originPeriodId: "2026-11-27", choreId: "bad", title: "Bad", amountKr: 80, status: "open" }],
    payouts: [],
    dutyChecks: { "2026-12-01": { seng: true } },
  });
  assert.equal(state.children[0].id, "fugl");
  assert.equal(state.children[0].bonusAmount, 60);
  assert.ok(!("ntfyTopic" in state.children[0]), "ntfy er fjernet fra 1.29.0");
  assert.equal(state.chores[0].childId, "fugl");
  assert.ok(state.periods["fugl_2026-11-27"]);
  assert.equal(state.instances[0].periodId, "fugl_2026-11-27");
  assert.equal(state.instances[0].childId, "fugl");
  assert.deepEqual(state.dutyChecks, { fugl: { "2026-12-01": { seng: true } } });
  materialize(state, "2026-12-02");
  assert.equal(state.instances.filter((item) => item.periodId === "fugl_2026-11-27").length, 1);
});

test("manglende tabell eller kolonne betyr at schema.sql ikke er kjørt", () => {
  assert.equal(outdatedDatabase({ code: "42P01", message: 'relation "public.children" does not exist' }), true);
  assert.equal(outdatedDatabase({ code: "PGRST205", message: "Could not find the table 'public.children' in the schema cache" }), true);
  assert.equal(outdatedDatabase({ code: "42703", message: "column chores.child_id does not exist" }), true);
  assert.equal(outdatedDatabase({ code: "42703", message: "column chore_instances.mission_id does not exist" }), true);
  assert.equal(outdatedDatabase({ code: "42703", message: "column chores.family_id does not exist" }), true);
  assert.equal(outdatedDatabase({ code: "PGRST202", message: "Could not find the function public.family_role(f) in the schema cache" }), true);
  assert.equal(outdatedDatabase({ code: "42501", message: "permission denied for table chores" }), false);
});

const idea = { title: "Fikse knotten", problem: "Den faller av.", solution: "Skru den fast.", priceKr: 40 };

test("egne oppdrag kommer likt tilbake fra databasen og fra telefonen", () => {
  const state = materialize(blankState(), "2026-12-02");
  const placed = proposeMission(state, "fugl", idea, "2026-12-02T10:00:00Z").mission;
  approveMission(state, placed.id, "2026-12-02", "2026-12-02T11:00:00Z");
  const offered = proposeMission(state, "fugl", { ...idea, title: "Vaske bilen" }, "2026-12-02T12:00:00Z").mission;
  counterMission(state, offered.id, 25, "Halve bilen.", "2026-12-02T13:00:00Z");
  const tables = tablesFromState(state);
  const row = tables.missions.find((item) => item.id === placed.id);
  assert.equal(row.child_id, "fugl");
  assert.equal(row.price_kr, 40);
  assert.equal(row.amount_kr, 40);
  assert.equal(row.instance_id, `i-fugl_2026-11-27-${placed.id}`);
  assert.equal(tables.instances.find((item) => item.id === row.instance_id).mission_id, placed.id);
  const back = stateFromTables(tables);
  assert.deepEqual(back.missions, state.missions);
  assert.deepEqual(back.instances, state.instances);
  assert.deepEqual(planCloudSave(state, back).missions.upserts, []);
  const phone = hydrate(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(phone.missions, state.missions);
  assert.deepEqual(phone.instances, state.instances);
});

test("sparemål kommer likt tilbake fra databasen og fra telefonen, og forelderen skriver dem aldri", async () => {
  const state = familyState();
  setGoal(state, "fugl", { title: "Sykkel", targetKr: 500, startKr: 150 }, "2026-12-01T10:00:00Z");
  endGoal(state, "fugl", "2026-12-02T10:00:00Z");
  setGoal(state, "fugl", { title: "Fotball", targetKr: 300 }, "2026-12-02T11:00:00Z");
  const tables = tablesFromState(state);
  assert.deepEqual(tables.goals.map((row) => [row.title, row.target_kr, row.start_kr, row.family_id, row.ended_at]),
    [["Sykkel", 500, 150, "f-1", "2026-12-02T10:00:00Z"], ["Fotball", 300, 0, "f-1", null]]);
  assert.deepEqual(stateFromTables(tables).goals, state.goals);
  assert.deepEqual(hydrate(JSON.parse(JSON.stringify(state))).goals, state.goals);
  assert.deepEqual(hydrate({}).goals, []);
  assert.ok(exportFamily(state, "2026-12-05T10:00:00Z").tables.goals.length === 2);
  // Barnet lager målene med child_action. Lagringen til forelderen tar dem ikke med.
  assert.equal("goals" in planCloudSave(null, state), false);
  const writes = [];
  await saveCloud(clientWithDeletes({ writes }), familyState(), state);
  assert.ok(!writes.some((write) => write.table === "goals"));
});

test("mangler tabellen for sparemål, lastes resten av familien likevel", async () => {
  const client = {
    from(table) {
      const query = {
        select: () => query,
        order: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: { id: "f-1", name: "Familie" }, error: null }),
        range: async () => (table === "goals"
          ? { data: null, error: { code: "PGRST205", message: "Could not find the table 'public.goals' in the schema cache" }, count: null }
          : { data: [], error: null, count: 0 }),
      };
      return query;
    },
  };
  const state = await loadCloud(client, "f-1");
  assert.deepEqual(state.goals, []);
  assert.equal(state.familyName, "Familie");
});

test("et oppdrag lagres før oppgaven som peker på det", async () => {
  const before = familyState();
  const after = structuredClone(before);
  const mission = proposeMission(after, "fugl", idea).mission;
  approveMission(after, mission.id, "2026-12-02");
  const writes = [];
  await saveCloud(clientWithDeletes({ writes }), before, after);
  const order = writes.filter((item) => item.op === "upsert").map((item) => item.table);
  assert.ok(order.includes("missions"));
  assert.ok(order.indexOf("missions") < order.indexOf("chore_instances"));
});

// Supabase gir høyst max_rows rader per svar. Her er grensen 3, lavere enn sidestørrelsen.
function pagedClient(rows, maxRows, calls = []) {
  return {
    from(table) {
      const query = {
        orders: [],
        select(_columns, options) {
          query.count = options?.count;
          return query;
        },
        order(column) {
          query.orders.push(column);
          return query;
        },
        async range(from, to) {
          calls.push({ table, from, to, orders: [...query.orders] });
          const sorted = rows.slice().sort((a, b) => a.id.localeCompare(b.id));
          const data = sorted.slice(from, Math.min(to + 1, from + maxRows));
          return { data, error: null, count: query.count === "exact" ? rows.length : null };
        },
      };
      return query;
    },
  };
}

test("lesingen henter alle radene selv om databasen gir færre per svar", async () => {
  const rows = Array.from({ length: 8 }, (_, index) => ({ id: `r${index}` }));
  const calls = [];
  const result = await selectAll(pagedClient(rows, 3, calls), "chore_instances", ["id"]);
  assert.equal(result.error, null);
  assert.deepEqual(result.data.map((row) => row.id), rows.map((row) => row.id));
  assert.deepEqual(calls.map((call) => call.from), [0, 3, 6]);
  assert.ok(calls.every((call) => call.orders.join() === "id"));
});

test("lesingen stopper når siden er tom eller totalen mangler", async () => {
  let asked = 0;
  const rows = await readAllPages(async () => {
    asked += 1;
    return { rows: [{ id: "a" }], total: null };
  });
  assert.equal(asked, 1);
  assert.equal(rows.length, 1);
  asked = 0;
  await readAllPages(async () => {
    asked += 1;
    return { rows: [], total: 10 };
  });
  assert.equal(asked, 1);
});

test("en feil under lesingen kommer frem", async () => {
  const client = {
    from() {
      const query = { select: () => query, order: () => query, range: async () => ({ data: null, error: { message: "nei" }, count: null }) };
      return query;
    },
  };
  const result = await selectAll(client, "chores", ["id"]);
  assert.equal(result.data, null);
  assert.equal(result.error.message, "nei");
});

test("de voksne lagres i familien, og gamle emner på telefonen tas ikke med", async () => {
  const before = familyState();
  const after = structuredClone(before);
  assert.equal(updateFamily(after, { name: "Familien Berg", adults: [{ id: "nils", name: "Nils B." }] }).ok, true);
  after.adults.push({ id: "bestemor", name: "Bestemor", position: 2, accountRef: "email:bestemor@example.com" });
  const writes = [];
  await saveCloud(clientWithDeletes({ writes }), before, after);
  // Den nye voksne sendes hele. For Nils sendes bare navnet (SAVE-01).
  const adults = writes.find((item) => item.table === "adults" && item.op === "upsert");
  assert.equal(adults.onConflict, "family_id,id");
  assert.equal(adults.ids.length, 1);
  assert.ok(adults.families.every((family) => family === "f-1"));
  const nils = writes.find((item) => item.table === "adults" && item.op === "update");
  assert.deepEqual(nils.ids, ["nils"]);
  assert.deepEqual(nils.row, { name: "Nils B." });
  assert.equal(nils.family, "f-1");
  assert.equal(writes.find((item) => item.table === "families").row.name, "Familien Berg");

  const removed = structuredClone(after);
  const extra = removed.adults.find((adult) => adult.name === "Bestemor");
  assert.equal(removeAdult(removed, extra.id).ok, true);
  const gone = [];
  await saveCloud(clientWithDeletes({ writes: gone }), after, removed);
  assert.deepEqual(gone.find((item) => item.table === "adults" && item.op === "delete"), { table: "adults", op: "delete", ids: [extra.id], family: "f-1" });

  const phone = hydrate({ settings: { reminderWeekday: 2, reminderHour: 18, ntfyNils: "n", ntfyMor: "m" }, familyName: "" });
  assert.deepEqual(phone.adults.map((adult) => [adult.id, adult.name]), [["nils", "Nils"], ["mor", "Mamma"]]);
  assert.ok(phone.adults.every((adult) => !("ntfyTopic" in adult)));
  assert.ok(!("ntfyNils" in phone.settings) && !("ntfyMor" in phone.settings));
  assert.equal(phone.familyName, "Mamma og Nils");
  const saved = hydrate(JSON.parse(JSON.stringify(after)));
  assert.deepEqual(saved.adults, after.adults);
  assert.equal(saved.familyName, "Familien Berg");
});

test("e-postkoden sier hvorfor den ikke ble sendt (OPS-04)", () => {
  // Uten egen SMTP sender Supabase bare til medlemmer av teamet.
  assert.match(sendCodeError({ status: 400, code: "email_address_not_authorized", message: "Email address not authorized" }), /kan ikke sendes til denne adressen.*Google.*kode/);
  assert.match(sendCodeError({ status: 429, code: "over_email_send_rate_limit", message: "email rate limit exceeded" }), /for mange koder den siste timen/);
  assert.match(sendCodeError({ status: 429, code: "over_request_rate_limit", message: "For security purposes, you can only request this after 52 seconds." }), /Vent et minutt/);
  assert.match(sendCodeError({ status: 429, message: "Too Many Requests" }), /Vent et minutt/);
  assert.match(sendCodeError({ code: "otp_disabled", message: "Signups not allowed for otp" }), /kan ikke logge inn med e-postkode/);
  assert.match(sendCodeError({ code: "email_address_invalid", message: "Email address is invalid" }), /ser ikke riktig ut/);
  assert.match(sendCodeError({ code: "captcha_failed", message: "captcha protection: request disallowed" }), /CAPTCHA/);
  assert.match(sendCodeError({ name: "AuthRetryableFetchError", message: "Failed to fetch" }), /Fikk ikke kontakt/);
  assert.match(sendCodeError(null), /Kunne ikke sende koden.*Google/);
  // E-postadressen og svaret fra Supabase står aldri i feilen.
  assert.ok(!sendCodeError({ message: "Email address ola@eksempel.no is invalid", code: "email_address_invalid" }).includes("ola@"));

  assert.match(verifyCodeError({ code: "otp_expired", message: "Token has expired or is invalid" }), /Koden stemte ikke/);
  assert.match(verifyCodeError({ status: 429, message: "Too Many Requests" }), /For mange forsøk/);
  assert.match(verifyCodeError({ message: "Failed to fetch" }), /Fikk ikke kontakt/);
});

test("innlogging med kode sier hva som må slås på i Supabase", () => {
  assert.match(codeLoginError({ code: "anonymous_provider_disabled", message: "Anonymous sign-ins are disabled" }), /ikke slått på.*Anonymous Sign-Ins/);
  assert.match(codeLoginError({ message: "captcha verification process failed" }), /CAPTCHA/);
  assert.match(codeLoginError({ message: "Failed to fetch" }), /Prøv igjen/);
  assert.match(codeLoginError(null), /Prøv igjen/);
});

// En liten database i minnet: upsert, update med filtre og delete, som Supabase. Brukes til å lagre fra
// to telefoner etter hverandre og se hva som står igjen.
function memoryDb(state) {
  const tables = tablesFromState(state);
  const names = {
    adults: "adults", children: "children", chores: "chores", duties: "duties", periods: "periods", missions: "missions",
    instances: "chore_instances", payouts: "payouts", dutyChecks: "duty_checks", emails: "allowed_emails",
  };
  const keyOf = (table, row) => (table === "allowed_emails" ? row.email : row.id);
  const db = { families: new Map([[tables.settings.id, structuredClone(tables.settings)]]) };
  for (const [name, table] of Object.entries(names)) {
    db[table] = new Map(tables[name].map((row) => [keyOf(table, row), structuredClone(row)]));
  }
  const matching = (table, filters) => [...db[table].values()]
    .filter((row) => Object.entries(filters).every(([column, values]) => values.includes(row[column])));
  const client = {
    from(table) {
      const filters = {};
      const chain = (onSelect) => {
        const self = {
          in(column, values) { filters[column] = values; return self; },
          eq(column, value) { filters[column] = [value]; return self; },
          select: async () => onSelect(),
        };
        return self;
      };
      return {
        upsert(rows) {
          for (const row of rows) db[table].set(keyOf(table, row), { ...(db[table].get(keyOf(table, row)) || {}), ...structuredClone(row) });
          return { select: async () => ({ data: rows, error: null }) };
        },
        update(patch) {
          return chain(() => {
            const rows = matching(table, filters);
            for (const row of rows) Object.assign(row, structuredClone(patch));
            return { data: rows.map((row) => ({ ...row })), error: null };
          });
        },
        delete() {
          return chain(() => {
            const rows = matching(table, filters);
            for (const row of rows) db[table].delete(keyOf(table, row));
            return { data: rows, error: null };
          });
        },
      };
    },
  };
  return { client, db };
}

test("to foreldre endrer hvert sitt felt fra samme skjermbilde, og begge endringene blir stående (SAVE-01)", async () => {
  const base = familyState();
  const { client, db } = memoryDb(base);
  const child = base.children[0];
  const gang = base.chores.find((item) => item.id === "gang");

  // Den ene endrer navnet på barnet, navnet på en oppgave og klokkeslettet for påminnelsen.
  const first = structuredClone(base);
  assert.equal(upsertChild(first, { ...child, name: "Fuglen" }).ok, true);
  assert.equal(upsertChore(first, { ...gang, title: "Rydd gangen" }).ok, true);
  updateSettings(first, { reminderHour: 20 });
  // Den andre har det samme skjermbildet og endrer barnets påminnelse, beløpet og navnet på familien.
  const second = structuredClone(base);
  setChildReminder(second, child.id, 4, 17);
  assert.equal(upsertChore(second, { ...gang, amountKr: 25 }).ok, true);
  assert.equal(updateFamily(second, { name: "Familien Berg" }).ok, true);

  await saveCloud(client, base, first);
  await saveCloud(client, base, second);

  const kid = db.children.get(child.id);
  assert.equal(kid.name, "Fuglen");
  assert.equal(kid.reminder_weekday, 4);
  assert.equal(kid.reminder_hour, 17);
  const chore = db.chores.get("gang");
  assert.equal(chore.title, "Rydd gangen");
  assert.equal(chore.amount_kr, 25);
  const family = db.families.get("f-1");
  assert.equal(family.reminder_hour, 20);
  assert.equal(family.name, "Familien Berg");
});

test("F-01: pausen lagres på barnet, og flagget på uken, bare med kolonnene som er endret", async () => {
  const base = familyState("2026-12-02");
  const { client, db } = memoryDb(base);
  const next = structuredClone(base);
  assert.equal(setPause(next, "fugl", "2026-11-27", "2026-12-04", "2026-12-02").ok, true);
  materialize(next, "2026-12-02");
  const tables = tablesFromState(next);
  assert.equal(tables.children[0].pause_from, "2026-11-27");
  assert.equal(tables.children[0].pause_until, "2026-12-04");
  assert.equal(tables.periods.find((row) => row.id === "fugl_2026-11-27").paused, true);

  await saveCloud(client, base, next);
  assert.equal(db.children.get("fugl").pause_from, "2026-11-27");
  assert.equal(db.children.get("fugl").pause_until, "2026-12-04");
  assert.equal(db.periods.get("fugl_2026-11-27").paused, true);
  assert.equal([...db.chore_instances.values()].filter((row) => row.period_id === "fugl_2026-11-27").length, 0);

  // Tilbake fra tabellene er pausen den samme.
  const back = stateFromTables({ children: [db.children.get("fugl")], periods: [db.periods.get("fugl_2026-11-27")] });
  assert.equal(back.children[0].pauseFrom, "2026-11-27");
  assert.equal(back.children[0].pauseUntil, "2026-12-04");
  assert.equal(back.periods["fugl_2026-11-27"].paused, true);
  // Eldre rader uten kolonnene gir ingen pause.
  const old = stateFromTables({ children: [{ id: "fugl", name: "Fugl", anchor_date: "2026-11-27", cycle_days: 14, stay_days: 7 }], periods: [] });
  assert.equal(old.children[0].pauseFrom, null);
});

// En falsk Supabase for refreshRows og loadTables. rows er tabellene i databasen, calls det appen spurte om.
function readClient(rows) {
  const calls = [];
  return {
    calls,
    from(table) {
      const call = { table, filters: [], ids: null, columns: null };
      calls.push(call);
      const matching = () => (rows[table] || [])
        .filter((row) => call.filters.every(([column, value]) => row[column] === value))
        .filter((row) => !call.ids || call.ids.includes(row.id));
      const query = {
        select(columns) {
          call.columns = columns;
          return query;
        },
        order: () => query,
        eq(column, value) {
          call.filters.push([column, value]);
          return query;
        },
        in(column, ids) {
          call.ids = ids;
          return query;
        },
        maybeSingle: async () => ({ data: matching()[0] || null, error: null }),
        range: async (from, to) => {
          const data = matching();
          return { data: data.slice(from, to + 1), error: null, count: data.length };
        },
        then(resolve, reject) {
          return Promise.resolve({ data: matching(), error: null }).then(resolve, reject);
        },
      };
      return query;
    },
  };
}

function bergTables() {
  return {
    family: { id: "f-berg", name: "Berg", reminder_weekday: 0, reminder_hour: 18, auto_submit: false },
    adults: [{ family_id: "f-berg", id: "ola", name: "Ola", position: 0 }],
    chores: [{ family_id: "f-berg", id: "gang", title: "Gang", amount_kr: 10 }, { family_id: "f-berg", id: "vask", title: "Vask", amount_kr: 20 }],
    payouts: [{ family_id: "f-berg", id: "u-1", amount_kr: 30 }],
    periods: [],
  };
}

test("refreshRows leser bare radene hendelsene gjelder, i familien som er åpen (PERF-08)", async () => {
  const db = {
    chores: [{ family_id: "f-berg", id: "gang", title: "Gang og trapp", amount_kr: 15 }, { family_id: "f-berg", id: "vask", title: "Vask", amount_kr: 20 }],
    periods: [{ family_id: "f-berg", id: "p-1", child_id: "sanna" }],
  };
  const client = readClient(db);
  const next = await refreshRows(client, "f-berg", bergTables(), [
    { table: "chores", type: "UPDATE", row: { family_id: "f-berg", id: "gang" }, old: null },
    { table: "periods", type: "INSERT", row: { family_id: "f-berg", id: "p-1" }, old: null },
    { table: "payouts", type: "DELETE", row: null, old: { id: "u-1" } },
  ]);
  assert.deepEqual(next.chores.map((row) => [row.id, row.title]), [["gang", "Gang og trapp"], ["vask", "Vask"]]);
  assert.deepEqual(next.periods.map((row) => row.id), ["p-1"]);
  assert.deepEqual(next.payouts, []);
  // Én lesing per tabell, med id-ene og familien. Slettingen trenger ingen lesing.
  assert.deepEqual(client.calls.map((call) => [call.table, call.ids]), [["chores", ["gang"]], ["periods", ["p-1"]]]);
  for (const call of client.calls) assert.deepEqual(call.filters, [["family_id", "f-berg"]]);
});

test("refreshRows: en hendelse fra en annen familie endrer ingenting", async () => {
  const client = readClient({});
  const tables = bergTables();
  const next = await refreshRows(client, "f-berg", tables, [
    { table: "adults", type: "DELETE", row: null, old: { family_id: "f-annen", id: "ola" } },
    { table: "chores", type: "UPDATE", row: { family_id: "f-annen", id: "gang" }, old: null },
  ]);
  assert.deepEqual(next.adults, tables.adults);
  assert.deepEqual(next.chores, tables.chores);
  assert.equal(client.calls.length, 0);
});

test("refreshRows: en rad som ikke kommer tilbake, er borte, og uten id leses hele tabellen", async () => {
  const db = { chores: [{ family_id: "f-berg", id: "vask", title: "Vask", amount_kr: 20 }], adults: [{ family_id: "f-berg", id: "kari", name: "Kari", position: 1 }] };
  const client = readClient(db);
  const next = await refreshRows(client, "f-berg", bergTables(), [
    { table: "chores", type: "UPDATE", row: { family_id: "f-berg", id: "gang" }, old: null },
    { table: "adults", type: "DELETE", row: null, old: null },
  ]);
  assert.deepEqual(next.chores.map((row) => row.id), ["vask"]);
  assert.deepEqual(next.adults.map((row) => row.id), ["kari"]);
  const whole = client.calls.find((call) => call.table === "adults");
  assert.equal(whole.ids, null);
  assert.deepEqual(whole.filters, [["family_id", "f-berg"]]);
});

test("refreshRows leser familiens rad på nytt, og en ukjent tabell er en feil", async () => {
  const client = readClient({ families: [{ id: "f-berg", name: "Familien Berg", reminder_weekday: 0, reminder_hour: 19, auto_submit: true }] });
  const next = await refreshRows(client, "f-berg", bergTables(), [{ table: "families", type: "UPDATE", row: { id: "f-berg" }, old: null }]);
  assert.equal(next.family.name, "Familien Berg");
  await assert.rejects(() => refreshRows(client, "f-berg", bergTables(), [{ table: "hemmelig", type: "UPDATE", row: { id: "x" }, old: null }]), /Ukjent tabell/);
});

test("refreshRows leser mange id-er i flere forespørsler", async () => {
  const many = Array.from({ length: ROW_BATCH + 5 }, (_, index) => ({ family_id: "f-berg", id: `c-${String(index).padStart(3, "0")}`, title: "x", amount_kr: 1 }));
  const client = readClient({ chores: many });
  const next = await refreshRows(client, "f-berg", { ...bergTables(), chores: [] }, many.map((row) => ({ table: "chores", type: "INSERT", row: { family_id: "f-berg", id: row.id }, old: null })));
  assert.equal(next.chores.length, many.length);
  assert.deepEqual(client.calls.map((call) => call.ids.length), [ROW_BATCH, 5]);
});

test("loadTables gir radene fra databasen, og stateFromTables gjør dem om til state", async () => {
  const client = readClient({ families: [bergTables().family], chores: bergTables().chores, adults: bergTables().adults });
  const tables = await loadTables(client, "f-berg");
  assert.equal(tables.family.name, "Berg");
  assert.deepEqual(tables.chores.map((row) => row.id), ["gang", "vask"]);
  assert.deepEqual(tables.instances, []);
  assert.deepEqual(Object.keys(CLOUD_TABLES).map((table) => CLOUD_TABLES[table].key).filter((key) => !(key in tables)), []);
  assert.deepEqual(stateFromTables(tables).chores.map((chore) => chore.title), ["Gang", "Vask"]);
});

test("applySaved legger det som ble lagret, inn i radene appen har lest", () => {
  const plan = {
    chores: { upserts: [{ family_id: "f-berg", id: "aa-ny", title: "Ny", amount_kr: 5 }], patches: [{ id: "gang", patch: { amount_kr: 12 } }, { id: "borte", patch: { amount_kr: 1 } }], remove: ["vask"] },
    payouts: { upserts: [], patches: [], remove: [] },
    emails: { upserts: [{ family_id: "f-berg", email: "ola@berg.test", role: "parent" }], patches: [], remove: [] },
    settings: { id: "f-berg", reminder_hour: 20 },
  };
  const tables = bergTables();
  const next = applySaved(tables, plan);
  assert.deepEqual(next.chores.map((row) => [row.id, row.amount_kr]), [["aa-ny", 5], ["gang", 12]]);
  assert.equal(next.chores.find((row) => row.id === "gang").title, "Gang");
  assert.deepEqual(next.emails.map((row) => row.email), ["ola@berg.test"]);
  assert.equal(next.family.reminder_hour, 20);
  assert.equal(next.family.name, "Berg");
  assert.deepEqual(next.payouts, tables.payouts);
  // Radene appen hadde, er ikke endret.
  assert.equal(tables.chores.length, 2);
  assert.equal(tables.family.reminder_hour, 18);
});

test("saveCloud gir planen, og skrivingen ber bare om kolonnene appen sjekker (PERF-12)", async () => {
  const before = materialize(blankState(), "2026-12-02");
  before.familyId = "f-berg";
  const after = structuredClone(before);
  upsertChore(after, { ...after.chores.find((item) => item.id === "gang"), amountKr: 15 });
  const selects = [];
  const client = {
    from(table) {
      return {
        upsert(rows) {
          return { select: async (columns) => (selects.push([table, columns]), { data: rows, error: null }) };
        },
        update(patch) {
          const filters = {};
          const chain = {
            in(column, ids) {
              filters[column] = ids;
              return chain;
            },
            eq(column, value) {
              filters[column] = value;
              return chain;
            },
            select: async (columns) => {
              selects.push([table, columns]);
              const ids = filters.id || [];
              return { data: ids.map((id) => ({ id, title: "Gang", amount_kr: patch.amount_kr ?? 1 })), error: null };
            },
          };
          return chain;
        },
      };
    },
  };
  const plan = await saveCloud(client, before, after);
  assert.deepEqual(plan.chores.patches.map((row) => row.id), ["gang"]);
  assert.deepEqual(selects.find(([table]) => table === "chores"), ["chores", "id,title,amount_kr"]);
  assert.deepEqual(selects.find(([table]) => table === "chore_instances"), ["chore_instances", "id"]);
  assert.equal(returnedColumns("periods"), "id");
  assert.equal(returnedColumns("allowed_emails", "email"), "email");
});

test("innloggingen husker koden som er sendt, i en time, og «Send ny kode» venter et minutt (1.21.0)", () => {
  const now = Date.UTC(2026, 11, 13, 12, 0, 0);
  const saved = (value) => JSON.stringify(value);
  assert.deepEqual(readPendingLogin(saved({ email: " ola@example.com ", sentAt: now - 1000 }), now), { email: "ola@example.com", sentAt: now - 1000 });
  const child = { email: "barn@example.com", sentAt: now, childLogin: true };
  assert.deepEqual(readPendingLogin(saved(child), now), child);
  assert.equal(readPendingLogin(saved({ ...child, childLogin: "false" }), now).childLogin, undefined);
  assert.equal(readPendingLogin(saved(child), now + PENDING_LOGIN_MS), null);
  assert.equal(readPendingLogin(null, now), null);
  assert.equal(readPendingLogin("{ikke json", now), null);
  assert.equal(readPendingLogin(saved({ email: "ola", sentAt: now }), now), null, "Ingen @");
  assert.equal(readPendingLogin(saved({ email: "ola@example.com" }), now), null, "Uten tidspunkt");
  assert.equal(readPendingLogin(saved({ email: "ola@example.com", sentAt: now - PENDING_LOGIN_MS }), now), null, "En time gammel");
  assert.equal(readPendingLogin(saved({ email: "ola@example.com", sentAt: now + 60000 }), now), null, "Fra fremtiden");
  assert.equal(readPendingLogin(saved({ email: `${"a".repeat(320)}@example.com`, sentAt: now }), now), null, "For lang");
  assert.equal(readPendingLogin(saved([]), now), null);

  assert.equal(resendWait(0, now), 0);
  assert.equal(resendWait(now, now), 60);
  assert.equal(resendWait(now - 18500, now), 42);
  assert.equal(resendWait(now - 60000, now), 0);
  assert.equal(resendWait(now + 3600000, now), 60, "Klokken er stilt tilbake");
});

// 1.22.0: telefonen husker tallet den viser, så det står der om appen starter på nytt.
test("tallet på telefonen leses bare når det er helt og ikke har gått ut", () => {
  const now = Date.parse("2026-12-15T17:00:00Z");
  const saved = (value) => JSON.stringify(value);
  assert.equal(PAIRING_KEY, "kryssav-paring");
  assert.deepEqual(readPairing(saved({ number: "048213", expiresAt: now + 60_000 }), now), { number: "048213", expiresAt: now + 60_000 });
  assert.equal(readPairing(null, now), null);
  assert.equal(readPairing("{ødelagt", now), null);
  assert.equal(readPairing(saved({ number: "48213", expiresAt: now + 60_000 }), now), null, "fem sifre");
  assert.equal(readPairing(saved({ number: 482130, expiresAt: now + 60_000 }), now), null, "et tall, ikke tekst");
  assert.equal(readPairing(saved({ number: "04821a", expiresAt: now + 60_000 }), now), null);
  assert.equal(readPairing(saved({ number: "048213", expiresAt: now }), now), null, "gått ut");
  assert.equal(readPairing(saved({ number: "048213", expiresAt: now + 60 * 60_000 }), now), null, "for langt frem i tid");
  assert.equal(readPairing(saved({ number: "048213" }), now), null);
  assert.match(OUTDATED_PAIRING, /schema\.sql/);
  assert.equal(codeLoginError({ message: "boom" }, "Fikk ikke laget et tall."), "Fikk ikke laget et tall.");
  assert.match(codeLoginError({ message: "Anonymous sign-ins are disabled" }, "x"), /ikke slått på/);
});

test("valgt rotasjon og en ventende forelder blir med gjennom lagring uten å endre historikk", () => {
  const before = familyState();
  const after = structuredClone(before);
  const child = after.children[0];
  assert.ok(upsertChild(after, { id: child.id, name: child.name, payerSelection: ["nils", "mor"], firstPayer: "nils" }).ok);
  after.allowedEmails.push({ email: "kim@example.com", role: "parent", displayName: "Kim", childId: null, createParent: true });
  const diff = planCloudSave(before, after);
  assert.deepEqual(diff.children.patches[0].patch.payer_ids, ["nils", "mor"]);
  assert.equal(diff.emails.upserts[0].create_parent, true);
  for (const table of ["periods", "adults", "payouts"]) assert.deepEqual(diff[table], { upserts: [], patches: [], remove: [] });
  const read = stateFromTables(tablesFromState(after));
  assert.deepEqual(read.children[0].payerIds, ["nils", "mor"]);
  assert.equal(read.allowedEmails.at(-1).createParent, true);
});

test("betaler og betalingsstatus endres bare på samme ubetalte post i familien", async () => {
  const before = familyState();
  before.payouts = [{ id: "u", periodId: "uke", childId: "fugl", amountKr: 150, payer: "nils", paid: false }];
  for (const change of [{ payer: "mor" }, { paid: true, paidAt: "2026-12-15T12:30:00Z" }]) {
    const after = structuredClone(before);
    Object.assign(after.payouts[0], change);
    const filters = {};
    let data = [{ id: "u" }];
    const client = { from(table) {
      assert.equal(table, "payouts");
      return {
        update() { return this; },
        eq(field, value) { filters[field] = value; return this; },
        select() { return { data }; },
      };
    } };
    await saveCloud(client, before, after);
    assert.deepEqual(filters, { family_id: "f-1", id: "u", paid: false, amount_kr: 150, payer: "nils" });
    data = [];
    await assert.rejects(saveCloud(client, before, after), /Utbetalingen er endret/);
  }
});

test("Fuglen følger barnets profil ved innlasting og eksport, og skjermes mot foreldrenes lagring", () => {
  const state = blankState();
  const after = structuredClone(state);
  Object.assign(after.children[0], { birdName: "Pip", birdOutfit: "base", birdQuiet: true, birdHidden: true, birdPersonality: "cool" });
  const loaded = stateFromTables(exportFamily(after, "2026-12-16T10:00:00Z").tables);
  assert.equal(loaded.children[0].birdName, "Pip");
  assert.equal(loaded.children[0].birdOutfit, "base");
  assert.equal(loaded.children[0].birdQuiet, true);
  assert.equal(loaded.children[0].birdHidden, true);
  assert.equal(loaded.children[0].birdPersonality, "cool");
  assert.equal(hydrate(after).children[0].birdHidden, true);
  assert.equal(hydrate(state).children[0].birdHidden, false);
  assert.equal(hydrate(after).children[0].birdPersonality, "cool");
  assert.equal(hydrate(state).children[0].birdPersonality, "calm");
  assert.equal(hydrate(after).children[0].birdName, "Pip");
  assert.deepEqual(planCloudSave(state, after).children, { upserts: [], patches: [], remove: [] });
});

test("Kombinasjonen følger eksport og innlogging uten å bli overskrevet av forelder", () => {
  const state = blankState();
  const next = structuredClone(state);
  const wardrobe = { head: "cap", neck: "bandana", tail: "", effect: "" };
  next.children[0].wardrobe = wardrobe;
  next.children[0].favorite = { ...wardrobe, head: "santa" };
  next.children[0].birdGoal = "shades";
  assert.equal(stateFromTables(tablesFromState(next)).children[0].birdGoal, "shades");
  assert.equal(hydrate(next).children[0].birdGoal, "shades");
  assert.deepEqual(stateFromTables(tablesFromState(next)).children[0].favorite, next.children[0].favorite);
  assert.deepEqual(hydrate(next).children[0].favorite, next.children[0].favorite);
  assert.deepEqual(stateFromTables(tablesFromState(next)).children[0].wardrobe, wardrobe);
  assert.deepEqual(hydrate(next).children[0].wardrobe, wardrobe);
  assert.deepEqual(planCloudSave(state, next).children, { upserts: [], patches: [], remove: [] });
});

test("childCheck oppdaterer bare egen rad med ett kall og beholder resten av familien", async () => {
  const row = { id: "i", family_id: "f", child_id: "c", period_id: "p", checked: false, criteria_done: [] };
  const tables = { family: { id: "f" }, instances: [row, { id: "j" }], goals: [] };
  for (const action of ["set_checked", "set_criterion"]) {
    const args = { action, payload: { child_id: "c", instance_id: "i" } };
    const calls = [];
    const data = { ...row, checked: true, criteria_done: ["Tur"] };
    const client = { rpc: async (...params) => { calls.push(params); return { data }; } };
    const { updated } = await childCheck(client, args, tables);
    assert.deepEqual(calls, [["child_check", args]]);
    assert.deepEqual(updated.instances, [data, tables.instances[1]]);
    assert.equal(updated.goals, tables.goals);
    assert.equal(row.checked, false);
    for (const bad of [null, {}, { child_id: "d" }, { id: "j" }, { family_id: "g" }, { period_id: "q" }]) {
      client.rpc = async () => ({ data: bad && Object.keys(bad).length ? { ...data, ...bad } : bad });
      assert.equal((await childCheck(client, args, tables)).updated, undefined);
    }
  }
});

test("childCheck bruker gammel RPC bare ved manglende funksjon, aldri ved ukjent utfall", async () => {
  for (const code of ["PGRST202", "42501", "NETWORK"]) {
    const calls = [];
    const client = { rpc: async name => {
      calls.push(name);
      return { error: name === "child_check" ? { code } : null };
    } };
    const { error, updated } = await childCheck(client, { payload: {} }, null);
    assert.equal(updated, undefined);
    assert.deepEqual(calls, code === "PGRST202" ? ["child_check", "child_action"] : ["child_check"]);
    assert.deepEqual(error, code === "PGRST202" ? null : { code });
  }
});

test("oppstart venter på invitasjoner før den leser alle medlemskap for riktig konto", async () => {
  const rows = [{ user_id: "u", family_id: "f" }, { user_id: "u", family_id: "g" }];
  const client = readClient({ members: [...rows, { user_id: "annen", family_id: "f" }] });
  let release;
  client.rpc = name => {
    assert.equal(name, "claim_membership");
    return new Promise(resolve => { release = resolve; });
  };
  const pending = readMembership(client, "u");
  assert.deepEqual(client.calls, []);
  const claim = { data: { ok: true, invites: [{ family_id: "h" }] } };
  release(claim);
  assert.deepEqual(await pending, { claim, rows, error: null });
  assert.equal(client.calls.length, 1);
  assert.deepEqual(client.calls[0].filters, [["user_id", "u"]]);
});

test("oppstart leser ingen medlemsrader etter avvist tilgang eller feil", async () => {
  const client = readClient({});
  for (const claim of [{ data: { ok: false, invites: [] } }, { error: { message: "Avvist" } }]) {
    client.rpc = async () => claim;
    assert.deepEqual(await readMembership(client, "u"), { claim });
  }
  assert.deepEqual(client.calls, []);
});

test("sameData ser endringer i krav og rekkefølge, uavhengig av nøkkelrekkefølge", () => {
  const a = { picks: ["a", "b"], groups: [{ name: "x", pick: 2 }] };
  assert.ok(sameData(a, { groups: [{ pick: 2, name: "x" }], picks: ["a", "b"] }));
  assert.ok(!sameData(a, { ...a, picks: ["b", "a"] }));
  assert.ok(!sameData(a, { ...a, groups: [{ name: "x", pick: 1 }] }));
  assert.ok(!sameData([], {}));
  assert.ok(!sameData({ key: null }, { other: null }));
});

test("lagringsplanen tar med endrede uker og oppgaver når resten av historikken er lik", () => {
  const before = materialize(blankState(), "2026-12-02");
  const after = structuredClone(before);
  const item = after.instances[0];
  item.checked = true;
  after.periods[item.periodId].feedback = "Godt jobbet";
  const plan = planCloudSave(before, after);
  assert.deepEqual(plan.instances.patches, [{ id: item.id, patch: { checked: true } }]);
  assert.deepEqual(plan.periods.patches, [{ id: item.periodId, patch: { feedback: "Godt jobbet" } }]);
  assert.deepEqual(plan.payouts, { upserts: [], patches: [], remove: [] });
  const tables = tablesFromState(before);
  const updated = applySaved(tables, plan);
  assert.equal(updated.payouts, tables.payouts);
  assert.notEqual(updated.instances, tables.instances);
  assert.equal(tables.instances[0].checked, false);
});

test("sanntid gjenbruker bare tabellene når serveren bekrefter en uendret rad", async () => {
  const item = { id: "i", family_id: "f", checked: true, criteria_done: ["a"] };
  const tables = { instances: [item] };
  const changes = [{ table: "chore_instances", type: "UPDATE", row: item }];
  const read = rows => refreshRows(readClient({ chore_instances: rows }), "f", tables, changes);
  assert.equal(await read([structuredClone(item)]), tables);
  const changed = await read([{ ...item, criteria_done: ["b"] }]);
  assert.notEqual(changed, tables);
  assert.deepEqual(changed.instances[0].criteria_done, ["b"]);
  assert.deepEqual((await read([])).instances, []);
  assert.deepEqual(tables.instances[0].criteria_done, ["a"]);
});

test("delvis henting leser bare valgte tabeller og bytter aldri inn data fra en annen familie", async () => {
  const previous = bergTables();
  const client = readClient({ families: [{ id: "ny" }], chores: [{ family_id: "f-berg", id: "ny-oppgave" }] });
  const next = await loadTables(client, "f-berg", ["chores"], previous);
  assert.deepEqual(client.calls.map(call => call.table), ["chores"]);
  assert.equal(next.chores[0].id, "ny-oppgave");
  assert.equal(previous.chores.length, 2);
  assert.equal(next.adults, previous.adults);
  const other = await loadTables(client, "ny", ["chores"], next);
  assert.equal(other.family.id, "ny");
  assert.deepEqual(other.adults, []);
  assert.deepEqual(other.chores, []);
});

function historyClient(day) {
  const state = familyState(day);
  upsertChild(state, { id: "ola", name: "Ola", ...TEST_PLAN });
  materialize(state, day);
  state.periods["ola_2026-11-27"].paused = true;
  state.payouts = [{ id: "u", periodId: "fugl_2026-11-27", childId: "fugl", amountKr: 150, bonusKr: 20, choreKr: 130, payer: "nils", paid: false }];
  for (const child of state.children) {
    for (let i = 0; i <= 1100; i++) {
      const date = addDays(day, -i);
      toggleDuty(state, "seng", date, child.id);
      state.reminderLog.push(child.id + "|" + date);
    }
  }
  const tables = tablesFromState(state);
  const rows = Object.fromEntries(Object.entries(CLOUD_TABLES).map(([name, { key }]) => [name, tables[key]]));
  rows.families = [tables.settings];
  rows.chore_instances.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  rows.week_tasks = weekTasks(tables, day);
  rows.duty_checks.push({ ...tables.dutyChecks[0], family_id: "annen" });
  return readClient(rows);
}

test("dagens pliktkryss og påminnelser gir samme beregninger og separat, full eksport", async () => {
  const day = "2026-12-02";
  const client = historyClient(day);
  const active = await loadActiveTables(client, "f-1", day);
  assert.equal(active.dutyChecks.length, 2);
  assert.equal(active.reminders.length, 2);
  assert.equal(client.calls.filter(c => c.table === "duty_checks").length, 1);
  const full = await loadTables(client, "f-1", ["children"], active);
  assert.equal(full.dutyChecks.length, 2202);
  assert.equal(full.reminders.length, 2202);
  const current = stateFromTables(active);
  const all = stateFromTables(full);
  assert.deepEqual(current, { ...all, dutyChecks: current.dutyChecks, reminderLog: current.reminderLog });
  for (const { id } of all.children) {
    const progress = state => {
      const streak = streakInfo(state, day, id);
      return [walletFor(state, id, day), streak, wardrobeProgress(state, id, streak.completedWeeks, streak.pendingWeeks)];
    };
    assert.deepEqual(progress(current), progress(all));
  }
  assert.equal(payoutsCsv(current), payoutsCsv(all));
  const backup = await loadCloud(client, "f-1", { requireComplete: true });
  assert.deepEqual(exportFamily(backup, day), exportFamily(all, day));
  assert.deepEqual(planCloudSave(current, { ...current, familyName: "Endret" }).dutyChecks.remove, []);
});

test("sanntid beholder dagsfilteret, og ny dato forkaster forrige dags rader", async () => {
  const day = "2026-12-02";
  const client = historyClient(day);
  let active = await loadActiveTables(client, "f-1", day);
  for (const change of [{ type: "UPDATE", row: { id: "seng|ola|2026-12-01" } }, { type: "DELETE", old: null }]) {
    active = await refreshRows(client, "f-1", active, [{ table: "duty_checks", ...change }]);
    assert.equal(active.dutyChecks.length, 2);
    assert.ok(active.dutyChecks.every(row => row.day === day));
  }
  const next = await loadActiveTables(client, "f-1", addDays(day, 1), ["children"], active);
  assert.deepEqual(next.dutyChecks, []);
  assert.deepEqual(next.reminders, []);
});

test("full sikkerhetskopi avvises ved manglende rader, overlapp og usikkert antall", async () => {
  for (const [fault, message] of [
    ["missing", /Mangler rader/],
    ["unknown", /Ufullstendig/],
    ["changed", /Ufullstendig/],
    ["overlap", /Overlappende/],
  ]) {
    const client = historyClient("2026-12-02");
    const from = client.from;
    client.from = table => {
      const query = from(table);
      const range = query.range;
      if (table === "duty_checks") query.range = async (lo, hi) => {
        const page = await range(lo, hi);
        if (fault === "missing" && lo > 0) page.data = [];
        if (fault === "unknown") page.count = null;
        if (fault === "changed" && lo > 0) page.count--;
        if (fault === "overlap" && lo > 0) page.data[0] = (await range(lo - 1, lo - 1)).data[0];
        return page;
      };
      return query;
    };
    await assert.rejects(loadCloud(client, "f-1", { requireComplete: true }), message);
  }
});

test("ukesammendrag gir samme penger, bonus, historikk, rekorder og plagg som alle oppgavene", async () => {
  const day = "2026-12-02";
  const state = familyState(day);
  const [base] = Object.values(state.periods);
  const child = state.children[0];
  const task = state.instances[0];
  for (let n = 1; n <= 1001; n++) {
    const start = addDays(base.start, -14 * n);
    const id = child.id + "_" + start;
    const end = addDays(start, 6);
    state.periods[id] = { ...base, id, start, end, index: -n, closed: true, paused: n === 6,
      requirementsFrozen: true, requirements: { fixedIds: [task.choreId], groups: [] } };
    if (n === 6) continue;
    state.instances.push({ ...task, id: "i-" + id, periodId: id, originPeriodId: id, submittedOn: end,
      status: n === 4 ? "missed" : n === 5 ? "pending" : "approved", instructions: "Bruk såpe" });
    if (n === 2) state.instances.push({ ...task, id: "mission-" + id, periodId: id, originPeriodId: id,
      submittedOn: end, status: "approved", choreId: null, missionId: "m-2", title: "Handletur" });
    if (n <= 3) state.payouts.push({ id: "p" + n, periodId: id, childId: child.id, payer: "nils",
      amountKr: 45, choreKr: 35, bonusKr: 10, paid: n > 1, createdAt: end + "T12:00:00Z" });
  }
  const tables = tablesFromState(state);
  const rows = Object.fromEntries(Object.entries(CLOUD_TABLES).map(([name, { key }]) => [name, tables[key]]));
  rows.families = [tables.settings];
  rows.chore_instances.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  rows.week_tasks = weekTasks(tables, day);
  const client = readClient(rows);
  const active = await loadActiveTables(client, "f-1", day);
  assert.equal(client.calls.filter(c => c.table === "week_tasks").length, 2);
  assert.ok(!client.calls.some(c => c.table === "chore_instances"));
  const current = stateFromTables(active);
  const full = await loadCloud(client, "f-1", { requireComplete: true });
  assert.equal(current.instances.length, full.instances.length);
  assert.equal(current.instances.find(i => i.status === "pending").instructions, "Bruk såpe");
  assert.equal(current.instances.find(i => i.status === "approved").instructions, "");
  assert.equal(full.instances.find(i => i.status === "approved").instructions, "Bruk såpe");
  const compare = s => {
    const streak = streakInfo(s, day, child.id);
    return {
      streak, wallet: walletFor(s, child.id, day), payouts: payoutsCsv(s),
      wardrobe: wardrobeProgress(s, child.id, streak.completedWeeks, streak.pendingWeeks),
      history: achievementHistory(s, child.id),
      weeks: periodSummaries(s, day, child.id).map(({ period, status, qualifies }) => [period.id, status, qualifies]),
      bonus: bonusProgress(s, s.periods[state.payouts[0].periodId], child),
    };
  };
  const result = compare(current);
  assert.equal(result.wardrobe.missions, 1);
  assert.ok(result.wardrobe.tasks > 990);
  assert.equal(result.history.weeks[0].bonusKr, 10);
  assert.deepEqual(result, compare(full));
  assert.deepEqual(planCloudSave(current, materialize(structuredClone(current), day)).instances,
    { upserts: [], patches: [], remove: [] });
  const old = tables.instances.find(row => row.status === "approved");
  const next = await refreshRows(client, "f-1", active, [{ table: "chore_instances", type: "UPDATE", row: old }]);
  assert.equal(next.instances.find(row => row.id === old.id).instructions, "Bruk såpe");
  assert.deepEqual(compare(stateFromTables(next)), compare(full));
});

test("bare en manglende ukevisning utløser lesing av originalene", async () => {
  const day = "2026-12-02";
  for (const code of ["PGRST205", "42501"]) {
    const client = historyClient(day);
    const from = client.from;
    client.from = table => {
      const query = from(table);
      if (table === "week_tasks") query.range = async () => ({ error: { code } });
      return query;
    };
    const read = loadActiveTables(client, "f-1", day);
    if (code === "PGRST205") assert.ok((await read).instances.length);
    else await assert.rejects(read, { code });
    assert.equal(client.calls.some(c => c.table === "chore_instances"), code === "PGRST205");
  }
});

test("storage-hjelperne tåler blokkert lagring og saveLocal gir tydelig feilmelding", () => {
  const blocked = {
    getItem() { throw new Error("SecurityError"); },
    setItem() { throw new Error("QuotaExceededError"); },
    removeItem() { throw new Error("SecurityError"); },
  };
  assert.equal(storageGet("k", "standard", blocked), "standard");
  assert.equal(storageSet("k", "v", blocked), false);
  assert.equal(storageRemove("k", blocked), false);

  const memory = new Map();
  const ok = {
    getItem: (k) => (memory.has(k) ? memory.get(k) : null),
    setItem: (k, v) => memory.set(k, String(v)),
    removeItem: (k) => memory.delete(k),
  };
  assert.equal(storageSet("a", "1", ok), true);
  assert.equal(storageGet("a", null, ok), "1");
  assert.equal(storageRemove("a", ok), true);
  assert.equal(storageGet("a", "tom", ok), "tom");

  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { value: blocked, configurable: true });
  try {
    assert.throws(() => saveLocal(blankState()), /Lagringsplassen kan være full eller slått av/);
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});

test("fetchWithTimeout setter tidsavbrudd, beholder avbrytelse fra kaller, og explainSaveError forklarer tidsavbrudd", async () => {
  const seen = [];
  const wrapped = fetchWithTimeout(async (url, init) => {
    seen.push({ url, signal: init.signal });
    return new Response("ok");
  }, 5000);
  await wrapped("https://x.supabase.co/rest/v1/families");
  assert.equal(seen[0].signal instanceof AbortSignal, true);
  assert.equal(seen[0].signal.aborted, false);

  const caller = new AbortController();
  caller.abort(new Error("stopp"));
  await wrapped("https://x.supabase.co/rest/v1/families", { signal: caller.signal });
  assert.equal(seen[1].signal.aborted, true);

  const timeoutError = Object.assign(new Error("The operation timed out"), { name: "TimeoutError" });
  assert.match(explainSaveError(timeoutError, "chores"), /Nettverket svarte ikke i tide ved lagring av chores/);
});

test("saveCloud merker feil som delvis (partial) bare når minst én tidligere tabell ble lagret", async () => {
  const before = materialize(blankState(), "2026-12-01");
  before.familyId = "f-1";
  const after = structuredClone(before);
  after.adults[0].name = "Mamma Ny";
  after.chores[0].title = "Nytt navn";

  const makeClient = (failTable) => ({
    from(table) {
      const done = (rows) => ({
        select: async () => (table === failTable
          ? { data: null, error: { message: "nettverksfeil" } }
          : { data: rows, error: null }),
      });
      return {
        upsert: (rows) => done(rows),
        update: (patch) => ({
          eq: () => ({
            in: (_k, ids) => done(ids.map((id) => ({ id, ...patch, title: after.chores[0].title, amount_kr: after.chores[0].amountKr }))),
            select: async () => (table === failTable ? { data: null, error: { message: "nettverksfeil" } } : { data: [{ id: "f-1" }], error: null }),
          }),
          in: (_k, ids) => ({
            eq: () => done(ids.map((id) => ({ id, ...patch, title: after.chores[0].title, amount_kr: after.chores[0].amountKr }))),
            select: async () => (table === failTable ? { data: null, error: { message: "nettverksfeil" } } : { data: ids.map((id) => ({ id, ...patch })), error: null }),
          }),
        }),
        delete: () => ({ in: () => ({ eq: () => ({ select: async () => ({ data: [], error: null }) }) }) }),
      };
    },
  });

  // Feil på aller første tabell (adults): ingenting lagret, så partial er falsy.
  const firstFail = await saveCloud(makeClient("adults"), before, after).catch((err) => err);
  assert.ok(firstFail instanceof Error);
  assert.equal(Boolean(firstFail.partial), false);

  // Feil på neste tabell (chores) etter at adults ble lagret: partial er true.
  const secondFail = await saveCloud(makeClient("chores"), before, after).catch((err) => err);
  assert.ok(secondFail instanceof Error);
  assert.equal(secondFail.partial, true);
});

test("isNetworkError skiller nettverks- og tidsavbruddsfeil fra tilgangs- og databasefeil", () => {
  assert.equal(isNetworkError(Object.assign(new Error("timed out"), { name: "TimeoutError" }), true), true);
  assert.equal(isNetworkError(Object.assign(new Error("aborted"), { name: "AbortError" }), true), true);
  assert.equal(isNetworkError({ message: "TypeError: Failed to fetch" }, true), true);
  assert.equal(isNetworkError({ message: "signal timed out" }, true), true);
  assert.equal(isNetworkError({ message: "Load failed" }, true), true);
  assert.equal(isNetworkError({ message: "hva som helst" }, false), true);
  assert.equal(isNetworkError({ code: "42501", message: "new row violates row-level security policy" }, true), false);
  assert.equal(isNetworkError({ message: "Mangler tilgang" }, true), false);
});

test("hydrate og tablesFromState bevarer oneOff på engangsoppgaver (1.70.0)", () => {
  const state = materialize(blankState(), "2026-12-12");
  const periodId = "fugl_2026-12-11";
  state.instances.push({
    id: `i-${periodId}-e-test1`,
    periodId,
    childId: "fugl",
    choreId: "e-test1",
    missionId: null,
    originPeriodId: periodId,
    shared: false,
    takenBy: null,
    title: "Klipp plenen",
    amountKr: 75,
    doneCriteria: [],
    criteriaDone: [],
    instructions: "",
    instructionImage: null,
    egetOmrade: false,
    choiceGroup: null,
    oneOff: true,
    sortOrder: 1000,
    status: "open",
    checked: false,
    submittedOn: null,
    reviewNote: null,
  });
  const tables = tablesFromState(state);
  const row = tables.instances.find((item) => item.chore_id === "e-test1");
  assert.equal(row.one_off, true);
  const hydrated = hydrate(JSON.parse(JSON.stringify(state)));
  assert.equal(hydrated.instances.find((item) => item.choreId === "e-test1").oneOff, true);
});
